import React, { useState, useEffect } from 'react';
import { collection, query, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Card } from '../components/ui/Card';
import { Search, FileText, ShoppingBag, Activity } from 'lucide-react';
import { motion } from 'motion/react';

export function SearchPage({ searchQuery, onNavigate }: { searchQuery: string, onNavigate: (page: string) => void }) {
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchResults = async () => {
      setLoading(true);
      try {
        // Mocking search across different collections/content
        const searchLower = searchQuery.toLowerCase();
        const foundResults = [];

        // 1. Search Products
        const products = [
          { id: '1', name: 'Premium Organic Fertilizer', type: 'product', desc: 'High-quality organic compost' },
          { id: '2', name: 'Neem Cake Powder', type: 'product', desc: 'Natural pest repellent' },
          { id: '3', name: 'Epsom Salt', type: 'product', desc: 'Boosts seed germination' }
        ];
        products.forEach(p => {
          if (p.name.toLowerCase().includes(searchLower) || p.desc.toLowerCase().includes(searchLower)) {
            foundResults.push({ ...p, icon: <ShoppingBag className="w-5 h-5 text-primary" />, action: () => onNavigate('shop') });
          }
        });

        // 2. Search Pages/Features
        const features = [
          { name: 'Scan Crop', type: 'feature', desc: 'Detect diseases and pests', action: () => onNavigate('upload') },
          { name: 'Market Insights', type: 'feature', desc: 'Real-time mandi prices', action: () => onNavigate('insights') },
          { name: 'Compare Crops', type: 'feature', desc: 'Compare profitability and yield', action: () => onNavigate('compare') },
          { name: 'Guidance', type: 'feature', desc: 'Agricultural best practices', action: () => onNavigate('guidance') },
        ];
        features.forEach(f => {
          if (f.name.toLowerCase().includes(searchLower) || f.desc.toLowerCase().includes(searchLower)) {
            foundResults.push({ ...f, icon: <Activity className="w-5 h-5 text-blue-500" /> });
          }
        });

        setResults(foundResults);
      } catch (error) {
        console.error("Search error:", error);
      } finally {
        setLoading(false);
      }
    };

    if (searchQuery) {
      fetchResults();
    } else {
      setResults([]);
      setLoading(false);
    }
  }, [searchQuery]);

  return (
    <div className="min-h-screen pt-32 pb-20 px-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-4 mb-8">
        <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20">
          <Search className="w-6 h-6 text-primary" />
        </div>
        <div>
          <h2 className="text-3xl font-black text-foreground">Search Results</h2>
          <p className="text-foreground/60">Showing results for "{searchQuery}"</p>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-foreground/60">Searching...</div>
      ) : results.length === 0 ? (
        <div className="text-center py-12 text-foreground/60 bg-foreground/5 rounded-2xl border border-foreground/10">
          No results found for "{searchQuery}". Try a different keyword.
        </div>
      ) : (
        <div className="space-y-4">
          {results.map((result, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card 
                className="p-6 hover:border-primary/50 cursor-pointer transition-colors group"
                onClick={result.action}
              >
                <div className="flex items-start gap-4">
                  <div className="p-3 rounded-xl bg-foreground/5 border border-foreground/10 group-hover:bg-primary/10 group-hover:border-primary/20 transition-colors">
                    {result.icon}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-foreground mb-1 group-hover:text-primary transition-colors">{result.name}</h3>
                    <p className="text-foreground/60 text-sm">{result.desc}</p>
                    <span className="inline-block mt-2 text-[10px] font-bold uppercase tracking-widest text-foreground/50 bg-foreground/5 px-2 py-1 rounded-md border border-foreground/10">
                      {result.type}
                    </span>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
