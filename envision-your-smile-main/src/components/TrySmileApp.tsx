import { useState, useCallback } from "react";
import { AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import WelcomeScreen from "./WelcomeScreen";
import UserInfoForm, { UserInfo } from "./UserInfoForm";
import ImplantTypeSelection, { ImplantType } from "./ImplantTypeSelection";
import PhotoUpload from "./PhotoUpload";
import ProcessingScreen from "./ProcessingScreen";
import ResultsScreen from "./ResultsScreen";

type Step = "welcome" | "info" | "implant" | "upload" | "processing" | "results";

interface AppState {
  userInfo: UserInfo | null;
  implantType: ImplantType | null;
  originalImage: string | null;
  processedImage: string | null;
}

const TrySmileApp = () => {
  const [step, setStep] = useState<Step>("welcome");
  const [state, setState] = useState<AppState>({
    userInfo: null,
    implantType: null,
    originalImage: null,
    processedImage: null,
  });
  const { toast } = useToast();

  const handleStart = () => {
    setStep("info");
  };

  const handleUserInfoSubmit = (data: UserInfo) => {
    setState(prev => ({ ...prev, userInfo: data }));
    setStep("implant");
  };

  const handleImplantTypeSubmit = (implantType: ImplantType) => {
    setState(prev => ({ ...prev, implantType }));
    setStep("upload");
  };

  const handlePhotoSubmit = useCallback(async (image: string) => {
    setState(prev => ({ ...prev, originalImage: image }));
    setStep("processing");

    try {
      // First, save the lead to the database with implant type
      // Skip if honeypot was filled (bot detection) or userInfo is empty
      if (state.userInfo && state.userInfo.fullName && state.userInfo.email && !state.userInfo.honeypot) {
        const { error: leadError } = await supabase
          .from('leads')
          .insert({
            full_name: state.userInfo.fullName,
            email: state.userInfo.email,
            phone: state.userInfo.phone,
            implant_type: state.implantType,
            status: 'smile_preview_completed'
          });

        if (leadError) {
          console.error('Failed to save lead:', leadError);
        }
      }

      // Call the AI transformation edge function with implant type
      const { data, error } = await supabase.functions.invoke('transform-smile', {
        body: { 
          imageBase64: image,
          userInfo: state.userInfo,
          implantType: state.implantType
        }
      });

      if (error) {
        throw error;
      }

      if (data?.processedImage) {
        setState(prev => ({ ...prev, processedImage: data.processedImage }));
        setStep("results");
      } else {
        throw new Error("No processed image received");
      }
    } catch (error) {
      console.error('Transformation error:', error);
      toast({
        variant: "destructive",
        title: "Processing Failed",
        description: "We couldn't generate your smile preview. Please try again.",
      });
      // Fall back to showing original image as both (for demo)
      setState(prev => ({ ...prev, processedImage: image }));
      setStep("results");
    }
  }, [state.userInfo, state.implantType, toast]);

  const handleRestart = () => {
    setState({
      userInfo: null,
      implantType: null,
      originalImage: null,
      processedImage: null,
    });
    setStep("welcome");
  };

  const handleBack = (targetStep: Step) => {
    setStep(targetStep);
  };

  return (
    <div className="min-h-screen bg-background">
      <AnimatePresence mode="wait">
        {step === "welcome" && (
          <WelcomeScreen key="welcome" onStart={handleStart} />
        )}
        
        {step === "info" && (
          <UserInfoForm
            key="info"
            onSubmit={handleUserInfoSubmit}
            onBack={() => handleBack("welcome")}
            initialData={state.userInfo || undefined}
          />
        )}

        {step === "implant" && (
          <ImplantTypeSelection
            key="implant"
            onSubmit={handleImplantTypeSubmit}
            onBack={() => handleBack("info")}
            initialValue={state.implantType || undefined}
          />
        )}
        
        {step === "upload" && (
          <PhotoUpload
            key="upload"
            onSubmit={handlePhotoSubmit}
            onBack={() => handleBack("implant")}
          />
        )}
        
        {step === "processing" && (
          <ProcessingScreen key="processing" />
        )}
        
        {step === "results" && state.originalImage && state.processedImage && (
          <ResultsScreen
            key="results"
            beforeImage={state.originalImage}
            afterImage={state.processedImage}
            onRestart={handleRestart}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default TrySmileApp;
