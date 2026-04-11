import React from 'react';
import { motion } from 'motion/react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { Button } from '../components/ui/Button';
import { Leaf, ArrowRight, ShieldCheck, TrendingUp, Zap, Sprout } from 'lucide-react';
import { AnimatedBackground } from '../components/AnimatedBackground';

export function LandingPage({ onNavigate, user }: { onNavigate: (page: string) => void, user: any }) {
  const handleGetStarted = async () => {
    if (user) {
      onNavigate('mode-select');
      return;
    }

    try {
      await signInWithPopup(auth, googleProvider);
      onNavigate('dashboard');
    } catch (error: any) {
      if (error.code === 'auth/cancelled-popup-request') {
        console.log("Sign-in popup was closed by the user.");
      } else {
        console.error("Error signing in:", error);
      }
    }
  };

  return (
    <div 
      className="min-h-screen relative overflow-hidden flex flex-col items-center justify-center px-6 bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: "url('/Front-Page/Home-Page.jpg')" }}
    >
      {/* Dark overlay to ensure text remains readable over the background image */}
      <div className="absolute inset-0 bg-black/60 z-0"></div>
      
      <AnimatedBackground />

      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 text-center max-w-4xl mx-auto"
      >
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold uppercase tracking-widest mb-10 shadow-[0_0_20px_rgba(34,197,94,0.1)]"
        >
          <Zap className="w-3 h-3" />
          India's #1 AI Farming Platform
        </motion.div>

        <div className="flex flex-col items-center justify-center mb-8">
          <motion.button 
            onClick={() => onNavigate('landing')}
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 200, damping: 20 }}
            className="hover:scale-105 transition-transform group flex flex-col items-center"
          >
            <img 
              src="/KisanSetu-Logo-Final.jpg" 
              alt="KisanSetu Logo" 
              className="h-24 md:h-32 w-auto drop-shadow-[0_0_40px_rgba(34,197,94,0.3)] mb-4 rounded-3xl" 
            />
            <span className="text-4xl md:text-6xl font-black text-foreground tracking-tighter leading-[0.9]">
              KISAN<span className="text-primary group-hover:text-primary-light transition-colors">SETU</span>
            </span>
          </motion.button>
        </div>
        
        <p className="text-xl md:text-2xl text-foreground/60 mb-14 max-w-2xl mx-auto leading-relaxed font-medium tracking-tight">
          Empowering farmers with <span className="text-foreground font-bold">AI-driven insights</span>, real-time market data, and expert crop health diagnostics.
        </p>

        <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
          <motion.div
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Button 
              onClick={handleGetStarted} 
              className="btn-primary text-xl px-12 py-8 rounded-3xl group"
            >
              Get Started
              <ArrowRight className="w-6 h-6 ml-2 group-hover:translate-x-2 transition-transform" />
            </Button>
          </motion.div>
          
          {!user && (
            <button 
              onClick={handleGetStarted}
              className="text-foreground/60 hover:text-foreground font-black text-xs uppercase tracking-widest transition-colors px-6 py-3"
            >
              Sign in with Google
            </button>
          )}
        </div>

        <div className="mt-24 grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
          <div className="glass-card p-8 group">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-6 border border-primary/20 group-hover:scale-110 transition-transform">
              <ShieldCheck className="w-7 h-7 text-primary" />
            </div>
            <h3 className="text-xl font-black text-foreground mb-3 tracking-tight">Health Detection</h3>
            <p className="text-foreground/50 text-sm leading-relaxed">Instant diagnosis of crop diseases and pests using advanced computer vision.</p>
          </div>
          <div className="glass-card p-8 group">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-6 border border-primary/20 group-hover:scale-110 transition-transform">
              <TrendingUp className="w-7 h-7 text-primary" />
            </div>
            <h3 className="text-xl font-black text-foreground mb-3 tracking-tight">Market Intelligence</h3>
            <p className="text-foreground/50 text-sm leading-relaxed">Real-time mandi prices and demand analysis to help you sell at the right time.</p>
          </div>
          <div className="glass-card p-8 group">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-6 border border-primary/20 group-hover:scale-110 transition-transform">
              <Leaf className="w-7 h-7 text-primary" />
            </div>
            <h3 className="text-xl font-black text-foreground mb-3 tracking-tight">Smart Support</h3>
            <p className="text-foreground/50 text-sm leading-relaxed">AI-powered agricultural companion available 24/7 for all your farming queries.</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
