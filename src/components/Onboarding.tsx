import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ChevronRight, ChevronLeft, Info, TrendingUp, Leaf, MessageSquare } from 'lucide-react';
import { Button } from './ui/Button';

interface Step {
  title: string;
  description: string;
  icon: React.ReactNode;
}

const steps: Step[] = [
  {
    title: "Welcome to KisanSetu",
    description: "Your AI-powered agricultural companion. Let's take a quick tour of the core features.",
    icon: <img src="/KisanSetu-Logo-Final.jpg" alt="KisanSetu Logo" className="h-16 w-auto rounded-xl" />
  },
  {
    title: "Crop Analysis",
    description: "Scan your crops to detect diseases and get instant treatment recommendations using our advanced AI.",
    icon: <Info className="w-12 h-12 text-blue-500" />
  },
  {
    title: "Market Insights",
    description: "Stay updated with real-time mandi prices and market trends to sell your produce at the best price.",
    icon: <TrendingUp className="w-12 h-12 text-green-500" />
  },
  {
    title: "AI Assistant",
    description: "Have questions? Chat with our AI expert anytime for personalized agricultural advice.",
    icon: <MessageSquare className="w-12 h-12 text-purple-500" />
  }
];

export function Onboarding({ onComplete }: { onComplete?: () => void }) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const hasSeenOnboarding = localStorage.getItem('hasSeenOnboarding');
    if (!hasSeenOnboarding) {
      setIsVisible(true);
    }
  }, []);

  const handleClose = () => {
    setIsVisible(false);
    localStorage.setItem('hasSeenOnboarding', 'true');
    if (onComplete) onComplete();
  };

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      handleClose();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-white dark:bg-background w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden border border-foreground/10 dark:border-foreground/10"
      >
        <div className="p-8 pb-4 flex justify-end">
          <button onClick={handleClose} className="text-foreground/60 hover:text-foreground/50 dark:hover:text-foreground transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="px-12 pb-12 text-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex flex-col items-center"
            >
              <div className="mb-8 p-6 rounded-3xl bg-foreground/5 dark:bg-foreground/5 border border-foreground/5 dark:border-foreground/5">
                {steps[currentStep].icon}
              </div>
              <h2 className="text-3xl font-black text-foreground dark:text-foreground mb-4 tracking-tight">
                {steps[currentStep].title}
              </h2>
              <p className="text-foreground/50 dark:text-foreground/60 leading-relaxed mb-10">
                {steps[currentStep].description}
              </p>
            </motion.div>
          </AnimatePresence>

          <div className="flex items-center justify-between gap-4">
            <div className="flex gap-2">
              {steps.map((_, i) => (
                <div
                  key={i}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i === currentStep ? 'w-8 bg-primary' : 'w-2 bg-foreground/20 dark:bg-foreground/10'
                  }`}
                />
              ))}
            </div>

            <div className="flex gap-3">
              <Button variant="outline" onClick={handleClose} className="px-6 text-foreground/50 hover:text-foreground dark:hover:text-foreground">
                Skip
              </Button>
              {currentStep > 0 && (
                <Button variant="outline" onClick={handleBack} className="px-6">
                  <ChevronLeft className="w-5 h-5" />
                </Button>
              )}
              <Button onClick={handleNext} className="px-8">
                {currentStep === steps.length - 1 ? 'Get Started' : 'Next'}
                {currentStep < steps.length - 1 && <ChevronRight className="w-5 h-5 ml-2" />}
              </Button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
