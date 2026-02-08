import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

/**
 * NOTE: This function is intentionally public (lead-capture flow). We still apply
 * lightweight abuse protections (origin allowlist + best-effort IP rate limiting)
 * to reduce automated/API-key abuse.
 */

const allowedOriginHostnames = [
  // Allow Lovable-hosted app origins (preview + published)
  /(^|\.)lovable\.app$/i,
  // Local development
  /^localhost$/i,
  /^127\.0\.0\.1$/,
];

function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return true; // Non-browser clients won't send Origin
  try {
    const { hostname } = new URL(origin);
    return allowedOriginHostnames.some((re) => re.test(hostname));
  } catch {
    return false;
  }
}

function corsHeadersForRequest(req: Request): Record<string, string> {
  const origin = req.headers.get("origin");
  const allowOrigin = isAllowedOrigin(origin) && origin ? origin : "null";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  };
}

// Best-effort in-memory rate limiting (works per warm instance).
// This reduces drive-by abuse but is not a substitute for auth or a shared KV/DB.
const RATE_LIMIT_WINDOW_MS = 60_000; // 1 minute
const RATE_LIMIT_MAX = 5; // requests per window per IP
const rateLimitState = new Map<string, { resetAt: number; count: number }>();

function getClientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0]?.trim() || "unknown";
  return (
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

function isRateLimited(req: Request): boolean {
  const ip = getClientIp(req);
  const now = Date.now();
  const current = rateLimitState.get(ip);

  if (!current || now >= current.resetAt) {
    rateLimitState.set(ip, { resetAt: now + RATE_LIMIT_WINDOW_MS, count: 1 });
    return false;
  }

  current.count += 1;
  rateLimitState.set(ip, current);
  return current.count > RATE_LIMIT_MAX;
}

serve(async (req) => {
  const corsHeaders = corsHeadersForRequest(req);

  // Block disallowed browser origins early
  const origin = req.headers.get("origin");
  if (!isAllowedOrigin(origin)) {
    return new Response(
      JSON.stringify({ error: "Origin not allowed" }),
      { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }

  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  // Only allow POST
  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Method not allowed" }),
      { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }

  // Best-effort abuse protection
  if (isRateLimited(req)) {
    return new Response(
      JSON.stringify({ error: "Too many requests. Please try again shortly." }),
      { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }

  try {
    const { imageBase64, userInfo, implantType } = await req.json();

    // Validate presence and type
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return new Response(
        JSON.stringify({ error: "Invalid image data" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate base64 format and image type
    const base64Pattern = /^data:image\/(jpeg|jpg|png|webp);base64,/;
    if (!base64Pattern.test(imageBase64)) {
      return new Response(
        JSON.stringify({ error: "Invalid image format. Only JPEG, PNG, and WebP are supported." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate size (max 5MB to prevent resource exhaustion)
    const base64Data = imageBase64.split(',')[1];
    if (!base64Data) {
      return new Response(
        JSON.stringify({ error: "Invalid base64 encoding" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const sizeInBytes = (base64Data.length * 3) / 4;
    const maxSizeBytes = 5 * 1024 * 1024; // 5MB

    if (sizeInBytes > maxSizeBytes) {
      return new Response(
        JSON.stringify({ error: "Image too large. Maximum size is 5MB." }),
        { status: 413, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      console.error("LOVABLE_API_KEY is not configured");
      return new Response(
        JSON.stringify({ error: "Service configuration error. Please try again later." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Avoid logging PII (names/emails/phones) in function logs
    console.log("Processing smile transformation", {
      implantType,
      hasUserInfo: Boolean(userInfo),
    });

    // Build the prompt based on implant type
    const editPrompt = buildPromptForImplantType(implantType);

    console.log("Using prompt for implant type:", implantType);

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-image-preview",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: editPrompt,
              },
              {
                type: "image_url",
                image_url: {
                  url: imageBase64,
                },
              },
            ],
          },
        ],
        modalities: ["image", "text"],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI Gateway error:", response.status, errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Service is busy. Please try again in a moment." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Service temporarily unavailable." }),
          { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      return new Response(
        JSON.stringify({ error: "We encountered an issue processing your request. Please try again." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data = await response.json();
    console.log("AI Gateway response received");

    // Extract the generated image from the response
    const generatedImage = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;

    if (!generatedImage) {
      console.error("No image in response:", JSON.stringify(data));
      return new Response(
        JSON.stringify({ error: "We couldn't generate your smile preview. Please try again." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Successfully generated smile transformation");

    return new Response(
      JSON.stringify({ 
        processedImage: generatedImage,
        message: "Smile transformation completed successfully" 
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    // Log detailed error server-side only
    console.error("Smile transformation error:", {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      timestamp: new Date().toISOString()
    });
    
    // Return generic message to client
    return new Response(
      JSON.stringify({ 
        error: "We encountered an issue processing your request. Please try again." 
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

function buildPromptForImplantType(implantType: string | null | undefined): string {
  const orientationAndQualityRules = `
CRITICAL ORIENTATION & QUALITY RULES:
- MAINTAIN THE EXACT SAME ORIENTATION as the original image - do NOT rotate, flip, or mirror
- The face must appear upright and aligned exactly like the uploaded photo
- Output image aspect ratio MUST match the input image aspect ratio exactly
- Preserve the exact same face direction and angle
- Do NOT re-frame, crop, or adjust the composition

IMAGE QUALITY STANDARDS (STRICT):
- Hyper-realistic, medical-grade aesthetics
- Clean, precise edges around gums and teeth
- No artifacts, distortions, blur, or halos
- No "AI-looking" or uncanny valley teeth
- Natural-looking tooth translucency and surface texture
- Maintain the natural facial expression exactly`;

  const safetyRules = `
CRITICAL SAFETY RULES:
- Do NOT imply medical outcomes or diagnose implant candidacy
- Do NOT alter facial structure, face shape, or any facial features besides teeth/smile
- The person's identity must be completely preserved
- This is for educational/visualization purposes only
- Maintain photorealistic quality matching the original image lighting and color tone`;

  switch (implantType) {
    case "all-on-4":
    case "all-on-6":
      return `Transform this person's smile to show a full-arch dental implant result (${implantType === "all-on-4" ? "All-on-4" : "All-on-6"}).

SPECIFIC REQUIREMENTS:
- Generate a complete, uniform set of natural-looking teeth for the full arch
- Create natural gum-to-tooth transitions with healthy-looking gum tissue
- Ensure realistic spacing and symmetry between all teeth
- Avoid overly white or unnaturally perfect teeth - they should look real
- Match the tooth shade to what would look natural for this person's complexion
- Natural tooth size proportions - not too large or uniform
- Preserve all other facial features exactly as they are

${orientationAndQualityRules}

${safetyRules}

Generate a photorealistic image showing how this person would look with a beautiful, natural full-arch smile. Cosmetic simulation only.`;

    case "single-tooth":
      return `Transform this person's smile to show a single tooth dental implant result.

SPECIFIC REQUIREMENTS:
- Identify any visibly missing tooth and replace ONLY that single tooth
- Match the replacement tooth exactly to the surrounding teeth in color, size, shape, and texture
- Do NOT change any other teeth in the smile
- Preserve all natural imperfections, stains, or characteristics in the existing teeth
- The result should look like one natural tooth was added, nothing more
- Blend seamlessly with adjacent teeth

${orientationAndQualityRules}

${safetyRules}

Generate a photorealistic image showing how this person would look with the missing tooth replaced naturally. Cosmetic simulation only.`;

    case "multiple-individual":
      return `Transform this person's smile to show multiple individual dental implant results.

SPECIFIC REQUIREMENTS:
- Identify visibly missing teeth and replace ONLY those specific teeth
- Match each replacement tooth to the surrounding natural teeth in color, shape, and texture
- Preserve all natural imperfections, stains, or wear in existing teeth
- Maintain realistic alignment - don't over-perfect the smile
- Only fill gaps where teeth are clearly missing
- Each replacement should blend naturally with neighbors

${orientationAndQualityRules}

${safetyRules}

Generate a photorealistic image showing how this person would look with missing teeth naturally replaced. Cosmetic simulation only.`;

    case "not-sure":
    default:
      return `Apply a conservative, subtle cosmetic enhancement to this person's smile.

SPECIFIC REQUIREMENTS:
- Make only subtle, minimal improvements to the existing smile
- Slight teeth brightening if needed, but keep them natural-looking (not Hollywood white)
- Minor alignment improvements only if teeth are noticeably crooked
- Do NOT make dramatic changes or create a "perfect" smile
- Preserve the person's natural smile character, quirks, and imperfections
- The before and after should look like the same smile, just subtly improved
- No assumptions about needing full-arch or major work

${orientationAndQualityRules}

${safetyRules}

Generate a photorealistic image showing a conservative, natural enhancement of this person's smile. Cosmetic simulation only.`;
  }
}
