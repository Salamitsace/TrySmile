import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Download, RotateCcw, Sparkles, Loader2 } from "lucide-react";
import DisclaimerBanner from "./DisclaimerBanner";
import { useToast } from "@/hooks/use-toast";

interface ResultsScreenProps {
  beforeImage: string;
  afterImage: string;
  onRestart: () => void;
}

const ResultsScreen = ({ beforeImage, afterImage, onRestart }: ResultsScreenProps) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const { toast } = useToast();

  const handleDownload = async () => {
    setIsDownloading(true);
    
    try {
      // Create a canvas to combine before/after images with watermark
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      
      if (!ctx) {
        throw new Error("Could not create canvas context");
      }

      // Load both images
      const loadImage = (src: string): Promise<HTMLImageElement> => {
        return new Promise((resolve, reject) => {
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = src;
        });
      };

      const [beforeImg, afterImg] = await Promise.all([
        loadImage(beforeImage),
        loadImage(afterImage),
      ]);

      // Calculate dimensions for side-by-side layout
      const maxHeight = Math.max(beforeImg.height, afterImg.height);
      const beforeWidth = (beforeImg.width / beforeImg.height) * maxHeight;
      const afterWidth = (afterImg.width / afterImg.height) * maxHeight;
      const gap = 20;
      const padding = 40;
      const headerHeight = 60;
      const footerHeight = 80;
      
      const totalWidth = beforeWidth + afterWidth + gap + padding * 2;
      const totalHeight = maxHeight + headerHeight + footerHeight + padding * 2;

      canvas.width = totalWidth;
      canvas.height = totalHeight;

      // Fill background
      ctx.fillStyle = "#f8f9fa";
      ctx.fillRect(0, 0, totalWidth, totalHeight);

      // Draw header
      ctx.fillStyle = "#1a1a2e";
      ctx.font = "bold 28px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Your Smile Preview", totalWidth / 2, padding + 35);

      // Draw before image
      const imageY = headerHeight + padding;
      ctx.drawImage(beforeImg, padding, imageY, beforeWidth, maxHeight);
      
      // Draw after image
      ctx.drawImage(afterImg, padding + beforeWidth + gap, imageY, afterWidth, maxHeight);

      // Draw labels
      ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
      ctx.font = "bold 18px system-ui, -apple-system, sans-serif";
      
      // Before label
      const labelPadding = 12;
      const labelHeight = 32;
      ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
      ctx.beginPath();
      ctx.roundRect(padding + 12, imageY + maxHeight - labelHeight - 12, 80, labelHeight, 16);
      ctx.fill();
      ctx.fillStyle = "#333";
      ctx.textAlign = "center";
      ctx.fillText("Before", padding + 12 + 40, imageY + maxHeight - 12 - labelPadding + 4);

      // After label
      ctx.fillStyle = "linear-gradient(135deg, #667eea 0%, #764ba2 100%)";
      ctx.beginPath();
      ctx.roundRect(padding + beforeWidth + gap + 12, imageY + maxHeight - labelHeight - 12, 120, labelHeight, 16);
      const gradient = ctx.createLinearGradient(0, 0, 120, 0);
      gradient.addColorStop(0, "#667eea");
      gradient.addColorStop(1, "#764ba2");
      ctx.fillStyle = gradient;
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.fillText("Smile Preview", padding + beforeWidth + gap + 12 + 60, imageY + maxHeight - 12 - labelPadding + 4);

      // Draw footer with watermark
      const footerY = imageY + maxHeight + 20;
      ctx.fillStyle = "#666";
      ctx.font = "16px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("TrySmile AI – Smile Preview", totalWidth / 2, footerY + 20);
      
      ctx.fillStyle = "#999";
      ctx.font = "12px system-ui, -apple-system, sans-serif";
      ctx.fillText("Cosmetic simulation only. Results may vary.", totalWidth / 2, footerY + 45);

      // Try Web Share API for mobile (saves to photos more naturally)
      canvas.toBlob(async (blob) => {
        if (blob) {
          const file = new File([blob], "trysmile-preview.png", { type: "image/png" });
          
          // Check if Web Share API is available (mobile-friendly)
          if (navigator.share && navigator.canShare?.({ files: [file] })) {
            try {
              await navigator.share({
                files: [file],
                title: "My Smile Preview",
                text: "Check out my smile preview from TrySmile AI!",
              });
              toast({
                title: "Saved!",
                description: "Your smile preview is ready to share!",
              });
            } catch (shareError) {
              // User cancelled or share failed - fallback to download
              if ((shareError as Error).name !== "AbortError") {
                downloadBlob(blob);
              }
            }
          } else {
            // Fallback for desktop or unsupported browsers
            downloadBlob(blob);
          }
        }
        setIsDownloading(false);
      }, "image/png", 1.0);

    } catch (error) {
      console.error("Download error:", error);
      toast({
        variant: "destructive",
        title: "Download Failed",
        description: "We couldn't save your preview. Please try again.",
      });
      setIsDownloading(false);
    }
  };

  const downloadBlob = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "trysmile-preview.png";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    toast({
      title: "Download Complete",
      description: "Your smile preview has been saved!",
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen flex flex-col px-6 py-8"
    >
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-6"
      >
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-accent rounded-full mb-4">
          <Sparkles className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium text-accent-foreground">Preview Ready</span>
        </div>
        <h1 className="text-2xl font-bold text-foreground">
          Your Smile Preview
        </h1>
      </motion.div>

      {/* Before/After Comparison */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.2 }}
        className="flex-1 max-w-2xl mx-auto w-full"
      >
        <div className="grid grid-cols-2 gap-3 mb-6">
          {/* Before */}
          <div className="space-y-2">
          <div className="relative rounded-xl overflow-hidden bg-muted aspect-[3/4]">
              <img
                src={beforeImage}
                alt="Before"
                className="w-full h-full object-cover"
                style={{ imageOrientation: 'from-image' }}
              />
              <div className="absolute bottom-2 left-2 px-3 py-1 rounded-full bg-card/90 backdrop-blur-sm text-sm font-medium">
                Before
              </div>
            </div>
          </div>

          {/* After */}
          <div className="space-y-2">
          <div className="relative rounded-xl overflow-hidden bg-muted aspect-[3/4]">
              <img
                src={afterImage}
                alt="Smile Preview"
                className="w-full h-full object-cover"
                style={{ imageOrientation: 'from-image' }}
              />
              <div className="absolute bottom-2 left-2 px-3 py-1 rounded-full gradient-hero text-primary-foreground text-sm font-medium">
                Smile Preview
              </div>
            </div>
          </div>
        </div>

        {/* Disclaimer */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mb-6"
        >
          <DisclaimerBanner message="Cosmetic simulation only. Results may vary." />
        </motion.div>

        {/* CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="space-y-3"
        >
          <Button 
            variant="hero" 
            className="w-full"
            onClick={handleDownload}
            disabled={isDownloading}
          >
            {isDownloading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Download className="w-5 h-5" />
            )}
            {isDownloading ? "Saving to Photos..." : "Download My Smile Preview"}
          </Button>
          
          <Button 
            variant="hero-outline" 
            className="w-full"
            onClick={onRestart}
          >
            <RotateCcw className="w-5 h-5" />
            Try Another Photo
          </Button>
        </motion.div>
      </motion.div>
    </motion.div>
  );
};

export default ResultsScreen;
