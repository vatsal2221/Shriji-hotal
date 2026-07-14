import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Soup, Coffee, ConciergeBell, ShoppingBag, History, HelpCircle, 
  ChevronRight, Sparkles, Check, CheckCircle2, RotateCw, Trash2, Camera, MapPin 
} from 'lucide-react';
import { MenuItem, Order, OrderItem, MenuCategory } from '../types';

interface CustomerViewProps {
  menuItems: MenuItem[];
  onPlaceOrder: (order: { tableNumber: string; type: 'dining' | 'room_service' | 'amenity'; items: { menuItemId: string; name: string; price: number; quantity: number }[]; specialInstructions: string }) => Promise<Order>;
  activeOrders: Order[];
  config: { totalTables: number; prefix: 'Table' | 'Room' };
}

export default function CustomerView({ menuItems, onPlaceOrder, activeOrders, config }: CustomerViewProps) {
  const [selectedTable, setSelectedTable] = useState<string>('');
  const [activeTab, setActiveTab] = useState<MenuCategory>('food');
  const [cart, setCart] = useState<{ [key: string]: { item: MenuItem; quantity: number } }>({});
  const [specialInstructions, setSpecialInstructions] = useState<string>('');
  const [showCart, setShowCart] = useState<boolean>(false);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [orderSubmitting, setOrderSubmitting] = useState<boolean>(false);
  const [showCameraScanner, setShowCameraScanner] = useState<boolean>(false);
  const [selectionMethod, setSelectionMethod] = useState<'select' | 'scan'>('select');
  const [simulatedScanProgress, setSimulatedScanProgress] = useState<number>(0);
  const [scanningLabel, setScanningLabel] = useState<string>('');

  // URL Query Parameter Detection
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tableParam = params.get('table');
    const roomParam = params.get('room');

    if (tableParam) {
      setSelectedTable(`Table ${tableParam}`);
    } else if (roomParam) {
      setSelectedTable(`Room ${roomParam}`);
    }
  }, []);

  // Filter menu items by active tab
  const filteredItems = menuItems.filter(item => item.category === activeTab && item.available);

  // Cart actions
  const addToCart = (item: MenuItem) => {
    setCart(prev => {
      const existing = prev[item.id];
      return {
        ...prev,
        [item.id]: {
          item,
          quantity: existing ? existing.quantity + 1 : 1
        }
      };
    });
  };

  const removeFromCart = (itemId: string) => {
    setCart(prev => {
      const newCart = { ...prev };
      delete newCart[itemId];
      return newCart;
    });
  };

  const updateQuantity = (itemId: string, delta: number) => {
    setCart(prev => {
      const existing = prev[itemId];
      if (!existing) return prev;
      const newQuantity = existing.quantity + delta;
      if (newQuantity <= 0) {
        const newCart = { ...prev };
        delete newCart[itemId];
        return newCart;
      }
      return {
        ...prev,
        [itemId]: {
          ...existing,
          quantity: newQuantity
        }
      };
    });
  };

  const cartEntries = Object.values(cart) as Array<{ item: MenuItem; quantity: number }>;

  const cartTotal = cartEntries.reduce((total, entry) => {
    return total + (entry.item.price * entry.quantity);
  }, 0);

  const cartItemsCount = cartEntries.reduce((count, entry) => count + entry.quantity, 0);

  const handleCheckout = async () => {
    if (!selectedTable) {
      alert('Please detect or select your Table or Room number first!');
      return;
    }
    if (Object.keys(cart).length === 0) return;

    setOrderSubmitting(true);
    try {
      const orderType = config.prefix === 'Room' ? 'room_service' : 'dining';
      const itemsList = cartEntries.map(entry => ({
        menuItemId: entry.item.id,
        name: entry.item.name,
        price: entry.item.price,
        quantity: entry.quantity
      }));

      await onPlaceOrder({
        tableNumber: selectedTable,
        type: activeTab === 'amenity' ? 'amenity' : orderType,
        items: itemsList,
        specialInstructions
      });

      // Clear cart
      setCart({});
      setSpecialInstructions('');
      setShowCart(false);
      setShowHistory(true); // Open history to track status!
    } catch (err) {
      console.error(err);
      alert('Failed to place order. Please try again.');
    } finally {
      setOrderSubmitting(false);
    }
  };

  // Status visual mapping helper
  const getStatusStep = (status: string) => {
    switch (status) {
      case 'received': return 0;
      case 'preparing': return 1;
      case 'ready': return 2;
      case 'served': return 3;
      default: return 0;
    }
  };

  const STATUS_STEPS = [
    { label: 'Received', color: 'text-blue-600 bg-blue-50/60 border-blue-100' },
    { label: 'Preparing', color: 'text-indigo-600 bg-indigo-50/60 border-indigo-100' },
    { label: 'Ready', color: 'text-blue-600 bg-blue-50/60 border-blue-100' },
    { label: 'Served', color: 'text-emerald-600 bg-emerald-50/60 border-emerald-100' }
  ];

  const playScanSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      // High-pitched crystal clear double chime
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1200, audioCtx.currentTime);
      osc.frequency.setValueAtTime(1600, audioCtx.currentTime + 0.08);
      
      gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.2);
      
      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.22);
    } catch (e) {
      console.log('Audio feedback blocked by browser policies until user interacts:', e);
    }
  };

  const handleSimulatedScan = (label: string) => {
    if (simulatedScanProgress > 0) return; // Prevent double-triggering
    setScanningLabel(label);
    setSimulatedScanProgress(10);
    const interval = setInterval(() => {
      setSimulatedScanProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          playScanSound();
          setSelectedTable(label);
          setSimulatedScanProgress(0);
          setScanningLabel('');
          return 0;
        }
        return prev + 15;
      });
    }, 100);
  };

  // Helper to filter active orders of current table
  const myOrders = activeOrders.filter(ord => ord.tableNumber === selectedTable);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-24">
      {/* Dynamic Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 py-4 shadow-sm">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-[10px] font-bold tracking-widest text-indigo-600 uppercase">SHREEJI HOTEL</span>
            <h1 className="text-xl font-sans font-extrabold text-slate-900">Room Service & Dining</h1>
          </div>

          <div className="flex items-center gap-2">
            {/* Table Selector Box */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 border border-slate-200 rounded-xl text-xs font-medium">
              <MapPin className="w-3.5 h-3.5 text-indigo-600" />
              {selectedTable ? (
                <span className="text-slate-800 font-mono font-bold">{selectedTable}</span>
              ) : (
                <span className="text-slate-500">Not Detected</span>
              )}
            </div>

            {/* View History Button */}
            <button
              onClick={() => setShowHistory(true)}
              id="btn-nav-history"
              className="p-2 text-slate-600 hover:text-indigo-600 hover:bg-slate-100 rounded-xl transition relative"
              title="Track Active Requests"
            >
              <History className="w-5 h-5" />
              {myOrders.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-indigo-600 text-[9px] font-bold text-white rounded-full flex items-center justify-center">
                  {myOrders.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        {/* Banner if Table is not yet Scanned */}
        {!selectedTable && (
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 p-6 bg-white border border-slate-200 rounded-[24px] shadow-sm text-center"
          >
            <div className="flex justify-center mb-4">
              <div className="p-3 bg-indigo-50 rounded-2xl">
                <Sparkles className="w-8 h-8 text-indigo-600 animate-pulse" />
              </div>
            </div>
            
            <h3 className="font-sans text-xl font-extrabold text-slate-900">Welcome to Shreeji Hotel</h3>
            <p className="text-slate-500 text-sm mt-1 max-w-md mx-auto">
              Please choose how you would like to connect to your service location to view menus and order.
            </p>

            {/* Selector Option Tabs */}
            <div className="flex p-1 bg-slate-100 rounded-xl max-w-sm mx-auto mt-6 mb-6">
              <button
                type="button"
                onClick={() => setSelectionMethod('select')}
                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold transition ${
                  selectionMethod === 'select'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                Select {config.prefix}
              </button>
              <button
                type="button"
                onClick={() => setSelectionMethod('scan')}
                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold transition ${
                  selectionMethod === 'scan'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Camera className="w-3.5 h-3.5 text-indigo-600" />
                Scan QR Code
              </button>
            </div>

            {/* TAB CONTENT A: SELECT TABLE/ROOM */}
            {selectionMethod === 'select' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                {/* Standard Dropdown */}
                <div className="flex flex-col items-center gap-2 w-full max-w-sm mx-auto">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block self-start">
                    Choose from Active List
                  </label>
                  <select
                    id="dropdown-table-selector"
                    value={selectedTable}
                    onChange={(e) => setSelectedTable(e.target.value)}
                    className="w-full h-12 px-4 bg-white border border-slate-200 hover:border-indigo-500 rounded-xl focus:outline-none focus:border-indigo-600 font-semibold text-slate-800 text-sm shadow-sm transition"
                  >
                    <option value="">-- Select {config.prefix} --</option>
                    {Array.from({ length: config.totalTables }).map((_, idx) => {
                      const tableLabel = `${config.prefix} ${idx + 1}`;
                      return (
                        <option key={idx} value={tableLabel}>
                          {tableLabel}
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* Quick Tap Buttons Grid */}
                <div className="w-full text-left">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2 text-center">
                    Quick-Tap Configured Grid ({config.totalTables} {config.prefix}s)
                  </span>
                  <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2 max-h-48 overflow-y-auto p-3 bg-slate-50 border border-slate-100 rounded-2xl scrollbar-thin">
                    {Array.from({ length: config.totalTables }).map((_, idx) => {
                      const label = `${config.prefix} ${idx + 1}`;
                      return (
                        <button
                          key={idx}
                          id={`quick-tap-${idx + 1}`}
                          onClick={() => setSelectedTable(label)}
                          className="py-2.5 px-1 bg-white border border-slate-200 hover:border-indigo-600 hover:text-indigo-600 rounded-xl text-xs font-mono font-bold text-slate-700 shadow-sm transition active:scale-95 hover:shadow-md"
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}

            {/* TAB CONTENT B: SCAN QR CODE SIMULATOR */}
            {selectionMethod === 'scan' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                {/* Simulated Viewfinder */}
                <div className="relative w-full max-w-[320px] h-[200px] mx-auto bg-slate-950 rounded-2xl overflow-hidden shadow-2xl flex flex-col items-center justify-center border border-slate-800">
                  {/* Neon pulsing camera corners */}
                  <div className="absolute top-4 left-4 w-5 h-5 border-t-2 border-l-2 border-emerald-500 rounded-tl-md" />
                  <div className="absolute top-4 right-4 w-5 h-5 border-t-2 border-r-2 border-emerald-500 rounded-tr-md" />
                  <div className="absolute bottom-4 left-4 w-5 h-5 border-b-2 border-l-2 border-emerald-500 rounded-bl-md" />
                  <div className="absolute bottom-4 right-4 w-5 h-5 border-b-2 border-r-2 border-emerald-500 rounded-br-md" />

                  {/* Red scanning laser sweep line */}
                  {simulatedScanProgress === 0 && (
                    <div 
                      className="absolute inset-x-0 h-0.5 bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.8)] top-0 animate-bounce" 
                      style={{ animationDuration: '2.5s' }} 
                    />
                  )}

                  {simulatedScanProgress > 0 ? (
                    <div className="text-center p-4">
                      <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                      <p className="text-xs font-mono font-bold text-emerald-400">CONNECTING {scanningLabel.toUpperCase()}...</p>
                      <div className="w-36 bg-slate-800 h-1.5 rounded-full mx-auto mt-3 overflow-hidden border border-slate-700">
                        <div 
                          className="h-full bg-emerald-500 transition-all duration-100 rounded-full" 
                          style={{ width: `${simulatedScanProgress}%` }} 
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="text-center p-4">
                      <Camera className="w-8 h-8 text-slate-500 mx-auto mb-2 animate-pulse" />
                      <p className="text-xs font-semibold text-slate-400">Camera Viewfinder Active</p>
                      <p className="text-[10px] text-slate-500 mt-1 max-w-[200px] mx-auto">
                        Aim at an official QR code placard or tap one below to simulate scan instantly
                      </p>
                    </div>
                  )}
                </div>

                {/* Configured Scannable QR Cards */}
                <div className="w-full text-left">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2 text-center">
                    Official QR Placards (Tap to Scan)
                  </span>
                  <div className="flex gap-3 overflow-x-auto pb-4 pt-1 px-1 snap-x scrollbar-thin">
                    {Array.from({ length: config.totalTables }).map((_, idx) => {
                      const label = `${config.prefix} ${idx + 1}`;
                      return (
                        <button
                          key={idx}
                          id={`sim-qr-placard-${idx + 1}`}
                          disabled={simulatedScanProgress > 0}
                          onClick={() => handleSimulatedScan(label)}
                          className={`flex-shrink-0 w-28 bg-white border border-slate-200 hover:border-indigo-600 hover:shadow-md rounded-xl p-3 text-center shadow-sm transition duration-200 snap-start flex flex-col items-center gap-1.5 ${
                            simulatedScanProgress > 0 ? 'opacity-60 cursor-not-allowed' : ''
                          }`}
                        >
                          <div className="w-12 h-12 bg-slate-50 rounded-lg border border-slate-100 flex items-center justify-center p-1.5 hover:bg-indigo-50/40 transition">
                            <svg className="w-full h-full text-slate-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <path d="M3 3h6v6H3V3zM15 3h6v6h-6V3zM3 15h6v6H3v-6zM14 14h2v2h-2v-2zM18 18h2v2h-2v-2zM16 16h2v2h-2v-2zM14 18h2v2h-2v-2z" />
                            </svg>
                          </div>
                          <div className="flex flex-col items-center">
                            <span className="text-[8px] font-bold text-slate-400 tracking-wide uppercase">Hotel Desk</span>
                            <span className="text-xs font-mono font-extrabold text-slate-800 truncate max-w-full">{label}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}

        {/* Selected Table/Room Banner */}
        {selectedTable && (
          <div className="mb-6 p-4 bg-slate-900 text-slate-100 rounded-2xl flex items-center justify-between shadow-lg">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center">
                <ConciergeBell className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <p className="text-xs text-slate-400">Serving Active Location</p>
                <h3 className="font-sans text-base font-bold text-white">{selectedTable}</h3>
              </div>
            </div>
            <button 
              onClick={() => setSelectedTable('')}
              id="btn-change-location"
              className="text-xs text-slate-400 hover:text-blue-400 underline transition"
            >
              Change Location
            </button>
          </div>
        )}

        {/* Mode & Category Filter Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3 mb-6 overflow-x-auto">
          <button
            onClick={() => setActiveTab('food')}
            id="tab-category-food"
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition whitespace-nowrap ${
              activeTab === 'food'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-200'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Soup className="w-4 h-4" />
            Fine Food Dining
          </button>

          <button
            onClick={() => setActiveTab('beverage')}
            id="tab-category-beverage"
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition whitespace-nowrap ${
              activeTab === 'beverage'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-200'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Coffee className="w-4 h-4" />
            Refreshments & Drinks
          </button>

          <button
            onClick={() => setActiveTab('amenity')}
            id="tab-category-amenity"
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition whitespace-nowrap ${
              activeTab === 'amenity'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-200'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <ConciergeBell className="w-4 h-4" />
            Guest Amenities (Free)
          </button>
        </div>

        {/* Menu Items Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <AnimatePresence mode="popLayout">
            {filteredItems.map(item => {
              const inCart = cart[item.id];
              return (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  className="bg-white border border-stone-200/80 rounded-2xl p-4 flex gap-4 hover:shadow-sm transition-all relative overflow-hidden"
                >
                  {/* Category Accent Stripe */}
                  <div className={`absolute top-0 left-0 h-full w-1 ${
                    item.category === 'food' ? 'bg-indigo-600' :
                    item.category === 'beverage' ? 'bg-blue-500' : 'bg-slate-400'
                  }`} />

                  {/* Food/Amenity Image */}
                  {item.imageUrl && (
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden shrink-0 bg-slate-100 border border-slate-200/60 shadow-sm self-center">
                      <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                  )}

                  {/* Details */}
                  <div className="flex-1 flex flex-col justify-between pl-1">
                    <div>
                      <div className="flex justify-between items-start">
                        <h4 className="font-semibold text-slate-900 group-hover:text-indigo-600 transition">
                          {item.name}
                        </h4>
                        <span className="font-mono font-semibold text-sm text-slate-800 pl-2">
                          {item.price > 0 ? `₹${item.price.toFixed(2)}` : 'FREE'}
                        </span>
                      </div>
                      <p className="text-slate-500 text-xs mt-1.5 leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    <div className="flex justify-end items-center mt-4">
                      {inCart ? (
                        <div className="flex items-center gap-2 bg-slate-100 border border-slate-200 rounded-lg p-1">
                          <button
                            onClick={() => updateQuantity(item.id, -1)}
                            id={`btn-dec-qty-${item.id}`}
                            className="w-7 h-7 rounded bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-200 transition font-mono font-bold"
                          >
                            -
                          </button>
                          <span className="w-6 text-center font-mono text-sm font-semibold text-slate-900">
                            {inCart.quantity}
                          </span>
                          <button
                            onClick={() => updateQuantity(item.id, 1)}
                            id={`btn-inc-qty-${item.id}`}
                            className="w-7 h-7 rounded bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-200 transition font-mono font-bold"
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => addToCart(item)}
                          id={`btn-add-cart-${item.id}`}
                          className="px-3.5 py-1.5 bg-slate-900 hover:bg-blue-600 hover:text-white text-white font-semibold text-xs rounded-xl transition flex items-center gap-1 shadow-sm"
                        >
                          Add to Request
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {/* Empty State */}
        {filteredItems.length === 0 && (
          <div className="text-center py-16 bg-white border border-stone-200 rounded-3xl">
            <HelpCircle className="w-10 h-10 text-stone-400 mx-auto mb-2" />
            <p className="text-stone-500 text-sm">No items currently available in this category.</p>
          </div>
        )}
      </main>

      {/* Floating Cart Panel Trigger */}
      {cartItemsCount > 0 && !showCart && (
        <motion.div
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 w-full max-w-md px-4"
        >
          <button
            onClick={() => setShowCart(true)}
            id="btn-cart-floating"
            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold h-14 rounded-2xl shadow-xl flex items-center justify-between px-6 transition active:scale-95"
          >
            <div className="flex items-center gap-3">
              <div className="relative p-2 bg-white/20 rounded-lg">
                <ShoppingBag className="w-5 h-5" />
                <span className="absolute -top-1.5 -right-1.5 bg-slate-900 text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center border border-blue-600">
                  {cartItemsCount}
                </span>
              </div>
              <span className="text-sm uppercase tracking-wider font-semibold">View Active Cart</span>
            </div>
            <div className="flex items-center gap-2 font-mono text-base font-bold">
              <span>₹{cartTotal.toFixed(2)}</span>
              <ChevronRight className="w-5 h-5" />
            </div>
          </button>
        </motion.div>
      )}

      {/* Active Cart Drawer Modal */}
      <AnimatePresence>
        {showCart && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm p-4">
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="w-full max-w-lg bg-white rounded-t-3xl rounded-b-xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
            >
              {/* Header */}
              <div className="p-5 border-b border-stone-100 flex items-center justify-between">
                <div>
                  <h3 className="font-serif text-lg font-bold text-stone-900">Your Current Cart</h3>
                  <p className="text-xs text-stone-500 mt-0.5">Please review your selected services</p>
                </div>
                <button
                  onClick={() => setShowCart(false)}
                  id="btn-close-cart"
                  className="p-1.5 rounded-lg bg-stone-100 text-stone-500 hover:bg-stone-200 transition"
                >
                  Close
                </button>
              </div>

              {/* Cart List */}
              <div className="p-5 overflow-y-auto flex-1 space-y-3">
                {cartEntries.map(entry => (
                  <div key={entry.item.id} className="flex items-center justify-between py-2 border-b border-stone-50">
                    <div className="flex-1 pr-4">
                      <h4 className="text-sm font-semibold text-stone-800">{entry.item.name}</h4>
                      <span className="text-xs font-mono text-stone-500">
                        {entry.item.price > 0 ? `₹${entry.item.price.toFixed(2)}` : 'Complementary'}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1.5 bg-stone-100 rounded-lg p-1">
                        <button
                          onClick={() => updateQuantity(entry.item.id, -1)}
                          id={`btn-cart-dec-${entry.item.id}`}
                          className="w-6 h-6 rounded bg-white flex items-center justify-center text-xs font-mono font-bold"
                        >
                          -
                        </button>
                        <span className="w-5 text-center font-mono text-xs font-semibold">{entry.quantity}</span>
                        <button
                          onClick={() => updateQuantity(entry.item.id, 1)}
                          id={`btn-cart-inc-${entry.item.id}`}
                          className="w-6 h-6 rounded bg-white flex items-center justify-center text-xs font-mono font-bold"
                        >
                          +
                        </button>
                      </div>

                      <button
                        onClick={() => removeFromCart(entry.item.id)}
                        id={`btn-cart-del-${entry.item.id}`}
                        className="p-1.5 text-stone-400 hover:text-red-600 rounded transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}

                {/* Special Instructions */}
                <div className="pt-4">
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Special Instructions / Notes
                  </label>
                  <textarea
                    rows={2}
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                    placeholder="E.g., No onions, extra ice, towel delivery after 4 PM, etc..."
                    className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-600 resize-none font-sans"
                  />
                </div>
              </div>

              {/* Footer */}
              <div className="p-5 bg-stone-50 border-t border-stone-100">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-sm font-medium text-stone-600">Grand Total</span>
                  <span className="text-xl font-mono font-bold text-stone-900">₹{cartTotal.toFixed(2)}</span>
                </div>

                {/* Table selector check */}
                {!selectedTable ? (
                  <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl text-xs text-blue-900 mb-4 flex items-center gap-2">
                    <HelpCircle className="w-4 h-4 flex-shrink-0 animate-bounce" />
                    <span>Please scan a QR or tap one of the Location Pins in the banner to enable placing the order.</span>
                  </div>
                ) : null}

                <button
                  onClick={handleCheckout}
                  disabled={!selectedTable || orderSubmitting || Object.keys(cart).length === 0}
                  id="btn-place-order-submit"
                  className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-lg shadow-blue-100 transition disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2"
                >
                  {orderSubmitting ? (
                    <>
                      <RotateCw className="w-4 h-4 animate-spin" />
                      Placing Order...
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      Confirm Order & Dispatch
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* History Drawer Modal */}
      <AnimatePresence>
        {showHistory && (
          <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/60 backdrop-blur-sm p-4">
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="w-full max-w-md h-full bg-white shadow-2xl rounded-l-3xl overflow-hidden flex flex-col"
            >
              <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="font-sans text-lg font-bold text-slate-900 flex items-center gap-1.5">
                    <History className="w-5 h-5 text-indigo-600" />
                    Live Request Status
                  </h3>
                  <p className="text-xs text-slate-500">Real-time room service tracker</p>
                </div>
                <button
                  onClick={() => setShowHistory(false)}
                  id="btn-close-history"
                  className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 transition"
                >
                  Close
                </button>
              </div>

              {/* History List */}
              <div className="p-5 overflow-y-auto flex-1 space-y-6">
                {myOrders.length === 0 ? (
                  <div className="text-center py-16">
                    <History className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                    <h4 className="font-semibold text-slate-700">No Orders Tracked</h4>
                    <p className="text-slate-500 text-xs mt-1 px-8">
                      Orders you place for {selectedTable || 'your location'} will appear here automatically with real-time status updates.
                    </p>
                  </div>
                ) : (
                  myOrders.map(order => {
                    const activeStep = getStatusStep(order.status);
                    return (
                      <div key={order.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 shadow-sm">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <span className="text-xs font-mono font-bold text-indigo-600">{order.id}</span>
                            <p className="text-[10px] text-slate-500 mt-0.5">
                              {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </div>
                          <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full border ${
                            order.status === 'received' ? 'text-blue-600 bg-blue-50 border-blue-200' :
                            order.status === 'preparing' ? 'text-indigo-600 bg-indigo-50 border-indigo-200' :
                            order.status === 'ready' ? 'text-blue-600 bg-blue-50 border-blue-200' :
                            order.status === 'served' ? 'text-emerald-600 bg-emerald-50 border-emerald-200' :
                            'text-red-600 bg-red-50 border-red-200'
                          }`}>
                            {order.status}
                          </span>
                        </div>

                        {/* Order Items */}
                        <div className="space-y-1.5 border-t border-slate-200/40 pt-2 pb-3">
                          {order.items.map(it => (
                            <div key={it.id} className="flex justify-between text-xs text-slate-700">
                              <span>{it.name} <span className="font-semibold">x{it.quantity}</span></span>
                              {it.price > 0 && <span className="font-mono">₹{(it.price * it.quantity).toFixed(2)}</span>}
                            </div>
                          ))}
                          {order.totalAmount > 0 && (
                            <div className="flex justify-between text-xs font-bold text-slate-900 border-t border-slate-200/20 pt-1.5 mt-1">
                              <span>Total Amount</span>
                              <span className="font-mono">₹{order.totalAmount.toFixed(2)}</span>
                            </div>
                          )}
                        </div>

                        {/* Horizontal Timeline Visualizer */}
                        {order.status !== 'cancelled' ? (
                          <div className="mt-2">
                            <div className="flex items-center justify-between mb-1.5">
                              <span className="text-[10px] font-semibold text-slate-500">Live Delivery Timeline</span>
                              <span className="text-[10px] font-mono font-bold text-slate-700">
                                Step {activeStep + 1} of 4
                              </span>
                            </div>
                            <div className="grid grid-cols-4 gap-1">
                              {STATUS_STEPS.map((step, idx) => {
                                const isCompleted = idx <= activeStep;
                                const isCurrent = idx === activeStep;
                                return (
                                  <div key={step.label} className="flex flex-col gap-1">
                                    <div className={`h-2 rounded-full transition-all duration-500 ${
                                      isCurrent ? 'bg-blue-600 shadow-md shadow-blue-500/20 animate-pulse' :
                                      isCompleted ? 'bg-slate-900' : 'bg-slate-200'
                                    }`} />
                                    <span className={`text-[8px] font-medium text-center truncate ${
                                      isCurrent ? 'text-blue-600 font-bold' :
                                      isCompleted ? 'text-slate-800' : 'text-slate-400'
                                    }`}>
                                      {step.label}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ) : (
                          <div className="p-2 bg-red-50 text-red-700 text-[10px] rounded-lg font-medium text-center border border-red-100">
                            This request has been cancelled by the hotel desk.
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
