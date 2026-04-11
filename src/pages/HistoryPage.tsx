import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { collection, query, orderBy, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { History, Clock, Leaf, Trash2, Download } from 'lucide-react';

export function HistoryPage({ onNavigate }: { onNavigate: (page: string, data?: any) => void }) {
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth.currentUser) {
      const savedHistory = JSON.parse(localStorage.getItem('kisanSetuHistory') || '[]');
      setHistory(savedHistory);
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'users', auth.currentUser.uid, 'analyses'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        // Map Firestore data to the format expected by the UI
        crop: doc.data().cropName,
        date: doc.data().createdAt?.toDate ? doc.data().createdAt.toDate().toLocaleDateString() : new Date().toLocaleDateString()
      }));
      setHistory(items);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${auth.currentUser?.uid}/analyses`);
    });

    return unsubscribe;
  }, []);

  const handleDelete = async (e: React.MouseEvent, id: string | number) => {
    e.stopPropagation();
    
    if (auth.currentUser && typeof id === 'string') {
      try {
        await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'analyses', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `users/${auth.currentUser.uid}/analyses/${id}`);
      }
    } else {
      const updatedHistory = history.filter(item => item.id !== id);
      setHistory(updatedHistory);
      localStorage.setItem('kisanSetuHistory', JSON.stringify(updatedHistory));
    }
  };

  const handleItemClick = (item: any) => {
    if (item.data && item.image) {
      onNavigate('result', {
        data: item.data,
        image: item.image,
        type: item.type
      });
    }
  };

  const exportToCSV = () => {
    if (history.length === 0) return;

    const headers = ['ID', 'Crop Name', 'Date', 'Grade/Status'];
    const csvRows = [
      headers.join(','),
      ...history.map(item => `${item.id},"${item.crop}",${item.date},"${item.status}"`)
    ];

    const csvString = csvRows.join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'kisansetu_history.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div 
      className="min-h-screen relative bg-cover bg-center bg-fixed"
      style={{ backgroundImage: "url('https://picsum.photos/seed/farmhistory/1920/1080?blur=4')" }}
    >
      <div className="absolute inset-0 bg-black/70 z-0"></div>
      <div className="relative z-10 pt-32 pb-20 px-6 max-w-4xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center justify-between mb-10">
          <h2 className="text-4xl font-bold text-foreground">Analysis History</h2>
          {history.length > 0 && (
            <Button onClick={exportToCSV} variant="outline" className="flex items-center gap-2">
              <Download className="w-4 h-4" />
              Export CSV
            </Button>
          )}
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {loading ? (
            <div className="col-span-full flex justify-center p-10">
              <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }} className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
            </div>
          ) : history.length > 0 ? (
            history.map((item) => (
              <div key={item.id} onClick={() => handleItemClick(item)} className="cursor-pointer group">
                <Card className="overflow-hidden bg-foreground/5 backdrop-blur-sm border-foreground/10 hover:border-primary/50 transition-all hover:-translate-y-1 hover:shadow-xl">
                  <div className="flex h-32">
                    <div className="w-32 shrink-0 relative overflow-hidden bg-foreground/10">
                      {item.image ? (
                        <img src={item.image} alt={item.crop} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Leaf className="w-8 h-8 text-foreground/30" />
                        </div>
                      )}
                      <div className="absolute top-2 left-2 px-2 py-1 bg-black/60 backdrop-blur-md rounded-md border border-foreground/10 text-[10px] font-bold text-white uppercase tracking-widest">
                        {item.type}
                      </div>
                    </div>
                    <div className="flex-1 p-4 flex flex-col justify-between">
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="text-lg font-black text-foreground mb-1">{item.crop}</h3>
                          <p className={`text-xs font-bold px-2 py-1 rounded-full inline-block ${
                            item.status?.toLowerCase().includes('healthy') || item.status?.toLowerCase().includes('grade a')
                              ? 'bg-green-500/10 text-green-500 border border-green-500/20'
                              : 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20'
                          }`}>
                            {item.status || 'Analyzed'}
                          </p>
                        </div>
                        <button 
                          onClick={(e) => handleDelete(e, item.id)}
                          className="p-2 text-foreground/40 hover:text-red-500 hover:bg-red-500/10 rounded-full transition-colors"
                          title="Delete record"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="flex items-center gap-2 text-foreground/50 text-xs font-medium">
                        <Clock className="w-3 h-3" />
                        <span>{item.date}</span>
                      </div>
                    </div>
                  </div>
                </Card>
              </div>
            ))
          ) : (
            <Card className="col-span-full p-16 text-center text-foreground/60 bg-foreground/5 backdrop-blur-sm border-foreground/10 rounded-[2rem]">
              <History className="w-16 h-16 mx-auto mb-6 text-foreground/30" />
              <h3 className="text-xl font-bold text-foreground mb-2">No History Yet</h3>
              <p>Your recent crop analyses will appear here.</p>
            </Card>
          )}
        </div>
      </motion.div>
      </div>
    </div>
  );
}
