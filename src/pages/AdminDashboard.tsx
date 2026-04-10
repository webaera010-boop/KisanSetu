import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, addDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Package, Clock, CheckCircle, Truck, XCircle, Bell, Search, MapPin, Settings, Users, Edit, Trash2, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useNotifications } from '../contexts/NotificationContext';

export function AdminDashboard() {
  const [orders, setOrders] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState<'orders' | 'inventory' | 'users' | 'settings'>('orders');
  const { addNotification } = useNotifications();

  // Product Form State
  const [isEditingProduct, setIsEditingProduct] = useState(false);
  const [currentProduct, setCurrentProduct] = useState<any | null>(null);
  const [productForm, setProductForm] = useState({
    name: '',
    unit: '',
    price: '',
    category: '',
    image: '',
    stock: ''
  });

  useEffect(() => {
    if (auth.currentUser?.email !== 'webaera.010@gmail.com') return;

    const qOrders = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    const unsubscribeOrders = onSnapshot(qOrders, (snapshot) => {
      const newOrders = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      // Check for new orders to trigger notification
      if (orders.length > 0 && newOrders.length > orders.length) {
        addNotification({
          title: 'New Order Received',
          message: 'A new order has been placed.',
          type: 'success'
        });
        
        // Browser push notification
        if (Notification.permission === 'granted') {
          new Notification('New Order Received', {
            body: 'A new order has been placed on KisanSetu.',
            icon: '/icon-192x192.png'
          });
        }
      }
      
      setOrders(newOrders);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'orders');
      setLoading(false);
    });

    const qProducts = query(collection(db, 'products'));
    const unsubscribeProducts = onSnapshot(qProducts, (snapshot) => {
      const newProducts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setProducts(newProducts);
    });

    const qUsers = query(collection(db, 'users'));
    const unsubscribeUsers = onSnapshot(qUsers, (snapshot) => {
      const newUsers = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setUsers(newUsers);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'users');
    });

    return () => {
      unsubscribeOrders();
      unsubscribeProducts();
      unsubscribeUsers();
    };
  }, [auth.currentUser]);

  useEffect(() => {
    if (Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const updateOrderStatus = async (orderId: string, status: string, customerEmail: string, customerName: string) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), { status });
      
      // Trigger email update via backend
      await fetch('/api/order-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerEmail, customerName, status, orderId })
      });
      
      addNotification({
        title: 'Status Updated',
        message: `Order ${orderId} marked as ${status}`,
        type: 'success'
      });
    } catch (error) {
      console.error("Error updating status:", error);
      addNotification({
        title: 'Update Failed',
        message: 'Could not update order status.',
        type: 'error'
      });
    }
  };

  const filteredOrders = orders.filter(order => 
    (order.orderId || order.id || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (order.customer?.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (order.customer?.phone || '').includes(searchTerm)
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Pending': return 'text-yellow-500 bg-yellow-500/10 border-yellow-500/20';
      case 'Confirmed': return 'text-blue-500 bg-blue-500/10 border-blue-500/20';
      case 'Shipped': return 'text-purple-500 bg-purple-500/10 border-purple-500/20';
      case 'Delivered': return 'text-green-500 bg-green-500/10 border-green-500/20';
      case 'Cancelled': return 'text-red-500 bg-red-500/10 border-red-500/20';
      default: return 'text-foreground/50 bg-foreground/50/10 border-foreground/20/20';
    }
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const productData = {
        name: productForm.name,
        unit: productForm.unit,
        price: Number(productForm.price),
        category: productForm.category,
        image: productForm.image,
        stock: Number(productForm.stock)
      };

      if (currentProduct) {
        await updateDoc(doc(db, 'products', currentProduct.id), productData);
        addNotification({ title: 'Product Updated', message: 'Product updated successfully.', type: 'success' });
      } else {
        await addDoc(collection(db, 'products'), productData);
        addNotification({ title: 'Product Added', message: 'New product added successfully.', type: 'success' });
      }
      setIsEditingProduct(false);
      setCurrentProduct(null);
      setProductForm({ name: '', unit: '', price: '', category: '', image: '', stock: '' });
    } catch (error) {
      console.error("Error saving product:", error);
      addNotification({ title: 'Error', message: 'Failed to save product.', type: 'error' });
    }
  };

  const handleEditProduct = (product: any) => {
    setCurrentProduct(product);
    setProductForm({
      name: product.name,
      unit: product.unit,
      price: product.price.toString(),
      category: product.category,
      image: product.image,
      stock: product.stock?.toString() || '0'
    });
    setIsEditingProduct(true);
  };

  const handleDeleteProduct = async (productId: string) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        await deleteDoc(doc(db, 'products', productId));
        addNotification({ title: 'Product Deleted', message: 'Product removed successfully.', type: 'success' });
      } catch (error) {
        console.error("Error deleting product:", error);
        addNotification({ title: 'Error', message: 'Failed to delete product.', type: 'error' });
      }
    }
  };

  if (auth.currentUser?.email !== 'webaera.010@gmail.com') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-foreground">Access Denied</h2>
          <p className="text-foreground/60">You do not have permission to view this page.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-32 pb-20 px-6 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-6">
        <div>
          <h2 className="text-4xl font-black text-foreground mb-2 flex items-center gap-3">
            <Package className="w-8 h-8 text-primary" />
            Power Admin
          </h2>
          <p className="text-foreground/60">Manage your entire agricultural platform.</p>
        </div>
        
        <div className="flex items-center gap-4 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground/60" />
            <input 
              type="text" 
              placeholder="Search..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-foreground/5 border border-foreground/10 rounded-xl pl-10 pr-4 py-3 text-foreground focus:border-primary outline-none"
            />
          </div>
          <div className="relative p-3 rounded-xl bg-foreground/5 border border-foreground/10">
            <Bell className="w-5 h-5 text-foreground/60" />
            <span className="absolute top-2 right-2 w-2 h-2 bg-primary rounded-full animate-pulse" />
          </div>
          <a 
            href="/api/debug-logs" 
            target="_blank" 
            className="p-3 rounded-xl bg-foreground/5 border border-foreground/10 text-foreground/60 hover:text-primary transition-colors"
            title="View Server Logs"
          >
            <Settings className="w-5 h-5" />
          </a>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto gap-2 mb-8 pb-2 scrollbar-hide">
        {[
          { id: 'orders', label: 'Orders', icon: Package },
          { id: 'inventory', label: 'Inventory', icon: Package },
          { id: 'users', label: 'Users', icon: Users },
          { id: 'settings', label: 'Settings', icon: Settings }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all whitespace-nowrap ${
              activeTab === tab.id 
                ? 'bg-primary text-black' 
                : 'bg-foreground/5 text-foreground/60 hover:bg-foreground/10 hover:text-foreground'
            }`}
          >
            <tab.icon className="w-5 h-5" />
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'orders' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Orders List */}
          <div className="lg:col-span-2 space-y-4">
            {loading ? (
              <div className="text-center py-12 text-foreground/60">Loading orders...</div>
            ) : filteredOrders.length === 0 ? (
              <div className="text-center py-12 text-foreground/60 bg-foreground/5 rounded-2xl border border-foreground/10">
                No orders found.
              </div>
            ) : (
              filteredOrders.map(order => (
                <Card 
                  key={order.id} 
                  className={`cursor-pointer transition-all overflow-hidden ${selectedOrder?.id === order.id ? 'border-primary shadow-[0_0_20px_rgba(34,197,94,0.1)]' : 'hover:border-foreground/20'}`}
                  onClick={() => setSelectedOrder(order)}
                >
                  <div className="p-6 flex flex-col sm:flex-row justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-foreground font-bold">{order.customer.name}</span>
                        <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getStatusColor(order.status)}`}>
                          {order.status}
                        </span>
                      </div>
                      <p className="text-sm text-foreground/60 mb-1">Order ID: {order.orderId || order.id}</p>
                      <p className="text-sm text-foreground/60">{order.createdAt?.toDate ? new Date(order.createdAt.toDate()).toLocaleString() : 'N/A'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-black text-primary mb-1">₹{order.total}</p>
                      <p className="text-sm text-foreground/60">{order.items.length} items</p>
                      <p className="text-[10px] text-foreground/40 mt-1 truncate max-w-[150px] ml-auto">
                        {order.items.map((i: any) => i.name).join(', ')}
                      </p>
                    </div>
                  </div>

                  {/* Quick Actions directly on the card */}
                  <div className="px-6 pb-4 pt-3 border-t border-foreground/10 flex flex-wrap gap-2 items-center bg-foreground/5">
                    <span className="text-xs font-bold text-foreground/50 uppercase tracking-wider mr-2">Quick Update:</span>
                    
                    {order.status === 'Pending' && (
                      <Button 
                        variant="outline" 
                        className="py-1.5 px-3 text-xs"
                        onClick={(e) => { e.stopPropagation(); updateOrderStatus(order.id, 'Confirmed', order.customer.email, order.customer.name); }}
                      >
                        <CheckCircle className="w-3 h-3 mr-1 inline" /> Confirm
                      </Button>
                    )}
                    
                    {(order.status === 'Pending' || order.status === 'Confirmed') && (
                      <Button 
                        variant="outline" 
                        className="py-1.5 px-3 text-xs"
                        onClick={(e) => { e.stopPropagation(); updateOrderStatus(order.id, 'Shipped', order.customer.email, order.customer.name); }}
                      >
                        <Truck className="w-3 h-3 mr-1 inline" /> Ship
                      </Button>
                    )}

                    {(order.status !== 'Delivered' && order.status !== 'Cancelled' && !order.status.includes('Return')) && (
                      <Button 
                        className="py-1.5 px-3 text-xs bg-green-500 hover:bg-green-600 text-white border-none"
                        onClick={(e) => { e.stopPropagation(); updateOrderStatus(order.id, 'Delivered', order.customer.email, order.customer.name); }}
                      >
                        <Package className="w-3 h-3 mr-1 inline" /> Mark Delivered
                      </Button>
                    )}

                    {order.status === 'Return Requested' && (
                      <>
                        <Button 
                          className="py-1.5 px-3 text-xs bg-green-500 hover:bg-green-600 text-white border-none"
                          onClick={(e) => { e.stopPropagation(); updateOrderStatus(order.id, 'Return Approved', order.customer.email, order.customer.name); }}
                        >
                          Approve Return
                        </Button>
                        <Button 
                          className="py-1.5 px-3 text-xs bg-red-500 hover:bg-red-600 text-white border-none"
                          onClick={(e) => { e.stopPropagation(); updateOrderStatus(order.id, 'Return Rejected', order.customer.email, order.customer.name); }}
                        >
                          Reject Return
                        </Button>
                      </>
                    )}
                  </div>
                </Card>
              ))
            )}
          </div>

          {/* Order Details Panel */}
          <div className="lg:col-span-1">
            <AnimatePresence mode="wait">
              {selectedOrder ? (
                <motion.div
                  key={selectedOrder.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="sticky top-32"
                >
                  <Card className="p-6">
                    <h3 className="text-xl font-bold text-foreground mb-6 border-b border-foreground/10 pb-4">Order Details</h3>
                    <p className="text-xs font-bold text-primary mb-4 uppercase tracking-widest">ID: {selectedOrder.orderId || selectedOrder.id}</p>
                    
                    <div className="space-y-6">
                      <div>
                        <h4 className="text-sm font-bold text-foreground/50 uppercase tracking-widest mb-2">Customer</h4>
                        <p className="text-foreground font-medium">{selectedOrder.customer.name}</p>
                        <p className="text-foreground/60 text-sm">{selectedOrder.customer.email}</p>
                        <p className="text-foreground/60 text-sm">{selectedOrder.customer.phone}</p>
                      </div>

                      <div>
                        <h4 className="text-sm font-bold text-foreground/50 uppercase tracking-widest mb-2">Delivery Address</h4>
                        <div className="flex items-start gap-2 text-foreground/60 text-sm bg-foreground/5 p-3 rounded-xl border border-foreground/10">
                          <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
                          <p>{selectedOrder.customer.address}, {selectedOrder.pincodeDetails?.city}, {selectedOrder.pincodeDetails?.state} - {selectedOrder.customer.pincode}</p>
                        </div>
                      </div>

                      <div>
                        <h4 className="text-sm font-bold text-foreground/50 uppercase tracking-widest mb-2">Items</h4>
                        <div className="space-y-3">
                          {selectedOrder.items.map((item: any, i: number) => (
                            <div key={i} className="flex justify-between items-center text-sm">
                              <span className="text-foreground/70">{item.name} <span className="text-foreground/50">x{item.quantity}</span></span>
                              <span className="text-foreground font-medium">₹{item.price * item.quantity}</span>
                            </div>
                          ))}
                          <div className="pt-3 border-t border-foreground/10 flex justify-between items-center">
                            <span className="text-foreground/60 font-bold">Total</span>
                            <span className="text-xl font-black text-primary">₹{selectedOrder.total}</span>
                          </div>
                        </div>
                      </div>

                      {selectedOrder.paymentMethod && (
                        <div>
                          <h4 className="text-sm font-bold text-foreground/50 uppercase tracking-widest mb-2">Payment Method</h4>
                          <div className="flex items-center gap-2 text-primary font-bold bg-primary/5 p-3 rounded-xl border border-primary/20">
                            <Truck className="w-5 h-5" />
                            {selectedOrder.paymentMethod}
                          </div>
                        </div>
                      )}

                      {selectedOrder.paymentProof && (
                        <div>
                          <h4 className="text-sm font-bold text-foreground/50 uppercase tracking-widest mb-2">Payment Proof</h4>
                          <img src={selectedOrder.paymentProof} alt="Payment Proof" className="w-full rounded-xl border border-foreground/10" />
                        </div>
                      )}

                      <div>
                        <h4 className="text-sm font-bold text-foreground/50 uppercase tracking-widest mb-3">Update Status</h4>
                        <div className="grid grid-cols-2 gap-2">
                          <Button 
                            variant="outline" 
                            onClick={() => updateOrderStatus(selectedOrder.id, 'Confirmed', selectedOrder.customer.email, selectedOrder.customer.name)}
                            disabled={selectedOrder.status === 'Confirmed'}
                            className="text-xs py-2"
                          >
                            <CheckCircle className="w-3 h-3 mr-1" /> Confirm
                          </Button>
                          <Button 
                            variant="outline" 
                            onClick={() => updateOrderStatus(selectedOrder.id, 'Shipped', selectedOrder.customer.email, selectedOrder.customer.name)}
                            disabled={selectedOrder.status === 'Shipped'}
                            className="text-xs py-2"
                          >
                            <Truck className="w-3 h-3 mr-1" /> Ship
                          </Button>
                          <Button 
                            variant="outline" 
                            onClick={() => updateOrderStatus(selectedOrder.id, 'Delivered', selectedOrder.customer.email, selectedOrder.customer.name)}
                            disabled={selectedOrder.status === 'Delivered'}
                            className="text-xs py-2"
                          >
                            <Package className="w-3 h-3 mr-1" /> Deliver
                          </Button>
                          <Button 
                            variant="outline" 
                            onClick={() => updateOrderStatus(selectedOrder.id, 'Cancelled', selectedOrder.customer.email, selectedOrder.customer.name)}
                            disabled={selectedOrder.status === 'Cancelled'}
                            className="text-xs py-2 text-red-500 hover:text-red-400"
                          >
                            <XCircle className="w-3 h-3 mr-1" /> Cancel
                          </Button>
                        </div>
                      </div>

                      {selectedOrder.status === 'Return Requested' && (
                        <div className="mt-6 p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-xl">
                          <h4 className="text-sm font-bold text-yellow-500 mb-2 flex items-center gap-2">
                            <Bell className="w-4 h-4" /> Return Requested
                          </h4>
                          <p className="text-sm text-foreground/80 mb-4"><strong>Reason:</strong> {selectedOrder.returnReason}</p>
                          <div className="flex gap-2">
                            <Button 
                              className="flex-1 bg-green-500 hover:bg-green-600 text-white border-none py-2 text-xs"
                              onClick={() => updateOrderStatus(selectedOrder.id, 'Return Approved', selectedOrder.customer.email, selectedOrder.customer.name)}
                            >
                              Approve Return
                            </Button>
                            <Button 
                              className="flex-1 bg-red-500 hover:bg-red-600 text-white border-none py-2 text-xs"
                              onClick={() => updateOrderStatus(selectedOrder.id, 'Return Rejected', selectedOrder.customer.email, selectedOrder.customer.name)}
                            >
                              Reject Return
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </Card>
                </motion.div>
              ) : (
                <div className="h-full flex items-center justify-center text-foreground/50 p-12 border border-dashed border-foreground/10 rounded-3xl">
                  Select an order to view details
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}

      {activeTab === 'inventory' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-2xl font-bold text-foreground">Product Inventory</h3>
            <Button onClick={() => {
              setCurrentProduct(null);
              setProductForm({ name: '', unit: '', price: '', category: '', image: '', stock: '' });
              setIsEditingProduct(true);
            }} className="btn-primary">
              <Plus className="w-5 h-5 mr-2" /> Add Product
            </Button>
          </div>

          {isEditingProduct && (
            <Card className="p-6 mb-8 border-primary/50">
              <h4 className="text-xl font-bold text-foreground mb-4">{currentProduct ? 'Edit Product' : 'Add New Product'}</h4>
              <form onSubmit={handleProductSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground/60 mb-1">Product Name</label>
                  <input required type="text" value={productForm.name} onChange={e => setProductForm({...productForm, name: e.target.value})} className="w-full bg-foreground/5 border border-foreground/10 rounded-xl px-4 py-2 text-foreground focus:border-primary outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground/60 mb-1">Unit (e.g., 1 kg, 50 kg Bag)</label>
                  <input required type="text" value={productForm.unit} onChange={e => setProductForm({...productForm, unit: e.target.value})} className="w-full bg-foreground/5 border border-foreground/10 rounded-xl px-4 py-2 text-foreground focus:border-primary outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground/60 mb-1">Price (₹)</label>
                  <input required type="number" value={productForm.price} onChange={e => setProductForm({...productForm, price: e.target.value})} className="w-full bg-foreground/5 border border-foreground/10 rounded-xl px-4 py-2 text-foreground focus:border-primary outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground/60 mb-1">Category</label>
                  <input required type="text" value={productForm.category} onChange={e => setProductForm({...productForm, category: e.target.value})} className="w-full bg-foreground/5 border border-foreground/10 rounded-xl px-4 py-2 text-foreground focus:border-primary outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground/60 mb-1">Stock Quantity</label>
                  <input required type="number" value={productForm.stock} onChange={e => setProductForm({...productForm, stock: e.target.value})} className="w-full bg-foreground/5 border border-foreground/10 rounded-xl px-4 py-2 text-foreground focus:border-primary outline-none" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-foreground/60 mb-1">Product Image</label>
                  <input 
                    type="file" 
                    accept="image/*" 
                    onChange={e => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          setProductForm({...productForm, image: reader.result as string});
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                    className="w-full bg-foreground/5 border border-foreground/10 rounded-xl px-4 py-2 text-foreground focus:border-primary outline-none mb-2" 
                  />
                  <input 
                    type="url" 
                    value={productForm.image} 
                    onChange={e => setProductForm({...productForm, image: e.target.value})} 
                    placeholder="Or enter image URL"
                    className="w-full bg-foreground/5 border border-foreground/10 rounded-xl px-4 py-2 text-foreground focus:border-primary outline-none" 
                  />
                </div>
                <div className="md:col-span-2 flex justify-end gap-3 mt-4">
                  <Button type="button" variant="outline" onClick={() => setIsEditingProduct(false)}>Cancel</Button>
                  <Button type="submit" className="btn-primary">Save Product</Button>
                </div>
              </form>
            </Card>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase())).map(product => (
              <Card key={product.id} className="overflow-hidden flex flex-col">
                <div className="h-48 overflow-hidden relative">
                  <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                  <div className="absolute top-2 right-2 flex gap-2">
                    <button onClick={() => handleEditProduct(product)} className="p-2 bg-foreground/5 backdrop-blur-md rounded-full text-foreground hover:bg-primary hover:text-black transition-colors">
                      <Edit className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDeleteProduct(product.id)} className="p-2 bg-foreground/5 backdrop-blur-md rounded-full text-foreground hover:bg-red-500 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="text-lg font-bold text-foreground">{product.name}</h4>
                    <span className="text-primary font-black">₹{product.price}</span>
                  </div>
                  <p className="text-sm text-foreground/60 mb-4">{product.unit} • {product.category}</p>
                  <div className="mt-auto pt-4 border-t border-foreground/10 flex justify-between items-center text-sm">
                    <span className="text-foreground/50">Stock:</span>
                    <span className={`font-bold ${product.stock > 10 ? 'text-green-500' : 'text-red-500'}`}>{product.stock} units</span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="space-y-4">
          <h3 className="text-2xl font-bold text-foreground mb-6">Registered Customers</h3>
          <div className="grid gap-4">
            {users.map(user => (
              <Card key={user.uid} className="p-6 flex items-center gap-4">
                <img src={user.photoURL} alt={user.displayName} className="w-12 h-12 rounded-full border border-foreground/10" />
                <div className="flex-1">
                  <h4 className="text-lg font-bold text-foreground">{user.displayName}</h4>
                  <p className="text-sm text-foreground/60">{user.email}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-foreground/50">Role: {user.role || 'user'}</p>
                  <p className="text-xs text-foreground/40">Last Login: {user.lastLogin ? new Date(user.lastLogin).toLocaleString() : 'N/A'}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="space-y-6 max-w-3xl">
          <h3 className="text-2xl font-bold text-foreground mb-6">Platform Settings</h3>
          
          <Card className="p-6 space-y-6">
            <div>
              <h4 className="text-lg font-bold text-foreground mb-4 border-b border-foreground/10 pb-2">General Configuration</h4>
              <div className="grid gap-6">
                <div>
                  <label className="block text-sm font-medium text-foreground/60 mb-2">Platform Name</label>
                  <input type="text" defaultValue="KisanSetu" className="w-full bg-foreground/5 border border-foreground/10 rounded-xl px-4 py-3 text-foreground focus:border-primary outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground/60 mb-2">Support Email</label>
                  <input type="email" defaultValue="support@kisansetu.com" className="w-full bg-foreground/5 border border-foreground/10 rounded-xl px-4 py-3 text-foreground focus:border-primary outline-none" />
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-lg font-bold text-foreground mb-4 border-b border-foreground/10 pb-2">Delivery & Fees</h4>
              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-foreground/60 mb-2">Base Delivery Fee (₹)</label>
                  <input type="number" defaultValue="50" className="w-full bg-foreground/5 border border-foreground/10 rounded-xl px-4 py-3 text-foreground focus:border-primary outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground/60 mb-2">Free Delivery Threshold (₹)</label>
                  <input type="number" defaultValue="1000" className="w-full bg-foreground/5 border border-foreground/10 rounded-xl px-4 py-3 text-foreground focus:border-primary outline-none" />
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-lg font-bold text-foreground mb-4 border-b border-foreground/10 pb-2">System Status</h4>
              <div className="flex items-center justify-between p-4 bg-foreground/5 rounded-xl border border-foreground/10">
                <div>
                  <p className="font-bold text-foreground">Maintenance Mode</p>
                  <p className="text-sm text-foreground/60">Disable access for regular users</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" />
                  <div className="w-11 h-6 bg-foreground/20 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-500"></div>
                </label>
              </div>
            </div>

            <div className="pt-4 flex justify-end">
              <Button onClick={() => addNotification({ title: 'Settings Saved', message: 'Platform settings updated successfully.', type: 'success' })} className="btn-primary">
                Save Changes
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
