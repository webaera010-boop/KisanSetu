import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BookOpen, 
  Plus, 
  TrendingUp, 
  TrendingDown, 
  Calendar, 
  Tag, 
  IndianRupee, 
  Trash2, 
  ArrowUpRight, 
  ArrowDownLeft,
  Filter,
  Download,
  PieChart
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, addDoc, query, where, onSnapshot, deleteDoc, doc, serverTimestamp, orderBy } from 'firebase/firestore';

interface Transaction {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  category: string;
  note: string;
  date: any;
}

const CATEGORIES = {
  income: ['Crop Sale', 'Subsidy', 'Rent', 'Other'],
  expense: ['Seeds', 'Fertilizer', 'Pesticide', 'Labor', 'Equipment', 'Fuel', 'Other']
};

export function PassbookPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  
  // Form State
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [note, setNote] = useState('');
  const [filter, setFilter] = useState<'all' | 'income' | 'expense'>('all');

  useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(
      collection(db, 'users', auth.currentUser.uid, 'transactions'),
      orderBy('date', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const txs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Transaction[];
      setTransactions(txs);
      setLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'transactions');
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || !amount || !category) return;

    try {
      await addDoc(collection(db, 'users', auth.currentUser.uid, 'transactions'), {
        type,
        amount: parseFloat(amount),
        category,
        note,
        date: serverTimestamp()
      });
      setShowAddModal(false);
      setAmount('');
      setCategory('');
      setNote('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'transactions');
    }
  };

  const deleteTransaction = async (id: string) => {
    if (!auth.currentUser) return;
    try {
      await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'transactions', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'transactions');
    }
  };

  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const balance = totalIncome - totalExpense;

  const filteredTransactions = transactions.filter(t => {
    if (filter === 'all') return true;
    return t.type === filter;
  });

  return (
    <div className="min-h-screen pt-32 pb-20 px-6 max-w-4xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
        <div>
          <h1 className="text-4xl font-black text-foreground tracking-tighter flex items-center gap-3">
            <BookOpen className="w-10 h-10 text-primary" />
            Digital Kisan Passbook
          </h1>
          <p className="text-foreground/60 mt-2">Track your farming income and expenses effortlessly.</p>
        </div>
        <Button onClick={() => setShowAddModal(true)} className="flex items-center gap-2 shadow-lg shadow-primary/20">
          <Plus className="w-5 h-5" /> Add New Entry
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <Card className="bg-primary/10 border-primary/20 p-6 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-20 group-hover:scale-110 transition-transform">
            <TrendingUp className="w-12 h-12 text-primary" />
          </div>
          <p className="text-xs font-black text-primary uppercase tracking-widest mb-1">Total Income</p>
          <h3 className="text-3xl font-black text-foreground">₹{totalIncome.toLocaleString()}</h3>
          <div className="mt-4 flex items-center gap-1 text-[10px] text-primary font-bold">
            <ArrowUpRight className="w-3 h-3" />
            FROM HARVEST SALES
          </div>
        </Card>

        <Card className="bg-red-500/10 border-red-500/20 p-6 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-20 group-hover:scale-110 transition-transform">
            <TrendingDown className="w-12 h-12 text-red-500" />
          </div>
          <p className="text-xs font-black text-red-400 uppercase tracking-widest mb-1">Total Expense</p>
          <h3 className="text-3xl font-black text-foreground">₹{totalExpense.toLocaleString()}</h3>
          <div className="mt-4 flex items-center gap-1 text-[10px] text-red-400 font-bold">
            <ArrowDownLeft className="w-3 h-3" />
            ON SEEDS & INPUTS
          </div>
        </Card>

        <Card className={`${balance >= 0 ? 'bg-blue-500/10 border-blue-500/20' : 'bg-orange-500/10 border-orange-500/20'} p-6 relative overflow-hidden group`}>
          <div className="absolute top-0 right-0 p-4 opacity-20 group-hover:scale-110 transition-transform">
            <PieChart className={`w-12 h-12 ${balance >= 0 ? 'text-blue-400' : 'text-orange-400'}`} />
          </div>
          <p className="text-xs font-black uppercase tracking-widest mb-1 opacity-60">Net Profit/Loss</p>
          <h3 className={`text-3xl font-black ${balance >= 0 ? 'text-blue-400' : 'text-orange-400'}`}>
            ₹{Math.abs(balance).toLocaleString()}
          </h3>
          <div className={`mt-4 flex items-center gap-1 text-[10px] font-bold ${balance >= 0 ? 'text-blue-400' : 'text-orange-400'}`}>
            {balance >= 0 ? 'SURPLUS BUDGET' : 'DEFICIT BUDGET'}
          </div>
        </Card>
      </div>

      {/* Transactions List */}
      <Card className="p-0 overflow-hidden border-foreground/10">
        <div className="p-6 border-b border-foreground/10 flex items-center justify-between bg-foreground/5">
          <div className="flex items-center gap-4">
            <Filter className="w-4 h-4 text-foreground/40" />
            <div className="flex gap-2">
              {(['all', 'income', 'expense'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${
                    filter === f 
                      ? 'bg-primary text-black' 
                      : 'bg-foreground/5 text-foreground/40 hover:bg-foreground/10'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
          <button className="text-[10px] font-black text-primary uppercase tracking-widest flex items-center gap-2 hover:underline">
            <Download className="w-4 h-4" /> Export PDF
          </button>
        </div>

        <div className="divide-y divide-foreground/5">
          {loading ? (
            <div className="p-20 text-center text-foreground/40 font-bold uppercase tracking-widest text-xs">
              Loading Passbook...
            </div>
          ) : filteredTransactions.length === 0 ? (
            <div className="p-20 text-center">
              <BookOpen className="w-12 h-12 text-foreground/10 mx-auto mb-4" />
              <p className="text-foreground/40 font-bold uppercase tracking-widest text-xs">No entries found</p>
              <Button variant="outline" className="mt-4" onClick={() => setShowAddModal(true)}>Add your first entry</Button>
            </div>
          ) : (
            filteredTransactions.map((tx) => (
              <motion.div 
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                key={tx.id} 
                className="p-6 flex items-center justify-between hover:bg-foreground/5 transition-colors group"
              >
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-2xl ${tx.type === 'income' ? 'bg-primary/10 text-primary' : 'bg-red-500/10 text-red-500'}`}>
                    {tx.type === 'income' ? <ArrowUpRight className="w-5 h-5" /> : <ArrowDownLeft className="w-5 h-5" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-foreground">{tx.category}</p>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-foreground/5 text-foreground/40 font-bold uppercase tracking-tighter">
                        {tx.type}
                      </span>
                    </div>
                    <p className="text-xs text-foreground/40 mt-0.5">{tx.note || 'No notes added'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <p className={`text-lg font-black ${tx.type === 'income' ? 'text-primary' : 'text-red-500'}`}>
                      {tx.type === 'income' ? '+' : '-'} ₹{tx.amount.toLocaleString()}
                    </p>
                    <p className="text-[10px] text-foreground/30 font-medium uppercase tracking-widest">
                      {tx.date?.toDate ? tx.date.toDate().toLocaleDateString() : 'Just now'}
                    </p>
                  </div>
                  <button 
                    onClick={() => deleteTransaction(tx.id)}
                    className="p-2 text-foreground/20 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </Card>

      {/* Add Entry Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-background border border-foreground/10 rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-8">
                <h3 className="text-2xl font-black text-foreground tracking-tighter mb-6">New Passbook Entry</h3>
                
                <form onSubmit={handleAddTransaction} className="space-y-6">
                  <div className="flex gap-2 p-1 bg-foreground/5 rounded-2xl">
                    {(['expense', 'income'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => { setType(t); setCategory(''); }}
                        className={`flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                          type === t 
                            ? (t === 'income' ? 'bg-primary text-black' : 'bg-red-500 text-white') 
                            : 'text-foreground/40 hover:bg-foreground/5'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-foreground/40 uppercase tracking-widest ml-1">Amount (₹)</label>
                    <div className="relative">
                      <IndianRupee className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/40" />
                      <input
                        type="number"
                        required
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="0.00"
                        className="w-full bg-foreground/5 border-none rounded-2xl py-4 pl-12 pr-4 text-foreground font-bold focus:ring-2 focus:ring-primary/50 transition-all"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-foreground/40 uppercase tracking-widest ml-1">Category</label>
                    <select
                      required
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full bg-foreground/5 border-none rounded-2xl py-4 px-4 text-foreground font-bold focus:ring-2 focus:ring-primary/50 transition-all appearance-none"
                    >
                      <option value="" disabled>Select Category</option>
                      {CATEGORIES[type].map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-foreground/40 uppercase tracking-widest ml-1">Notes (Optional)</label>
                    <textarea
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="e.g. Bought 5 bags of Urea"
                      className="w-full bg-foreground/5 border-none rounded-2xl py-4 px-4 text-foreground font-bold focus:ring-2 focus:ring-primary/50 transition-all h-24 resize-none"
                    />
                  </div>

                  <div className="flex gap-3 pt-4">
                    <Button type="button" variant="outline" className="flex-1" onClick={() => setShowAddModal(false)}>Cancel</Button>
                    <Button type="submit" className="flex-1">Save Entry</Button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
