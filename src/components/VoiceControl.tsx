import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, MicOff, Command } from 'lucide-react';

interface VoiceControlProps {
  onNavigate: (page: string) => void;
}

export function VoiceControl({ onNavigate }: VoiceControlProps) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [feedback, setFeedback] = useState('');

  const processCommand = useCallback((text: string) => {
    const command = text.toLowerCase();
    setTranscript(text);

    if (command.includes('home') || command.includes('dashboard')) {
      onNavigate('dashboard');
      setFeedback('Navigating to Dashboard');
    } else if (command.includes('scan') || command.includes('upload')) {
      onNavigate('upload');
      setFeedback('Opening Crop Scanner');
    } else if (command.includes('history')) {
      onNavigate('history');
      setFeedback('Opening History');
    } else if (command.includes('market') || command.includes('insights')) {
      onNavigate('insights');
      setFeedback('Opening Market Insights');
    } else if (command.includes('compare')) {
      onNavigate('compare');
      setFeedback('Opening Crop Comparison');
    } else if (command.includes('chat') || command.includes('assistant')) {
      onNavigate('chat');
      setFeedback('Opening AI Assistant');
    } else if (command.includes('settings')) {
      onNavigate('settings');
      setFeedback('Opening Settings');
    } else if (command.includes('profile')) {
      onNavigate('profile');
      setFeedback('Opening Profile');
    } else {
      setFeedback('Command not recognized');
    }

    setTimeout(() => setFeedback(''), 3000);
  }, [onNavigate]);

  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    if (!recognitionRef.current) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onresult = (event: any) => {
        const text = event.results[0][0].transcript;
        processCommand(text);
        setIsListening(false);
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
        if (event.error !== 'aborted') {
          setFeedback('Voice recognition error');
          setTimeout(() => setFeedback(''), 3000);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }

    if (isListening) {
      try {
        recognitionRef.current.start();
      } catch (e) {
        console.warn('SpeechRecognition already started or error:', e);
      }
    } else {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // Ignore errors when stopping
      }
    }

    return () => {
      try {
        recognitionRef.current?.stop();
      } catch (e) {}
    };
  }, [isListening, processCommand]);

  return (
    <div className="fixed bottom-8 right-8 z-50 flex flex-col items-end gap-4">
      <AnimatePresence>
        {feedback && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="bg-background dark:bg-white text-foreground dark:text-black px-4 py-2 rounded-2xl text-xs font-black uppercase tracking-widest shadow-2xl border border-foreground/10"
          >
            {feedback}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center gap-3">
        <AnimatePresence>
          {isListening && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="bg-primary/10 backdrop-blur-md border border-primary/20 px-4 py-2 rounded-2xl flex items-center gap-2"
            >
              <div className="flex gap-1">
                {[1, 2, 3].map(i => (
                  <motion.div
                    key={i}
                    animate={{ height: [4, 12, 4] }}
                    transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.1 }}
                    className="w-1 bg-primary rounded-full"
                  />
                ))}
              </div>
              <span className="text-primary text-[10px] font-black uppercase tracking-widest">Listening...</span>
            </motion.div>
          )}
        </AnimatePresence>

        <button
          onClick={() => setIsListening(!isListening)}
          className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-500 shadow-2xl group ${
            isListening 
              ? 'bg-primary text-black scale-110' 
              : 'bg-foreground/10 dark:bg-foreground/5 text-foreground/60 hover:text-foreground hover:bg-foreground/20 backdrop-blur-xl border border-foreground/10'
          }`}
        >
          {isListening ? <Mic className="w-6 h-6" /> : <MicOff className="w-6 h-6" />}
          
          <div className="absolute -top-12 right-0 bg-black/80 text-foreground text-[10px] font-black px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
            Voice Control (Try "Go to Market")
          </div>
        </button>
      </div>
    </div>
  );
}
