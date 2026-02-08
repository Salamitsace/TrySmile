import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { 
  ArrowLeft, 
  Camera, 
  Upload, 
  Check, 
  X,
  Sun,
  User,
  Smile,
  Eye
} from "lucide-react";
import DisclaimerBanner from "./DisclaimerBanner";
import { readFileAsNormalizedDataUrl } from "@/lib/imageOrientation";

interface PhotoUploadProps {
  onSubmit: (image: string) => void;
  onBack: () => void;
}

const PhotoUpload = ({ onSubmit, onBack }: PhotoUploadProps) => {
  const [preview, setPreview] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const instructions = [
    { icon: User, text: "Face fully visible" },
    { icon: Eye, text: "No sunglasses or masks" },
    { icon: Sun, text: "Good lighting" },
    { icon: Smile, text: "Teeth visible" },
  ];

  const handleFile = async (file: File) => {
    if (file && file.type.startsWith("image/")) {
      try {
        // Use normalized data URL to fix EXIF orientation issues on mobile
        const normalizedDataUrl = await readFileAsNormalizedDataUrl(file);
        setPreview(normalizedDataUrl);
      } catch (error) {
        console.error('Error processing image:', error);
        // Fallback to regular FileReader if normalization fails
        const reader = new FileReader();
        reader.onload = (e) => {
          setPreview(e.target?.result as string);
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files[0];
    handleFile(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(true);
  };

  const handleDragLeave = () => {
    setDragActive(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const clearPreview = () => {
    setPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = () => {
    if (preview) {
      onSubmit(preview);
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
          <h1 className="text-2xl font-bold text-foreground">Upload Your Photo</h1>
          <p className="text-sm text-muted-foreground">Step 3 of 4</p>
        </div>
      </div>

      <div className="flex-1 flex flex-col max-w-md mx-auto w-full">
        {/* Instructions */}
        <div className="mb-6">
          <p className="text-sm font-medium text-foreground mb-3">
            Take or upload a clear photo of yourself smiling
          </p>
          <div className="grid grid-cols-2 gap-2">
            {instructions.map((item, index) => (
              <div 
                key={index}
                className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/50 rounded-lg px-3 py-2"
              >
                <item.icon className="w-4 h-4 text-primary shrink-0" />
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Upload Area */}
        <div className="flex-1 flex flex-col">
          <AnimatePresence mode="wait">
            {!preview ? (
              <motion.div
                key="upload"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="flex-1"
              >
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  className={`
                    relative h-full min-h-[300px] border-2 border-dashed rounded-2xl
                    flex flex-col items-center justify-center gap-4 p-6
                    transition-all duration-200 cursor-pointer
                    ${dragActive 
                      ? "border-primary bg-accent" 
                      : "border-border hover:border-primary/50 hover:bg-muted/30"
                    }
                  `}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    capture="user"
                    onChange={handleInputChange}
                    className="hidden"
                  />
                  
                  <div className="w-16 h-16 rounded-full bg-accent flex items-center justify-center">
                    <Camera className="w-8 h-8 text-primary" />
                  </div>
                  
                  <div className="text-center">
                    <p className="font-medium text-foreground mb-1">
                      Tap to take a photo
                    </p>
                    <p className="text-sm text-muted-foreground">
                      or drag and drop an image here
                    </p>
                  </div>

                  <div className="flex items-center gap-4 pt-2">
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        fileInputRef.current?.click();
                      }}
                    >
                      <Upload className="w-4 h-4" />
                      Upload
                    </Button>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="preview"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="flex-1 flex flex-col"
              >
                <div className="relative flex-1 min-h-[300px] rounded-2xl overflow-hidden bg-muted">
                  <img
                    src={preview}
                    alt="Your photo"
                    className="w-full h-full object-cover"
                  />
                  <button
                    onClick={clearPreview}
                    className="absolute top-3 right-3 w-10 h-10 rounded-full bg-card/90 backdrop-blur-sm shadow-lg flex items-center justify-center hover:bg-card transition-colors"
                  >
                    <X className="w-5 h-5 text-foreground" />
                  </button>
                  <div className="absolute bottom-3 left-3 px-3 py-1.5 rounded-full bg-card/90 backdrop-blur-sm shadow-lg">
                    <div className="flex items-center gap-2 text-sm text-foreground">
                      <Check className="w-4 h-4 text-primary" />
                      <span>Photo ready</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Disclaimer & Submit */}
        <div className="pt-6 space-y-4">
          <DisclaimerBanner variant="compact" />
          
          <Button 
            variant="hero" 
            className="w-full"
            disabled={!preview}
            onClick={handleSubmit}
          >
            Generate Smile Preview
            <Smile className="w-5 h-5" />
          </Button>
        </div>
      </div>
    </motion.div>
  );
};

export default PhotoUpload;
