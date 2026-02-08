import { Info } from "lucide-react";

interface DisclaimerBannerProps {
  variant?: "default" | "compact";
  message?: string;
}

const DisclaimerBanner = ({ variant = "default", message }: DisclaimerBannerProps) => {
  const defaultMessage = "TrySmile AI provides cosmetic smile simulations for visualization purposes only. This is not medical advice or a guarantee of results.";
  const displayMessage = message || defaultMessage;

  if (variant === "compact") {
    return (
      <p className="text-xs text-muted-foreground text-center leading-relaxed">
        {displayMessage}
      </p>
    );
  }

  return (
    <div className="bg-accent/50 border border-accent rounded-xl p-4">
      <div className="flex items-start gap-3">
        <Info className="w-5 h-5 text-accent-foreground shrink-0 mt-0.5" />
        <p className="text-sm text-accent-foreground leading-relaxed">
          <strong>Important:</strong> {displayMessage}
        </p>
      </div>
    </div>
  );
};

export default DisclaimerBanner;
