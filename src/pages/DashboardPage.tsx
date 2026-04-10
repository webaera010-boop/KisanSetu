import React, { useEffect, useState } from 'react';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { CloudSun, TrendingUp, History, MessageSquare, Leaf, BookOpen, Mic } from 'lucide-react';

export function DashboardPage({ onNavigate }: { onNavigate: (page: string, data?: any) => void }) {
  const [recentHistory, setRecentHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [passbookSummary, setPassbookSummary] = useState({ balance: 0, lastTx: '' });

  useEffect(() => {
    if (!auth.currentUser) {
      const savedHistory = JSON.parse(localStorage.getItem('kisanSetuHistory') || '[]');
      setRecentHistory(savedHistory.slice(0, 3));
      setLoading(false);
      return;
    }

    // Fetch Recent History
    const historyQuery = query(
      collection(db, 'users', auth.currentUser.uid, 'analyses'),
      orderBy('createdAt', 'desc'),
      limit(3)
    );

    const unsubscribeHistory = onSnapshot(historyQuery, (snapshot) => {
      const items = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        crop: doc.data().cropName,
        date: doc.data().createdAt?.toDate ? doc.data().createdAt.toDate().toLocaleDateString() : new Date().toLocaleDateString()
      }));
      setRecentHistory(items);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${auth.currentUser?.uid}/analyses`);
    });

    // Fetch Passbook Summary
    const passbookQuery = query(
      collection(db, 'users', auth.currentUser.uid, 'transactions'),
      orderBy('date', 'desc'),
      limit(1)
    );

    const unsubscribePassbook = onSnapshot(passbookQuery, (snapshot) => {
      if (!snapshot.empty) {
        const lastTx = snapshot.docs[0].data();
        setPassbookSummary({
          balance: 0, // We could calculate total here but let's keep it simple for dashboard
          lastTx: `${lastTx.type === 'income' ? '+' : '-'} ₹${lastTx.amount}`
        });
      }
    });

    return () => {
      unsubscribeHistory();
      unsubscribePassbook();
    };
  }, []);

  const handleItemClick = (item: any) => {
    if (item.data && item.image) {
      onNavigate('result', {
        data: item.data,
        image: item.image,
        type: item.type
      });
    }
  };

  return (
    <div className="min-h-screen pt-32 pb-20 px-6 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
        <div>
          <h1 className="text-4xl font-black text-foreground tracking-tighter">Welcome back, Farmer!</h1>
          <p className="text-foreground/60 mt-2">Your agricultural workspace is ready.</p>
        </div>
        <div className="flex items-center gap-4">
          <Button 
            onClick={() => onNavigate('chat', { autoStartMic: true })} 
            variant="outline" 
            className="flex items-center gap-2 border-primary/30 text-primary hover:bg-primary/10"
          >
            <Mic className="w-4 h-4" /> AI Voice Assistant
          </Button>
        </div>
      </div>
      
      <div className="grid md:grid-cols-4 gap-6 mb-10">
        <Card className="flex items-center gap-4 bg-blue-500/5 border-blue-500/10">
          <div className="p-3 rounded-2xl bg-blue-500/10 text-blue-400">
            <CloudSun className="w-8 h-8" />
          </div>
          <div>
            <p className="text-foreground/60 text-xs font-bold uppercase tracking-widest">Weather</p>
            <p className="text-xl font-black">28°C, Sunny</p>
          </div>
        </Card>
        <Card className="flex items-center gap-4 bg-primary/5 border-primary/10">
          <div className="p-3 rounded-2xl bg-primary/10 text-primary">
            <TrendingUp className="w-8 h-8" />
          </div>
          <div>
            <p className="text-foreground/60 text-xs font-bold uppercase tracking-widest">Market Trend</p>
            <p className="text-xl font-black">Up by 5%</p>
          </div>
        </Card>
        <Card 
          onClick={() => onNavigate('passbook')}
          className="flex items-center gap-4 bg-purple-500/5 border-purple-500/10 cursor-pointer hover:border-purple-500/30 transition-all group"
        >
          <div className="p-3 rounded-2xl bg-purple-500/10 text-purple-400 group-hover:scale-110 transition-transform">
            <BookOpen className="w-8 h-8" />
          </div>
          <div>
            <p className="text-foreground/60 text-xs font-bold uppercase tracking-widest">Passbook</p>
            <p className="text-xl font-black">{passbookSummary.lastTx || 'No entries'}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-4 bg-orange-500/5 border-orange-500/10">
          <div className="p-3 rounded-2xl bg-orange-500/10 text-orange-400">
            <MessageSquare className="w-8 h-8" />
          </div>
          <div>
            <p className="text-foreground/60 text-xs font-bold uppercase tracking-widest">AI Support</p>
            <p className="text-xl font-black">Online</p>
          </div>
        </Card>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card className="p-8">
          <h2 className="text-2xl font-black mb-8 tracking-tighter">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-4">
            <Button onClick={() => onNavigate('upload')} className="h-24 flex flex-col gap-2 rounded-2xl">
              <Leaf className="w-6 h-6" /> Analyze Crop
            </Button>
            <Button variant="outline" onClick={() => onNavigate('insights')} className="h-24 flex flex-col gap-2 rounded-2xl border-foreground/10">
              <TrendingUp className="w-6 h-6" /> Market Insights
            </Button>
            <Button variant="outline" onClick={() => onNavigate('passbook')} className="h-24 flex flex-col gap-2 rounded-2xl border-foreground/10">
              <BookOpen className="w-6 h-6" /> Open Passbook
            </Button>
            <Button variant="outline" onClick={() => onNavigate('shop')} className="h-24 flex flex-col gap-2 rounded-2xl border-foreground/10">
              <TrendingUp className="w-6 h-6" /> Agri Shop
            </Button>
          </div>
        </Card>
        <Card className="p-8">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-black tracking-tighter">Recent History</h2>
            <button onClick={() => onNavigate('history')} className="text-xs font-black text-primary uppercase tracking-widest hover:underline">View All</button>
          </div>
          
          {loading ? (
            <div className="flex justify-center p-10">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : recentHistory.length > 0 ? (
            <div className="flex flex-col gap-4">
              {recentHistory.map(item => (
                <div key={item.id} onClick={() => handleItemClick(item)} className="flex items-center justify-between p-4 rounded-2xl bg-foreground/5 border border-foreground/5 hover:border-primary/30 transition-all cursor-pointer group">
                  <div className="flex items-center gap-4">
                    <div className="p-3 rounded-xl bg-primary/10 text-primary group-hover:scale-110 transition-transform">
                      <Leaf className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-black text-foreground">{item.crop}</p>
                      <p className="text-[10px] text-foreground/40 font-bold uppercase tracking-widest">{item.date}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-black text-primary uppercase tracking-widest">{item.status}</span>
                    <p className="text-[10px] text-foreground/30 font-medium uppercase tracking-tighter mt-1">{item.type === 'price' ? 'Market Scan' : 'Health Scan'}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center p-10 text-center">
              <History className="w-12 h-12 text-foreground/5 mb-4" />
              <p className="text-foreground/40 font-bold uppercase tracking-widest text-xs">No recent analysis found.</p>
              <Button variant="outline" className="mt-6" onClick={() => onNavigate('upload')}>Start First Analysis</Button>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

