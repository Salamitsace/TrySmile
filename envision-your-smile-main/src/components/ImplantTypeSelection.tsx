import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import DisclaimerBanner from "./DisclaimerBanner";

export type ImplantType = 
  | "all-on-4" 
  | "all-on-6" 
  | "single-tooth" 
  | "multiple-individual" 
  | "not-sure";

interface ImplantOption {
  value: ImplantType;
  label: string;
  description: string;
}

const implantOptions: ImplantOption[] = [
  {
    value: "all-on-4",
    label: "All-on-4 (Full Arch Implants)",
    description: "Complete upper or lower arch replacement with 4 implants",
  },
  {
    value: "all-on-6",
    label: "All-on-6",
    description: "Complete arch replacement with 6 implants for added stability",
  },
  {
    value: "single-tooth",
    label: "Single Tooth Implant",
    description: "Replace one missing tooth with a single implant",
  },
  {
    value: "multiple-individual",
    label: "Multiple Individual Implants",
    description: "Replace several missing teeth with individual implants",
  },
  {
    value: "not-sure",
    label: "Not Sure / Just Exploring",
    description: "I'm researching options and want to see possibilities",
  },
];

interface ImplantTypeSelectionProps {
  onSubmit: (implantType: ImplantType) => void;
  onBack: () => void;
  initialValue?: ImplantType;
}

const ImplantTypeSelection = ({ onSubmit, onBack, initialValue }: ImplantTypeSelectionProps) => {
  const [selected, setSelected] = useState<ImplantType | null>(initialValue || null);
  const [error, setError] = useState<string>("");

  const handleSubmit = () => {
    if (!selected) {
      setError("Please select an implant type to continue");
      return;
    }
    setError("");
    onSubmit(selected);
  };

  const handleSelect = (value: ImplantType) => {
    setSelected(value);
    if (error) setError("");
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="min-h-screen flex flex-col px-6 py-8"
    >
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={onBack}
          className="shrink-0"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            What Type of Dental Implant Are You Considering?
          </h1>
          <p className="text-sm text-muted-foreground">Step 2 of 4</p>
        </div>
      </div>

      <div className="flex-1 flex flex-col max-w-md mx-auto w-full">
        {/* Helper text */}
        <p className="text-sm text-muted-foreground mb-6">
          This helps us generate a more accurate cosmetic preview.
        </p>

        {/* Options */}
        <div className="flex-1 space-y-3">
          {implantOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => handleSelect(option.value)}
              className={`
                w-full text-left p-4 rounded-xl border-2 transition-all duration-200
                ${selected === option.value 
                  ? "border-primary bg-accent shadow-soft" 
                  : "border-border bg-card hover:border-primary/50 hover:bg-muted/30"
                }
              `}
            >
              <div className="flex items-start gap-3">
                <div className={`
                  w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5
                  ${selected === option.value 
                    ? "border-primary bg-primary" 
                    : "border-muted-foreground"
                  }
                `}>
                  {selected === option.value && (
                    <Check className="w-3 h-3 text-primary-foreground" />
                  )}
                </div>
                <div>
                  <p className="font-medium text-foreground">{option.label}</p>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    {option.description}
                  </p>
                </div>
              </div>
            </button>
          ))}

          {error && (
            <p className="text-sm text-destructive mt-2">{error}</p>
          )}
        </div>

        {/* Disclaimer & Submit */}
        <div className="pt-6 space-y-4">
          <DisclaimerBanner 
            variant="compact" 
            message="This selection is used for cosmetic visualization only and does not determine medical eligibility or treatment."
          />
          
          <Button 
            variant="hero" 
            className="w-full"
            onClick={handleSubmit}
          >
            Continue
            <ArrowRight className="w-5 h-5" />
          </Button>
        </div>
      </div>
    </motion.div>
  );
};

export default ImplantTypeSelection;
