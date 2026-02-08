import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowLeft, ArrowRight, User, Mail, Phone } from "lucide-react";
import { z } from "zod";

const userSchema = z.object({
  fullName: z.string().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().min(10, "Please enter a valid phone number").max(20),
  consent: z.boolean().refine(val => val === true, "You must agree to continue"),
});

export interface UserInfo {
  fullName: string;
  email: string;
  phone: string;
  honeypot?: string; // Hidden field for bot detection
}

interface UserInfoFormProps {
  onSubmit: (data: UserInfo) => void;
  onBack: () => void;
  initialData?: UserInfo;
}

const UserInfoForm = ({ onSubmit, onBack, initialData }: UserInfoFormProps) => {
  const [formData, setFormData] = useState({
    fullName: initialData?.fullName || "",
    email: initialData?.email || "",
    phone: initialData?.phone || "",
    consent: false,
    honeypot: "", // Hidden field - bots will fill this
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Honeypot check - if filled, silently reject (likely a bot)
    if (formData.honeypot) {
      console.log("Bot submission detected");
      // Silently appear to succeed to not tip off the bot
      onSubmit({
        fullName: "",
        email: "",
        phone: "",
        honeypot: formData.honeypot,
      });
      return;
    }
    
    const result = userSchema.safeParse(formData);
    
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach((err) => {
        const path = err.path[0] as string;
        fieldErrors[path] = err.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setErrors({});
    onSubmit({
      fullName: formData.fullName,
      email: formData.email,
      phone: formData.phone,
    });
  };

  const updateField = (field: string, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: "" }));
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="min-h-screen flex flex-col px-6 py-8"
    >
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={onBack}
          className="shrink-0"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Your Information</h1>
          <p className="text-sm text-muted-foreground">Step 1 of 4</p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="flex-1 flex flex-col max-w-md mx-auto w-full">
        {/* Honeypot field - hidden from users, bots will fill it */}
        <input
          type="text"
          name="website"
          value={formData.honeypot}
          onChange={(e) => updateField("honeypot", e.target.value)}
          style={{ 
            position: 'absolute',
            left: '-9999px',
            width: '1px',
            height: '1px',
            opacity: 0,
            pointerEvents: 'none',
          }}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
        />
        <div className="flex-1 space-y-6">
          {/* Full Name */}
          <div className="space-y-2">
            <Label htmlFor="fullName" className="text-sm font-medium">
              Full Name
            </Label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                id="fullName"
                type="text"
                placeholder="John Smith"
                value={formData.fullName}
                onChange={(e) => updateField("fullName", e.target.value)}
                className={`pl-11 h-12 ${errors.fullName ? "border-destructive" : ""}`}
              />
            </div>
            {errors.fullName && (
              <p className="text-sm text-destructive">{errors.fullName}</p>
            )}
          </div>

          {/* Email */}
          <div className="space-y-2">
            <Label htmlFor="email" className="text-sm font-medium">
              Email Address
            </Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                placeholder="john@example.com"
                value={formData.email}
                onChange={(e) => updateField("email", e.target.value)}
                className={`pl-11 h-12 ${errors.email ? "border-destructive" : ""}`}
              />
            </div>
            {errors.email && (
              <p className="text-sm text-destructive">{errors.email}</p>
            )}
          </div>

          {/* Phone */}
          <div className="space-y-2">
            <Label htmlFor="phone" className="text-sm font-medium">
              Phone Number
            </Label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                id="phone"
                type="tel"
                placeholder="+1 (555) 123-4567"
                value={formData.phone}
                onChange={(e) => updateField("phone", e.target.value)}
                className={`pl-11 h-12 ${errors.phone ? "border-destructive" : ""}`}
              />
            </div>
            {errors.phone && (
              <p className="text-sm text-destructive">{errors.phone}</p>
            )}
          </div>

          {/* Consent */}
          <div className="space-y-3 pt-4">
            <div className="flex items-start gap-3">
              <Checkbox
                id="consent"
                checked={formData.consent}
                onCheckedChange={(checked) => updateField("consent", checked as boolean)}
                className="mt-0.5"
              />
              <label 
                htmlFor="consent" 
                className="text-sm text-muted-foreground leading-relaxed cursor-pointer"
              >
                By continuing, you consent to TrySmile AI processing your image for 
                cosmetic simulation purposes only. Your data will be handled securely.
              </label>
            </div>
            {errors.consent && (
              <p className="text-sm text-destructive">{errors.consent}</p>
            )}
          </div>
        </div>

        {/* Submit Button */}
        <div className="pt-8 pb-4">
          <Button type="submit" variant="hero" className="w-full">
            Continue
            <ArrowRight className="w-5 h-5" />
          </Button>
        </div>
      </form>
    </motion.div>
  );
};

export default UserInfoForm;
