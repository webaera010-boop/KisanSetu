import React, { useState, useRef, useEffect } from 'react';
import { User, Bell, Check, TrendingUp, TrendingDown, Info, Settings, Moon, Sun, Search, LogOut, Shield, Sprout } from 'lucide-react';
import { useNotifications } from '../../contexts/NotificationContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useTheme } from '../../contexts/ThemeContext';
import { motion, AnimatePresence } from 'motion/react';

import { auth } from '../../lib/firebase';

export function Navbar({ onNavigate, onSearch }: { onNavigate: (page: string) => void, onSearch: (query: string) => void }) {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const { t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const [showDropdown, setShowDropdown] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const profileDropdownRef = useRef<HTMLDivElement>(null);
  const isAdmin = auth.currentUser?.email === 'webaera.010@gmail.com';

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target as Node)) {
        setShowProfileDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      onSearch(searchQuery.trim());
    }
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-xl bg-background/80 border-b border-foreground/5 shadow-sm">
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        <button onClick={() => onNavigate('landing')} className="flex items-center gap-3 group">
          <img 
            src="/KisanSetu-Logo-Final.jpg" 
            alt="KisanSetu Logo" 
            className="h-10 w-auto group-hover:scale-105 transition-transform drop-shadow-md rounded-lg" 
          />
        </button>
        
        <div className="hidden md:flex items-center gap-8 text-xs font-black uppercase tracking-widest text-foreground/60">
          <button onClick={() => onNavigate('upload')} className="hover:text-primary transition-colors text-primary flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            Scan Crop
          </button>
          <button onClick={() => onNavigate('shop')} className="hover:text-foreground transition-colors">Shop</button>
          <button onClick={() => onNavigate('history')} className="hover:text-foreground transition-colors">{t('history')}</button>
          <button onClick={() => onNavigate('guidance')} className="hover:text-foreground transition-colors">Guidance</button>
          <button onClick={() => onNavigate('insights')} className="hover:text-foreground transition-colors">{t('marketInsights')}</button>
          <button onClick={() => onNavigate('compare')} className="hover:text-foreground transition-colors">{t('compareCrops')}</button>
        </div>

        <div className="flex items-center gap-4">
          <form onSubmit={handleSearch} className="hidden lg:flex relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/60" />
            <input 
              type="text" 
              placeholder="Search..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-foreground/5 border border-foreground/10 text-foreground pl-9 pr-4 py-2 rounded-xl text-sm focus:border-primary/50 outline-none transition-all w-48 focus:w-64"
            />
          </form>
          {/* Notifications Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button 
              onClick={() => setShowDropdown(!showDropdown)} 
              className={`relative w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                showDropdown ? 'bg-primary text-black' : 'bg-foreground/5 text-foreground/60 hover:text-foreground hover:bg-foreground/10'
              }`}
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-foreground text-[10px] font-bold flex items-center justify-center rounded-full border-2 border-black">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            <AnimatePresence>
              {showDropdown && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  className="absolute right-0 mt-4 w-80 bg-background/90 backdrop-blur-2xl border border-foreground/10 rounded-3xl shadow-2xl overflow-hidden z-50"
                >
                  <div className="p-5 border-b border-foreground/5 flex items-center justify-between bg-foreground/5">
                    <h3 className="text-foreground font-black text-xs uppercase tracking-widest">{t('notifications')}</h3>
                    {unreadCount > 0 && (
                      <button 
                        onClick={markAllAsRead}
                        className="text-[10px] font-black text-primary hover:text-primary-light flex items-center gap-1 uppercase tracking-widest"
                      >
                        <Check className="w-3 h-3" /> Mark all read
                      </button>
                    )}
                  </div>
                  
                  <div className="max-h-96 overflow-y-auto custom-scrollbar">
                    {notifications.length === 0 ? (
                      <div className="p-10 text-center text-foreground/50 text-xs font-medium">
                        No notifications yet.
                      </div>
                    ) : (
                      <div className="flex flex-col">
                        {notifications.map(notif => (
                          <div 
                            key={notif.id} 
                            onClick={() => !notif.read && markAsRead(notif.id)}
                            className={`p-5 border-b border-foreground/5 hover:bg-foreground/5 transition-colors cursor-pointer flex gap-4 ${!notif.read ? 'bg-primary/5' : 'opacity-50'}`}
                          >
                            <div className={`mt-1 shrink-0 ${
                              notif.type === 'success' ? 'text-green-500' : 
                              notif.type === 'alert' ? 'text-red-500' : 'text-blue-500'
                            }`}>
                              {notif.type === 'success' ? <TrendingUp className="w-4 h-4" /> : 
                               notif.type === 'alert' ? <TrendingDown className="w-4 h-4" /> : 
                               <Info className="w-4 h-4" />}
                            </div>
                            <div className="flex-1">
                              <div className="flex items-start justify-between gap-2 mb-1">
                                <h4 className={`text-sm font-bold ${!notif.read ? 'text-foreground' : 'text-foreground/60'}`}>
                                  {notif.title}
                                </h4>
                                {!notif.read && <span className="w-2 h-2 rounded-full bg-primary shrink-0 mt-1.5 shadow-[0_0_10px_rgba(34,197,94,0.5)]" />}
                              </div>
                              <p className="text-xs text-foreground/50 line-clamp-2 mb-2 leading-relaxed">{notif.message}</p>
                              <p className="text-[10px] text-foreground/50 font-bold uppercase tracking-tighter">
                                {notif.time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button 
            onClick={toggleTheme} 
            className="relative w-14 h-8 rounded-full bg-foreground/10 flex items-center p-1 transition-colors hover:bg-foreground/20"
            aria-label="Toggle Theme"
          >
            <motion.div 
              layout
              className="w-6 h-6 rounded-full bg-background shadow-md flex items-center justify-center"
              animate={{ x: theme === 'dark' ? 24 : 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 30 }}
            >
              {theme === 'dark' ? <Moon className="w-3 h-3 text-foreground" /> : <Sun className="w-3 h-3 text-foreground" />}
            </motion.div>
          </button>

          {/* Profile Dropdown */}
          <div className="relative" ref={profileDropdownRef}>
            <button 
              onClick={() => setShowProfileDropdown(!showProfileDropdown)} 
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all border ${
                showProfileDropdown ? 'bg-primary text-black border-primary' : 'bg-primary/10 text-primary border-primary/20 hover:bg-primary hover:text-black'
              }`}
            >
              <User className="w-5 h-5" />
            </button>

            <AnimatePresence>
              {showProfileDropdown && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  className="absolute right-0 mt-4 w-56 bg-background/90 backdrop-blur-2xl border border-foreground/10 rounded-3xl shadow-2xl overflow-hidden z-50 py-2"
                >
                  <div className="px-4 py-3 border-b border-foreground/5">
                    <p className="text-sm font-bold text-foreground truncate">{auth.currentUser?.displayName || 'Farmer'}</p>
                    <p className="text-xs text-foreground/60 truncate">{auth.currentUser?.email || 'Guest'}</p>
                  </div>
                  <div className="py-2">
                    <button 
                      onClick={() => { onNavigate('profile'); setShowProfileDropdown(false); }}
                      className="w-full text-left px-4 py-2.5 text-sm text-foreground/70 hover:text-foreground hover:bg-foreground/5 transition-colors flex items-center gap-3"
                    >
                      <User className="w-4 h-4" /> My Profile
                    </button>
                    {isAdmin && (
                      <button 
                        onClick={() => { onNavigate('admin'); setShowProfileDropdown(false); }}
                        className="w-full text-left px-4 py-2.5 text-sm text-purple-400 hover:text-purple-300 hover:bg-foreground/5 transition-colors font-medium flex items-center gap-3"
                      >
                        <Shield className="w-4 h-4" /> Admin Dashboard
                      </button>
                    )}
                    <button 
                      onClick={() => { onNavigate('settings'); setShowProfileDropdown(false); }}
                      className="w-full text-left px-4 py-2.5 text-sm text-foreground/70 hover:text-foreground hover:bg-foreground/5 transition-colors flex items-center gap-3"
                    >
                      <Settings className="w-4 h-4" /> Settings
                    </button>
                  </div>
                  <div className="border-t border-foreground/5 py-2">
                    <button 
                      onClick={() => { 
                        auth.signOut(); 
                        setShowProfileDropdown(false); 
                        onNavigate('landing');
                      }}
                      className="w-full text-left px-4 py-2.5 text-sm text-red-400 hover:text-red-300 hover:bg-foreground/5 transition-colors flex items-center gap-3"
                    >
                      <LogOut className="w-4 h-4" /> Sign Out
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </nav>
  );
}
