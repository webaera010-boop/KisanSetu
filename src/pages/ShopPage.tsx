import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShoppingCart, Plus, Minus, X, Upload, Check, MapPin, Share2, Search, Filter, Star, ShieldCheck, Truck, ArrowRight, Heart } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useCart, Product } from '../contexts/CartContext';
import { auth, db } from '../lib/firebase';
import { collection, getDocs, setDoc, doc, updateDoc, addDoc, serverTimestamp } from 'firebase/firestore';

const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod_1',
    name: 'Vermicompost',
    category: 'Fertilizer',
    price: 150,
    image: '/Product-Images/Organic-Vermicompost.png',
    description: '1 kg - High-quality organic compost rich in nutrients for soil health.',
    unit: 'kg'
  },
  {
    id: 'prod_2',
    name: 'Cow Dung Manure',
    category: 'Fertilizer',
    price: 350,
    image: '/Product-Images/Cow-Dung-Manure.png',
    description: '5 kg - Natural fertilizer for healthy crops and sustainable farming.',
    unit: 'kg'
  },
  {
    id: 'prod_3',
    name: 'Neem Cake Powder',
    category: 'Pesticide',
    price: 200,
    image: '/Product-Images/Neem-Cake-Powder.png',
    description: '1 kg - Natural pest repellent and soil conditioner for organic growth.',
    unit: 'kg'
  },
  {
    id: 'prod_4',
    name: 'NPK 19-19-19',
    category: 'Fertilizer',
    price: 300,
    image: '/Product-Images/NPK.png',
    description: '1 kg - Balanced nutrients for optimal plant growth and yield.',
    unit: 'kg'
  },
  {
    id: 'prod_5',
    name: 'Epsom Salt',
    category: 'Fertilizer',
    price: 250,
    image: '/Product-Images/Epsom-Salt.png',
    description: '1 kg - Boosts seed germination and chlorophyll production.',
    unit: 'kg'
  },
  {
    id: 'prod_6',
    name: 'Seaweed Liquid',
    category: 'Fertilizer',
    price: 550,
    image: '/Product-Images/Seaweed-Liquid.png',
    description: '1 Litre - Organic growth promoter and stress reliever for plants.',
    unit: 'Litre'
  },
  {
    id: 'prod_7',
    name: 'Urea',
    category: 'Fertilizer',
    price: 280,
    image: '/Product-Images/Urea.png',
    description: '50 kg Bag - High nitrogen fertilizer for leafy growth.',
    unit: 'Bag'
  },
  {
    id: 'prod_8',
    name: 'DAP',
    category: 'Fertilizer',
    price: 1250,
    image: '/Product-Images/DAP.png',
    description: '50 kg Bag - Di-ammonium Phosphate for strong root development.',
    unit: 'Bag'
  }
];

export function ShopPage() {
  const { items, addToCart, removeFromCart, updateQuantity, total, clearCart } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckout, setIsCheckout] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState(1);
  const [wishlist, setWishlist] = useState<string[]>([]);
  
  // Checkout Form State
  const [name, setName] = useState(auth.currentUser?.displayName || '');
  const [phone, setPhone] = useState('');
  const [pincode, setPincode] = useState('');
  const [address, setAddress] = useState('');
  const [pincodeDetails, setPincodeDetails] = useState<{ city: string, state: string } | null>(null);
  const [paymentProof, setPaymentProof] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [lastOrderId, setLastOrderId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  useEffect(() => {
    if (auth.currentUser?.displayName && !name) {
      setName(auth.currentUser.displayName);
    }
  }, [auth.currentUser, name]);

  const categories = ['All', ...new Set(INITIAL_PRODUCTS.map(p => p.category))];

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         product.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || product.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const toggleWishlist = (id: string) => {
    setWishlist(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, 'products'));
        if (querySnapshot.empty) {
          // Seed initial products if empty
          const seededProducts = [];
          for (const prod of INITIAL_PRODUCTS) {
            await setDoc(doc(db, 'products', prod.id), {
              name: prod.name,
              unit: prod.description.split(' - ')[0],
              price: prod.price,
              category: prod.category,
              image: prod.image,
              stock: 100
            });
            seededProducts.push(prod);
          }
          setProducts(seededProducts);
        } else {
          const fetchedProducts = await Promise.all(querySnapshot.docs.map(async (document) => {
            const data = document.data();
            let imageUrl = data.image;
            
            // Migration: Update unsplash URLs to local images
            if (imageUrl && imageUrl.includes('unsplash.com')) {
              const initialMatch = INITIAL_PRODUCTS.find(p => p.id === document.id || p.name === data.name);
              if (initialMatch) {
                imageUrl = initialMatch.image;
                try {
                  await updateDoc(doc(db, 'products', document.id), { image: imageUrl });
                } catch (e) {
                  console.error("Failed to update product image migration", e);
                }
              }
            }

            return {
              id: document.id,
              name: data.name,
              category: data.category,
              price: data.price,
              image: imageUrl,
              description: `${data.unit} - ${data.name}`,
              unit: data.unit
            };
          }));
          setProducts(fetchedProducts);
        }
      } catch (error) {
        console.error("Error fetching products:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  const handlePincodeChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setPincode(val);
    if (val.length === 6) {
      try {
        const res = await fetch(`https://api.postalpincode.in/pincode/${val}`);
        const data = await res.json();
        if (data[0].Status === 'Success') {
          setPincodeDetails({
            city: data[0].PostOffice[0].District,
            state: data[0].PostOffice[0].State
          });
        } else {
          setPincodeDetails(null);
        }
      } catch (err) {
        console.error(err);
      }
    } else {
      setPincodeDetails(null);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPaymentProof(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Confirm Order clicked. Cart items:", items);
    
    if (items.length === 0) {
      alert("Your cart is empty!");
      return;
    }

    if (!name || name.trim().length < 2) {
      alert("Please enter your full name.");
      return;
    }

    if (!phone || phone.trim().length < 10) {
      alert("Please enter a valid phone number.");
      return;
    }

    setIsPlacingOrder(true);
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer: { name, email: auth.currentUser?.email, phone, address, pincode },
          items,
          total,
          pincodeDetails,
          paymentMethod: 'Cash on Delivery'
        })
      });
      
      const result = await response.json();
      
      if (result.success) {
        setLastOrderId(result.orderId);
        // Save to Firestore for Admin Dashboard
        try {
          await addDoc(collection(db, 'orders'), {
            orderId: result.orderId,
            uid: auth.currentUser?.uid,
            customer: { name, email: auth.currentUser?.email, phone, address, pincode },
            items,
            total,
            pincodeDetails,
            paymentMethod: 'Cash on Delivery',
            status: 'Pending',
            createdAt: serverTimestamp()
          });
        } catch (fsError) {
          console.error("Firestore save error:", fsError);
        }

        setOrderSuccess(true);
        clearCart();
        setTimeout(() => {
          setIsCheckout(false);
          setIsCartOpen(false);
          setOrderSuccess(false);
          setCheckoutStep(1);
          setLastOrderId('');
        }, 10000);
      } else {
        throw new Error(result.error || 'Failed to process order');
      }
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Failed to place order");
    } finally {
      setIsPlacingOrder(false);
    }
  };

  const handleShareCart = async () => {
    if (items.length === 0) return;
    
    const cartText = items.map(item => `${item.name} (x${item.quantity}) - ₹${item.price * item.quantity}`).join('\n');
    const shareText = `Check out my cart on KisanSetu:\n\n${cartText}\n\nTotal: ₹${total}`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'My KisanSetu Cart',
          text: shareText,
        });
      } catch (err) {
        console.error('Error sharing:', err);
      }
    } else {
      navigator.clipboard.writeText(shareText);
      alert('Cart details copied to clipboard!');
    }
  };

  return (
    <div 
      className="min-h-screen relative bg-cover bg-center bg-fixed"
      style={{ backgroundImage: "url('https://picsum.photos/seed/farmshop/1920/1080?blur=4')" }}
    >
      <div className="absolute inset-0 bg-black/70 z-0"></div>
      <div className="relative z-10 pt-32 pb-20 px-6 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-6">
        <div>
          <h2 className="text-5xl font-black text-foreground mb-4 tracking-tighter">Smart Shop</h2>
          <p className="text-foreground/60 font-medium">Premium agricultural products delivered to your farm.</p>
        </div>
        <div className="flex items-center gap-4 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/40" />
            <input 
              type="text" 
              placeholder="Search products..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-foreground/5 border border-foreground/10 rounded-2xl py-3 pl-10 pr-4 text-sm focus:border-primary outline-none transition-all"
            />
          </div>
          <button 
            onClick={() => setIsCartOpen(true)}
            className="relative w-14 h-14 rounded-2xl bg-foreground/5 border border-foreground/10 flex items-center justify-center hover:bg-foreground/10 transition-colors shrink-0"
          >
            <ShoppingCart className="w-6 h-6 text-foreground" />
            {items.length > 0 && (
              <span className="absolute -top-2 -right-2 w-6 h-6 bg-primary text-black text-xs font-bold flex items-center justify-center rounded-full">
                {items.reduce((sum, item) => sum + item.quantity, 0)}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Categories */}
      <div className="flex gap-3 mb-12 overflow-x-auto pb-4 no-scrollbar">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-6 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all ${
              selectedCategory === cat 
                ? 'bg-primary text-black' 
                : 'bg-foreground/5 text-foreground/60 hover:bg-foreground/10'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-8">
        {loading ? (
          <div className="col-span-full text-center py-24">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-foreground/40 font-bold uppercase tracking-widest text-xs">Loading products...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="col-span-full text-center py-24">
            <Search className="w-12 h-12 text-foreground/10 mx-auto mb-4" />
            <p className="text-foreground/40 font-bold uppercase tracking-widest text-xs">No products found</p>
          </div>
        ) : filteredProducts.map(product => (
          <Card key={product.id} className="overflow-hidden bg-foreground/5 border-foreground/10 group flex flex-col h-full">
            <div 
              className="h-56 overflow-hidden relative cursor-pointer"
              onClick={() => setSelectedProduct(product)}
            >
              <img src={product.image} alt={product.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
              <div className="absolute top-4 left-4 px-3 py-1 bg-black/60 backdrop-blur-md rounded-full border border-foreground/10 text-[10px] font-bold text-foreground uppercase tracking-widest">
                {product.category}
              </div>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  toggleWishlist(product.id);
                }}
                className={`absolute top-4 right-4 w-10 h-10 rounded-full backdrop-blur-md flex items-center justify-center transition-all ${
                  wishlist.includes(product.id) ? 'bg-red-500 text-white' : 'bg-black/40 text-white hover:bg-black/60'
                }`}
              >
                <Heart className={`w-5 h-5 ${wishlist.includes(product.id) ? 'fill-current' : ''}`} />
              </button>
              <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <Button variant="outline" className="bg-background/80 backdrop-blur-md border-none">View Details</Button>
              </div>
            </div>
            <div className="p-6 flex flex-col flex-1">
              <h3 className="text-xl font-bold text-foreground mb-2">{product.name}</h3>
              <p className="text-sm text-foreground/60 mb-6 line-clamp-2 flex-1">{product.description}</p>
              <div className="flex items-center justify-between mt-auto">
                <span className="text-2xl font-black text-primary">₹{product.price}</span>
                <Button onClick={() => addToCart(product, 1)} className="btn-primary px-6">Add</Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Product Detail Modal */}
      <AnimatePresence>
        {selectedProduct && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-background w-full max-w-4xl rounded-[2.5rem] border border-foreground/10 overflow-hidden flex flex-col md:flex-row max-h-[90vh]"
            >
              <div className="md:w-1/2 relative h-64 md:h-auto">
                <img src={selectedProduct.image} alt={selectedProduct.name} className="w-full h-full object-cover" />
                <button 
                  onClick={() => setSelectedProduct(null)}
                  className="absolute top-6 left-6 w-10 h-10 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white hover:bg-black/60 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="md:w-1/2 p-8 md:p-12 overflow-y-auto custom-scrollbar">
                <div className="flex items-center gap-2 mb-4">
                  <span className="px-3 py-1 bg-primary/10 text-primary text-[10px] font-bold uppercase tracking-widest rounded-full">
                    {selectedProduct.category}
                  </span>
                  <div className="flex items-center gap-1 text-yellow-500">
                    <Star className="w-3 h-3 fill-current" />
                    <span className="text-xs font-bold">4.8 (120+ reviews)</span>
                  </div>
                </div>
                <h3 className="text-4xl font-black text-foreground mb-4">{selectedProduct.name}</h3>
                <p className="text-foreground/60 leading-relaxed mb-8">
                  {selectedProduct.description}. This premium product is sourced directly from certified manufacturers to ensure the highest quality for your crops.
                </p>

                <div className="grid grid-cols-2 gap-4 mb-8">
                  <div className="p-4 rounded-2xl bg-foreground/5 border border-foreground/5 flex items-center gap-3">
                    <ShieldCheck className="w-5 h-5 text-primary" />
                    <div>
                      <p className="text-[10px] font-bold text-foreground/40 uppercase tracking-widest">Quality</p>
                      <p className="text-sm font-bold text-foreground">Certified</p>
                    </div>
                  </div>
                  <div className="p-4 rounded-2xl bg-foreground/5 border border-foreground/5 flex items-center gap-3">
                    <Truck className="w-5 h-5 text-primary" />
                    <div>
                      <p className="text-[10px] font-bold text-foreground/40 uppercase tracking-widest">Delivery</p>
                      <p className="text-sm font-bold text-foreground">Fast & Safe</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-8 border-t border-foreground/10">
                  <div>
                    <p className="text-xs font-bold text-foreground/40 uppercase tracking-widest mb-1">Price</p>
                    <p className="text-4xl font-black text-primary">₹{selectedProduct.price}</p>
                  </div>
                  <Button 
                    onClick={() => {
                      addToCart(selectedProduct, 1);
                      setSelectedProduct(null);
                    }} 
                    className="btn-primary px-10 py-4 text-lg"
                  >
                    Add to Cart
                  </Button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Cart Sidebar */}
      <AnimatePresence>
        {isCartOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setIsCartOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100]"
            />
            <motion.div 
              initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 bottom-0 w-full max-w-md bg-background border-l border-foreground/10 z-[101] flex flex-col shadow-2xl"
            >
              <div className="p-6 border-b border-foreground/10 flex items-center justify-between bg-foreground/5">
                <h3 className="text-2xl font-black text-foreground">Your Cart</h3>
                <div className="flex items-center gap-4">
                  {items.length > 0 && (
                    <button onClick={handleShareCart} className="text-primary hover:text-primary-light flex items-center gap-2 text-sm font-bold">
                      <Share2 className="w-4 h-4" /> Share
                    </button>
                  )}
                  <button onClick={() => setIsCartOpen(false)} className="text-foreground/60 hover:text-foreground">
                    <X className="w-6 h-6" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
                {items.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-foreground/50">
                    <div className="w-24 h-24 rounded-full bg-foreground/5 flex items-center justify-center mb-6">
                      <ShoppingCart className="w-10 h-10 opacity-20" />
                    </div>
                    <p className="font-bold uppercase tracking-widest text-xs">Your cart is empty</p>
                    <Button variant="outline" className="mt-6" onClick={() => setIsCartOpen(false)}>Start Shopping</Button>
                  </div>
                ) : (
                  items.map(item => (
                    <div key={item.id} className="flex gap-4 bg-foreground/5 p-4 rounded-2xl border border-foreground/5 group">
                      <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0">
                        <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between items-start mb-1">
                          <h4 className="text-foreground font-bold">{item.name}</h4>
                          <button onClick={() => removeFromCart(item.id)} className="text-foreground/20 hover:text-red-500 transition-colors">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-primary font-bold mb-3">₹{item.price * item.quantity}</p>
                        <div className="flex items-center gap-3">
                          <button onClick={() => updateQuantity(item.id, item.quantity - 1)} className="w-8 h-8 rounded-lg bg-foreground/10 flex items-center justify-center hover:bg-foreground/20 text-foreground transition-colors">
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="text-foreground font-bold w-4 text-center">{item.quantity}</span>
                          <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="w-8 h-8 rounded-lg bg-foreground/10 flex items-center justify-center hover:bg-foreground/20 text-foreground transition-colors">
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {items.length > 0 && (
                <div className="p-8 border-t border-foreground/10 bg-foreground/5">
                  <div className="space-y-2 mb-6">
                    <div className="flex justify-between text-sm">
                      <span className="text-foreground/40 font-bold uppercase tracking-widest">Subtotal</span>
                      <span className="text-foreground font-bold">₹{total}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-foreground/40 font-bold uppercase tracking-widest">Shipping</span>
                      <span className="text-green-500 font-bold uppercase tracking-widest">Free</span>
                    </div>
                    <div className="flex justify-between pt-4 border-t border-foreground/10">
                      <span className="text-foreground/60 font-bold uppercase tracking-widest">Total</span>
                      <span className="text-3xl font-black text-foreground">₹{total}</span>
                    </div>
                  </div>
                  <Button onClick={() => setIsCheckout(true)} className="w-full btn-primary py-5 text-lg flex items-center justify-center gap-3">
                    Checkout Now <ArrowRight className="w-5 h-5" />
                  </Button>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Checkout Modal */}
      <AnimatePresence>
        {isCheckout && (
          <div className="fixed inset-0 z-[300] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-background w-full max-w-2xl rounded-[2.5rem] border border-foreground/10 overflow-hidden max-h-[90vh] flex flex-col shadow-2xl"
            >
              <div className="p-6 border-b border-foreground/10 flex justify-between items-center bg-foreground/5">
                <div className="flex items-center gap-4">
                  <h3 className="text-2xl font-black text-foreground">Checkout</h3>
                  <div className="flex items-center gap-2">
                    {[1, 2].map(step => (
                      <div 
                        key={step} 
                        className={`w-2 h-2 rounded-full transition-all duration-300 ${
                          checkoutStep === step ? 'w-6 bg-primary' : 'bg-foreground/10'
                        }`} 
                      />
                    ))}
                  </div>
                </div>
                <button onClick={() => setIsCheckout(false)} className="text-foreground/60 hover:text-foreground">
                  <X className="w-6 h-6" />
                </button>
              </div>
              
              <div className="p-8 overflow-y-auto custom-scrollbar">
                {orderSuccess ? (
                  <div className="text-center py-12">
                    <motion.div 
                      initial={{ scale: 0 }} animate={{ scale: 1 }}
                      className="w-24 h-24 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6"
                    >
                      <Check className="w-12 h-12 text-green-500" />
                    </motion.div>
                    <h2 className="text-3xl font-black text-foreground mb-4">Order Placed!</h2>
                    <div className="bg-primary/10 border border-primary/20 rounded-2xl p-6 mb-8">
                      <p className="text-xs font-bold text-primary uppercase tracking-widest mb-1">Order ID</p>
                      <p className="text-2xl font-black text-foreground">{lastOrderId}</p>
                    </div>
                    <p className="text-foreground/60 mb-8">Your order has been successfully placed and recorded in our system. You will receive a confirmation email shortly.</p>
                    <Button onClick={() => setIsCheckout(false)} className="px-12">Continue Shopping</Button>
                  </div>
                ) : (
                  <form onSubmit={handleCheckout} className="space-y-8">
                    {checkoutStep === 1 && (
                      <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                        <h4 className="text-xl font-bold text-foreground">Shipping Information</h4>
                        <div className="grid md:grid-cols-2 gap-6">
                          <div>
                            <label className="block text-xs font-bold text-foreground/50 uppercase tracking-widest mb-2">Full Name</label>
                            <input required type="text" value={name} onChange={e => setName(e.target.value)} className="w-full bg-foreground/5 border border-foreground/10 rounded-xl p-4 text-foreground focus:border-primary outline-none" />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-foreground/50 uppercase tracking-widest mb-2">Phone Number</label>
                            <input required type="tel" value={phone} onChange={e => setPhone(e.target.value)} className="w-full bg-foreground/5 border border-foreground/10 rounded-xl p-4 text-foreground focus:border-primary outline-none" />
                          </div>
                        </div>

                        <div className="grid md:grid-cols-2 gap-6">
                          <div>
                            <label className="block text-xs font-bold text-foreground/50 uppercase tracking-widest mb-2">Pincode</label>
                            <input required type="text" maxLength={6} value={pincode} onChange={handlePincodeChange} className="w-full bg-foreground/5 border border-foreground/10 rounded-xl p-4 text-foreground focus:border-primary outline-none" />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-foreground/50 uppercase tracking-widest mb-2">City / State</label>
                            <div className="w-full bg-foreground/5 border border-foreground/10 rounded-xl p-4 text-foreground/60 flex items-center gap-2">
                              <MapPin className="w-4 h-4" />
                              {pincodeDetails ? `${pincodeDetails.city}, ${pincodeDetails.state}` : 'Auto-detected'}
                            </div>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-foreground/50 uppercase tracking-widest mb-2">Full Address</label>
                          <textarea required value={address} onChange={e => setAddress(e.target.value)} rows={3} className="w-full bg-foreground/5 border border-foreground/10 rounded-xl p-4 text-foreground focus:border-primary outline-none resize-none" />
                        </div>

                        <Button type="button" onClick={() => setCheckoutStep(2)} className="w-full py-4">Review Order</Button>
                      </motion.div>
                    )}

                    {checkoutStep === 2 && (
                      <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                        <h4 className="text-xl font-bold text-foreground">Review Your Order</h4>
                        
                        <div className="space-y-4">
                          <div className="p-6 rounded-2xl bg-foreground/5 border border-foreground/5">
                            <p className="text-xs font-bold text-foreground/40 uppercase tracking-widest mb-3">Shipping To</p>
                            <p className="font-bold text-foreground">{name}</p>
                            <p className="text-sm text-foreground/60">{address}</p>
                            <p className="text-sm text-foreground/60">{pincodeDetails?.city}, {pincodeDetails?.state} - {pincode}</p>
                          </div>

                          <div className="p-6 rounded-2xl bg-foreground/5 border border-foreground/5">
                            <p className="text-xs font-bold text-foreground/40 uppercase tracking-widest mb-3">Payment Method</p>
                            <div className="flex items-center gap-3 text-primary font-bold">
                              <Truck className="w-5 h-5" />
                              Cash on Delivery
                            </div>
                          </div>

                          <div className="p-6 rounded-2xl bg-foreground/5 border border-foreground/5">
                            <p className="text-xs font-bold text-foreground/40 uppercase tracking-widest mb-3">Order Summary</p>
                            <div className="space-y-2">
                              {items.map(item => (
                                <div key={item.id} className="flex justify-between text-sm">
                                  <span className="text-foreground/60">{item.name} x {item.quantity}</span>
                                  <span className="text-foreground font-bold">₹{item.price * item.quantity}</span>
                                </div>
                              ))}
                              <div className="flex justify-between pt-3 border-t border-foreground/10 mt-2">
                                <span className="font-bold text-foreground">Total Amount</span>
                                <span className="font-black text-primary text-xl">₹{total}</span>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex gap-4">
                          <Button variant="outline" type="button" onClick={() => setCheckoutStep(1)} className="flex-1 py-4">Back</Button>
                          <Button type="submit" disabled={isPlacingOrder} className="flex-[2] py-4">
                            {isPlacingOrder ? 'Placing Order...' : 'Confirm Order'}
                          </Button>
                        </div>
                      </motion.div>
                    )}
                  </form>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      </div>
    </div>
  );
}
