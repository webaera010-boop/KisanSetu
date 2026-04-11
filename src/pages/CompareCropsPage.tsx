import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { GoogleGenAI, Type } from '@google/genai';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { MapPin, Calendar, TrendingUp, Info } from 'lucide-react';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export function CompareCropsPage() {
  const [crop1, setCrop1] = useState('');
  const [crop2, setCrop2] = useState('');
  const [region, setRegion] = useState('');
  const [season, setSeason] = useState('');
  const [yieldFilter, setYieldFilter] = useState('');
  const [comparison, setComparison] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCompare = async () => {
    if (!crop1 || !crop2) return;
    setLoading(true);
    setError(null);
    setComparison(null);
    try {
      const prompt = `Compare the market trends, average prices, and profitability of ${crop1} vs ${crop2}. 
      Context: Region: ${region || 'General India'}, Season: ${season || 'Any'}, Target Yield: ${yieldFilter || 'Standard'}.
      Return as JSON with numerical scores (1-100) for price, trend, and profitability for visualization.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              crop1: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  price: { type: Type.STRING },
                  trend: { type: Type.STRING },
                  profitability: { type: Type.STRING },
                  scores: {
                    type: Type.OBJECT,
                    properties: {
                      price: { type: Type.NUMBER },
                      trend: { type: Type.NUMBER },
                      profitability: { type: Type.NUMBER }
                    }
                  }
                }
              },
              crop2: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  price: { type: Type.STRING },
                  trend: { type: Type.STRING },
                  profitability: { type: Type.STRING },
                  scores: {
                    type: Type.OBJECT,
                    properties: {
                      price: { type: Type.NUMBER },
                      trend: { type: Type.NUMBER },
                      profitability: { type: Type.NUMBER }
                    }
                  }
                }
              },
              winner: { type: Type.STRING },
              reason: { type: Type.STRING }
            },
            required: ["crop1", "crop2", "winner", "reason"],
          },
        },
      });
      let text = response.text || "{}";
      text = text.replace(/```json/gi, '').replace(/```/g, '').trim();
      setComparison(JSON.parse(text));
    } catch (err: any) {
      console.error("Comparison error:", err);
      setError("Failed to compare crops. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const chartData = comparison ? [
    {
      name: 'Price',
      [comparison.crop1.name]: comparison.crop1.scores.price,
      [comparison.crop2.name]: comparison.crop2.scores.price,
    },
    {
      name: 'Trend',
      [comparison.crop1.name]: comparison.crop1.scores.trend,
      [comparison.crop2.name]: comparison.crop2.scores.trend,
    },
    {
      name: 'Profitability',
      [comparison.crop1.name]: comparison.crop1.scores.profitability,
      [comparison.crop2.name]: comparison.crop2.scores.profitability,
    }
  ] : [];

  return (
    <div 
      className="min-h-screen relative bg-cover bg-center bg-fixed"
      style={{ backgroundImage: "url('https://picsum.photos/seed/farmcompare/1920/1080?blur=4')" }}
    >
      <div className="absolute inset-0 bg-black/70 z-0"></div>
      <div className="relative z-10 pt-32 pb-20 px-6 max-w-7xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <h2 className="text-5xl font-black text-foreground mb-4 tracking-tighter">Compare Crops</h2>
            <p className="text-foreground/60 font-medium">Nuanced comparison with regional and seasonal insights.</p>
          </div>
          <div className="flex flex-wrap gap-4">
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary" />
              <input
                type="text"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                placeholder="Region (e.g. Punjab)"
                className="bg-foreground/5 border border-foreground/10 text-foreground pl-10 pr-4 py-2 rounded-xl text-sm focus:border-primary/50 outline-none transition-all"
              />
            </div>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary" />
              <select
                value={season}
                onChange={(e) => setSeason(e.target.value)}
                className="bg-foreground/5 border border-foreground/10 text-foreground pl-10 pr-4 py-2 rounded-xl text-sm focus:border-primary/50 outline-none transition-all appearance-none"
              >
                <option value="" className="bg-background">Any Season</option>
                <option value="Kharif" className="bg-background">Kharif</option>
                <option value="Rabi" className="bg-background">Rabi</option>
                <option value="Zaid" className="bg-background">Zaid</option>
              </select>
            </div>
            <div className="relative">
              <TrendingUp className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary" />
              <input
                type="text"
                value={yieldFilter}
                onChange={(e) => setYieldFilter(e.target.value)}
                placeholder="Avg Yield (e.g. 5 tons/ha)"
                className="bg-foreground/5 border border-foreground/10 text-foreground pl-10 pr-4 py-2 rounded-xl text-sm focus:border-primary/50 outline-none transition-all"
              />
            </div>
          </div>
        </div>
        
        <div className="grid md:grid-cols-2 gap-8 mb-10">
          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 to-transparent rounded-2xl blur opacity-25 group-hover:opacity-50 transition-opacity" />
            <input
              type="text"
              value={crop1}
              onChange={(e) => setCrop1(e.target.value)}
              placeholder="First Crop (e.g. Wheat)"
              className="relative w-full bg-foreground/5 text-foreground p-5 rounded-2xl border border-foreground/10 focus:border-primary/50 outline-none transition-all text-lg font-bold"
            />
          </div>
          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-500/20 to-transparent rounded-2xl blur opacity-25 group-hover:opacity-50 transition-opacity" />
            <input
              type="text"
              value={crop2}
              onChange={(e) => setCrop2(e.target.value)}
              placeholder="Second Crop (e.g. Rice)"
              className="relative w-full bg-foreground/5 text-foreground p-5 rounded-2xl border border-foreground/10 focus:border-primary/50 outline-none transition-all text-lg font-bold"
            />
          </div>
        </div>
        
        <div className="flex justify-center">
          <Button 
            onClick={handleCompare} 
            disabled={loading || !crop1 || !crop2}
            className="btn-primary min-w-[200px]"
          >
            {loading ? 'Analyzing Data...' : 'Compare Insights'}
          </Button>
        </div>

        {error && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-8 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400 text-center">
            {error}
          </motion.div>
        )}

        {loading && <div className="mt-12"><LoadingSpinner text="Consulting AI Market Experts..." className="py-12" /></div>}

        {comparison && !loading && (
          <div className="mt-16 space-y-8">
            <div className="grid md:grid-cols-2 gap-8">
              <Card className="p-8 border-primary/20 bg-primary/5">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-3xl font-black text-foreground tracking-tight">{comparison.crop1.name}</h3>
                  <div className="px-3 py-1 rounded-full bg-primary/20 text-primary text-[10px] font-black uppercase tracking-widest">Crop A</div>
                </div>
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-foreground/5 border border-foreground/5">
                    <p className="text-[10px] font-black text-foreground/50 uppercase tracking-widest mb-1">Market Price</p>
                    <p className="text-foreground font-bold">{comparison.crop1.price}</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-foreground/5 border border-foreground/5">
                    <p className="text-[10px] font-black text-foreground/50 uppercase tracking-widest mb-1">Price Trend</p>
                    <p className="text-foreground font-bold">{comparison.crop1.trend}</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-foreground/5 border border-foreground/5">
                    <p className="text-[10px] font-black text-foreground/50 uppercase tracking-widest mb-1">Profit Potential</p>
                    <p className="text-foreground font-bold">{comparison.crop1.profitability}</p>
                  </div>
                </div>
              </Card>

              <Card className="p-8 border-blue-500/20 bg-blue-500/5">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-3xl font-black text-foreground tracking-tight">{comparison.crop2.name}</h3>
                  <div className="px-3 py-1 rounded-full bg-blue-500/20 text-blue-400 text-[10px] font-black uppercase tracking-widest">Crop B</div>
                </div>
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-foreground/5 border border-foreground/5">
                    <p className="text-[10px] font-black text-foreground/50 uppercase tracking-widest mb-1">Market Price</p>
                    <p className="text-foreground font-bold">{comparison.crop2.price}</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-foreground/5 border border-foreground/5">
                    <p className="text-[10px] font-black text-foreground/50 uppercase tracking-widest mb-1">Price Trend</p>
                    <p className="text-foreground font-bold">{comparison.crop2.trend}</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-foreground/5 border border-foreground/5">
                    <p className="text-[10px] font-black text-foreground/50 uppercase tracking-widest mb-1">Profit Potential</p>
                    <p className="text-foreground font-bold">{comparison.crop2.profitability}</p>
                  </div>
                </div>
              </Card>
            </div>

            <Card className="p-8 border-foreground/10 bg-foreground/5">
              <h3 className="text-xl font-black text-foreground mb-8 uppercase tracking-widest flex items-center gap-3">
                <TrendingUp className="w-5 h-5 text-primary" />
                Comparative Analysis
              </h3>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                    <XAxis 
                      dataKey="name" 
                      stroke="#6b7280" 
                      fontSize={12} 
                      tickLine={false} 
                      axisLine={false}
                    />
                    <YAxis 
                      stroke="#6b7280" 
                      fontSize={12} 
                      tickLine={false} 
                      axisLine={false}
                      domain={[0, 100]}
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#111827', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                      itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                    />
                    <Legend wrapperStyle={{ paddingTop: '20px' }} />
                    <Bar dataKey={comparison.crop1.name} fill="#22c55e" radius={[4, 4, 0, 0]} />
                    <Bar dataKey={comparison.crop2.name} fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-8 bg-primary/10 border-primary/30 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4">
                <Info className="w-12 h-12 text-primary/10" />
              </div>
              <h3 className="text-2xl font-black text-primary mb-4 tracking-tight">Expert Recommendation: {comparison.winner}</h3>
              <p className="text-foreground/70 leading-relaxed font-medium">{comparison.reason}</p>
            </Card>
          </div>
        )}
      </motion.div>
      </div>
    </div>
  );
}
