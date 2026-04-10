import React, { useState, useEffect } from 'react';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, query, where, orderBy, onSnapshot, updateDoc, doc } from 'firebase/firestore';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { User, Calendar, Clock, Settings, Package, RotateCcw, ChevronRight, AlertCircle, CheckCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useNotifications } from '../contexts/NotificationContext';

export function ProfilePage({ onNavigate }: { onNavigate: (page: string) => void }) {
  const user = auth.currentUser;
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [returnReason, setReturnReason] = useState('');
  const [isSubmittingReturn, setIsSubmittingReturn] = useState(false);
  const { addNotification } = useNotifications();

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'orders'),
      where('uid', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedOrders = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setOrders(fetchedOrders);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'orders');
      setLoading(false);
    });

    return unsubscribe;
  }, [user]);

  if (!user) return <div className="min-h-screen pt-32 px-6 text-foreground text-center">Please sign in.</div>;

  const handleReturnRequest = async (order: any) => {
    if (!returnReason.trim()) {
      addNotification({ title: 'Reason Required', message: 'Please provide a reason for the return.', type: 'error' });
      return;
    }

    setIsSubmittingReturn(true);
    try {
      // 1. Update Firestore status
      await updateDoc(doc(db, 'orders', order.id), {
        status: 'Return Requested',
        returnReason: returnReason,
        returnRequestedAt: new Date().toISOString()
      });

      // 2. Send email to owner
      await fetch('/api/return-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.orderId || order.id,
          customerName: user.displayName || 'Unknown',
          customerEmail: user.email,
          reason: returnReason,
          items: order.items
        })
      });

      addNotification({ title: 'Request Sent', message: 'Your return request has been submitted.', type: 'success' });
      setSelectedOrder(null);
      setReturnReason('');
    } catch (error) {
      console.error("Return request error:", error);
      addNotification({ title: 'Error', message: 'Failed to submit return request.', type: 'error' });
    } finally {
      setIsSubmittingReturn(false);
    }
  };

  const metadata = [
    { label: 'Account Created', value: user.metadata.creationTime ? new Date(user.metadata.creationTime).toLocaleDateString() : 'N/A', icon: Calendar },
    { label: 'Last Sign-in', value: user.metadata.lastSignInTime ? new Date(user.metadata.lastSignInTime).toLocaleString() : 'N/A', icon: Clock },
  ];

  return (
    <div className="min-h-screen pt-32 pb-20 px-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-10">
        <h2 className="text-4xl font-bold text-foreground">My Profile</h2>
        <button 
          onClick={() => onNavigate('settings')}
          className="p-3 rounded-2xl bg-foreground/5 text-foreground/60 hover:text-primary hover:bg-primary/10 transition-all border border-foreground/5"
          title="Settings"
        >
          <Settings className="w-6 h-6" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* User Info */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="p-8">
            <div className="flex flex-col items-center">
              {user.photoURL ? (
                <img src={user.photoURL} alt="Profile" className="w-24 h-24 rounded-full mb-4 border-4 border-primary/20 object-cover" referrerPolicy="no-referrer" />
              ) : (
                <div className="w-24 h-24 rounded-full bg-foreground/10 flex items-center justify-center mb-4 border-4 border-primary/20">
                  <User className="w-12 h-12 text-foreground/60" />
                </div>
              )}
              <h3 className="text-xl font-bold text-foreground mb-1 text-center">{user.displayName || 'Farmer'}</h3>
              <p className="text-primary text-sm mb-6">{user.email}</p>
              <Button variant="outline" className="w-full" onClick={() => onNavigate('edit-profile')}>Edit Profile</Button>
            </div>

            <div className="mt-8 pt-8 border-t border-foreground/10 space-y-4">
              {metadata.map((item, index) => (
                <div key={index} className="flex items-center gap-3">
                  <item.icon className="w-4 h-4 text-primary" />
                  <div>
                    <p className="text-[10px] text-foreground/40 uppercase tracking-wider">{item.label}</p>
                    <p className="text-xs text-foreground font-medium">{item.value}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Order History */}
        <div className="lg:col-span-2 space-y-6">
          <h3 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Package className="w-6 h-6 text-primary" />
            Order History
          </h3>

          {loading ? (
            <div className="text-center py-12 text-foreground/60">Loading your orders...</div>
          ) : orders.length === 0 ? (
            <Card className="p-12 text-center">
              <Package className="w-12 h-12 text-foreground/20 mx-auto mb-4" />
              <p className="text-foreground/60">No orders placed yet.</p>
              <Button onClick={() => onNavigate('shop')} className="mt-4">Start Shopping</Button>
            </Card>
          ) : (
            <div className="space-y-4">
              {orders.map(order => (
                <Card key={order.id} className="overflow-hidden">
                  <div className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <p className="text-xs font-bold text-primary uppercase tracking-widest mb-1">#{order.orderId || order.id.slice(0, 8)}</p>
                        <p className="text-sm text-foreground/60">{order.createdAt?.toDate ? new Date(order.createdAt.toDate()).toLocaleDateString() : 'N/A'}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-black text-foreground">₹{order.total}</p>
                        <span className={`text-[10px] font-bold px-2 py-1 rounded-full border ${
                          order.status === 'Delivered' ? 'text-green-500 border-green-500/20 bg-green-500/10' :
                          order.status === 'Cancelled' ? 'text-red-500 border-red-500/20 bg-red-500/10' :
                          'text-primary border-primary/20 bg-primary/10'
                        }`}>
                          {order.status}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 mb-6">
                      {order.items.map((item: any, i: number) => (
                        <div key={i} className="flex justify-between text-sm text-foreground/70">
                          <span>{item.name} x{item.quantity}</span>
                          <span>₹{item.price * item.quantity}</span>
                        </div>
                      ))}
                    </div>

                    {order.status === 'Delivered' && (
                      <Button 
                        variant="outline" 
                        className="w-full border-primary/20 text-primary hover:bg-primary/10 py-2 text-sm"
                        onClick={() => setSelectedOrder(order)}
                      >
                        <RotateCcw className="w-4 h-4 mr-2" /> Request Return
                      </Button>
                    )}
                    
                    {order.status === 'Return Requested' && (
                      <div className="flex items-center gap-2 text-yellow-500 text-xs font-bold bg-yellow-500/10 p-3 rounded-xl border border-yellow-500/20">
                        <AlertCircle className="w-4 h-4" />
                        Return Request Pending
                      </div>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Return Request Modal */}
      <AnimatePresence>
        {selectedOrder && (
          <div className="fixed inset-0 z-[500] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-background w-full max-w-lg rounded-[2.5rem] border border-foreground/10 overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-foreground/10 flex justify-between items-center bg-foreground/5">
                <h3 className="text-xl font-bold text-foreground flex items-center gap-2">
                  <RotateCcw className="w-5 h-5 text-primary" />
                  Return Request
                </h3>
                <button onClick={() => setSelectedOrder(null)} className="text-foreground/60 hover:text-foreground">
                  <Settings className="w-6 h-6 rotate-45" />
                </button>
              </div>
              
              <div className="p-8 space-y-6">
                <div>
                  <p className="text-sm text-foreground/60 mb-4">You are requesting a return for Order <span className="text-primary font-bold">#{selectedOrder.orderId || selectedOrder.id.slice(0, 8)}</span>.</p>
                  <label className="block text-xs font-bold text-foreground/50 uppercase tracking-widest mb-2">Reason for Return</label>
                  <textarea 
                    required 
                    value={returnReason}
                    onChange={e => setReturnReason(e.target.value)}
                    placeholder="Please explain why you want to return these items..."
                    rows={4} 
                    className="w-full bg-foreground/5 border border-foreground/10 rounded-xl p-4 text-foreground focus:border-primary outline-none resize-none" 
                  />
                </div>

                <div className="flex gap-4">
                  <Button variant="outline" className="flex-1" onClick={() => setSelectedOrder(null)}>Cancel</Button>
                  <Button 
                    className="flex-1 btn-primary" 
                    onClick={() => handleReturnRequest(selectedOrder)}
                    disabled={isSubmittingReturn}
                  >
                    {isSubmittingReturn ? 'Submitting...' : 'Submit Request'}
                  </Button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
