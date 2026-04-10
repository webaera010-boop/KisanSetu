import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Star } from 'lucide-react';
import { Button } from './ui/Button';

export function FeedbackModal({ isVisible, onClose }: { isVisible: boolean; onClose: () => void }) {
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = () => {
    // In a real app, send this feedback to a backend or Firebase
    setSubmitted(true);
    localStorage.setItem('kisanSetuFeedbackShown', 'true');
    
    // Auto-close after showing thank you message
    setTimeout(() => {
      onClose();
    }, 3000);
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.9 }}
          className="w-72 bg-background/95 backdrop-blur-xl border border-foreground/10 rounded-2xl shadow-2xl p-5 relative"
        >
          <button
            onClick={onClose}
            className="absolute top-3 right-3 p-1.5 rounded-full hover:bg-foreground/5 text-foreground/50 transition-colors"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>

          {submitted ? (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              className="text-center py-4"
            >
              <div className="w-12 h-12 bg-primary/20 text-primary rounded-full flex items-center justify-center mx-auto mb-3">
                <Star className="w-6 h-6 fill-current" />
              </div>
              <h3 className="text-lg font-bold text-foreground mb-1">Thank You!</h3>
              <p className="text-xs text-foreground/60">Your feedback helps us improve.</p>
            </motion.div>
          ) : (
            <>
              <h3 className="text-xl font-bold text-foreground mb-1">Enjoying KisanSetu?</h3>
              <p className="text-xs text-foreground/60 mb-4">Your feedback helps us grow.</p>
              
              <div className="flex gap-2 mb-4 justify-center">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onMouseEnter={() => setHoveredRating(star)}
                    onMouseLeave={() => setHoveredRating(0)}
                    onClick={() => setRating(star)}
                    className="focus:outline-none transition-transform hover:scale-110"
                  >
                    <Star
                      className={`w-6 h-6 transition-colors ${
                        star <= (hoveredRating || rating)
                          ? 'text-yellow-400 fill-yellow-400'
                          : 'text-foreground/40'
                      }`}
                    />
                  </button>
                ))}
              </div>

              <AnimatePresence>
                {rating > 0 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex flex-col gap-3 overflow-hidden"
                  >
                    <textarea
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      placeholder="Tell us more..."
                      className="w-full bg-foreground/5 text-foreground text-xs p-3 rounded-xl border border-foreground/5 focus:border-primary focus:outline-none resize-none"
                      rows={2}
                    />
                    <Button onClick={handleSubmit} className="w-full py-2 text-sm font-bold rounded-xl">
                      Submit
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
