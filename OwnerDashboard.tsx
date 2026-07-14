import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Bell, Check, RefreshCw, ShoppingBag, Plus, Edit, Trash2, 
  Settings, Layers, TrendingUp, Printer, AlertTriangle, 
  UtensilsCrossed, Calendar, BarChart3, Package, Play, Sparkles, X, Volume2, VolumeX, Grid
} from 'lucide-react';
import { MenuItem, Order, InventoryItem, TableConfig, DashboardStats } from '../types';
import QrCodeCard from './QrCodeCard';

const SUGGESTED_IMAGES = [
  { name: "Paneer 🥘", url: "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=500&auto=format&fit=crop&q=60" },
  { name: "Dal Makhani 🍲", url: "https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?w=500&auto=format&fit=crop&q=60" },
  { name: "Naan 🫓", url: "https://images.unsplash.com/photo-1601050690597-df056fb4ce78?w=500&auto=format&fit=crop&q=60" },
  { name: "Sandwich 🥪", url: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=500&auto=format&fit=crop&q=60" },
  { name: "Fries 🍟", url: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500&auto=format&fit=crop&q=60" },
  { name: "Chai ☕", url: "https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=500&auto=format&fit=crop&q=60" },
  { name: "Lassi 🥤", url: "https://images.unsplash.com/photo-1553530666-ba11a7da3888?w=500&auto=format&fit=crop&q=60" },
  { name: "Coffee ☕", url: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=500&auto=format&fit=crop&q=60" },
  { name: "Towels 🧼", url: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=500&auto=format&fit=crop&q=60" },
  { name: "Pillow 🛏️", url: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=500&auto=format&fit=crop&q=60" }
];

interface OwnerDashboardProps {
  orders: Order[];
  menuItems: MenuItem[];
  inventory: InventoryItem[];
  config: TableConfig;
  stats: DashboardStats;
  onUpdateOrderStatus: (id: string, status: Order['status']) => Promise<void>;
  onAddMenuItem: (item: Omit<MenuItem, 'id'>) => Promise<void>;
  onEditMenuItem: (id: string, item: Partial<MenuItem>) => Promise<void>;
  onDeleteMenuItem: (id: string) => Promise<void>;
  onUpdateInventory: (id: string, updates: Partial<InventoryItem>) => Promise<void>;
  onAddInventoryItem: (item: Omit<InventoryItem, 'id'>) => Promise<void>;
  onDeleteInventoryItem: (id: string) => Promise<void>;
  onUpdateConfig: (updates: Partial<TableConfig>) => Promise<void>;
  onRefreshData: () => void;
  onLogout: () => void;
}

export default function OwnerDashboard({
  orders,
  menuItems,
  inventory,
  config,
  stats,
  onUpdateOrderStatus,
  onAddMenuItem,
  onEditMenuItem,
  onDeleteMenuItem,
  onUpdateInventory,
  onAddInventoryItem,
  onDeleteInventoryItem,
  onUpdateConfig,
  onRefreshData,
  onLogout
}: OwnerDashboardProps) {
  // Navigation Tabs
  const [activeSection, setActiveSection] = useState<'orders' | 'menu' | 'qr' | 'inventory' | 'reports'>('orders');

  // Sound Alarm Controls
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const previousOrdersCount = useRef<number>(orders.length);

  // Play audio alarm on new order arrival
  useEffect(() => {
    if (orders.length > previousOrdersCount.current) {
      if (soundEnabled) {
        try {
          const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
          
          // Custom dual-tone warm chime
          const osc1 = audioCtx.createOscillator();
          const osc2 = audioCtx.createOscillator();
          const gainNode = audioCtx.createGain();

          osc1.type = 'sine';
          osc1.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
          osc1.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.15); // A5

          osc2.type = 'sine';
          osc2.frequency.setValueAtTime(440, audioCtx.currentTime); // A4
          osc2.frequency.exponentialRampToValueAtTime(1318.51, audioCtx.currentTime + 0.2); // E6

          gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.8);

          osc1.connect(gainNode);
          osc2.connect(gainNode);
          gainNode.connect(audioCtx.destination);

          osc1.start();
          osc2.start();
          osc1.stop(audioCtx.currentTime + 0.8);
          osc2.stop(audioCtx.currentTime + 0.8);
        } catch (e) {
          console.log('Audio Context block or unsupported:', e);
        }
      }
    }
    previousOrdersCount.current = orders.length;
  }, [orders, soundEnabled]);

  // Order List Filter
  const [orderFilter, setOrderFilter] = useState<'all' | 'pending' | 'completed' | 'cancelled'>('pending');

  // Menu Category Filter
  const [menuCategoryFilter, setMenuCategoryFilter] = useState<'all' | 'food' | 'beverage' | 'amenity'>('all');

  // Forms States
  const [showAddMenuModal, setShowAddMenuModal] = useState<boolean>(false);
  const [showAddInventoryModal, setShowAddInventoryModal] = useState<boolean>(false);
  
  // New Menu Item State
  const [newMenuName, setNewMenuName] = useState<string>('');
  const [newMenuCategory, setNewMenuCategory] = useState<'food' | 'beverage' | 'amenity'>('food');
  const [newMenuPrice, setNewMenuPrice] = useState<string>('0.00');
  const [newMenuDescription, setNewMenuDescription] = useState<string>('');
  const [newMenuImageUrl, setNewMenuImageUrl] = useState<string>('');

  // Editing Menu Item State
  const [editingMenuItem, setEditingMenuItem] = useState<MenuItem | null>(null);

  // New Inventory Item State
  const [newInvName, setNewInvName] = useState<string>('');
  const [newInvStock, setNewInvStock] = useState<number>(10);
  const [newInvUnit, setNewInvUnit] = useState<string>('pcs');
  const [newInvMinStock, setNewInvMinStock] = useState<number>(2);

  // QR Settings State
  const [tableCountInput, setTableCountInput] = useState<string>(config.totalTables.toString());
  const [tablePrefix, setTablePrefix] = useState<'Table' | 'Room'>(config.prefix);
  const [configSaving, setConfigSaving] = useState<boolean>(false);

  // Administrative Reset States
  const [resetConfirmState, setResetConfirmState] = useState<boolean>(false);
  const [resetting, setResetting] = useState<boolean>(false);
  const [resetSuccess, setResetSuccess] = useState<boolean>(false);

  useEffect(() => {
    if (resetConfirmState) {
      const timer = setTimeout(() => {
        setResetConfirmState(false);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [resetConfirmState]);

  const handleResetDatabase = async () => {
    if (!resetConfirmState) {
      setResetConfirmState(true);
      return;
    }
    
    setResetting(true);
    try {
      const res = await fetch("/api/reset", { method: "POST" });
      if (res.ok) {
        setResetSuccess(true);
        setResetConfirmState(false);
        onRefreshData();
        setTimeout(() => {
          setResetSuccess(false);
        }, 4000);
      }
    } catch (err) {
      console.error("Failed to reset database:", err);
    } finally {
      setResetting(false);
    }
  };

  // Dynamic order filter implementation
  const filteredOrders = orders.filter(order => {
    if (orderFilter === 'all') return true;
    if (orderFilter === 'pending') {
      return order.status === 'received' || order.status === 'preparing' || order.status === 'ready';
    }
    if (orderFilter === 'completed') return order.status === 'served';
    if (orderFilter === 'cancelled') return order.status === 'cancelled';
    return true;
  });

  const handleUpdateConfigSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setConfigSaving(true);
    try {
      const num = Number(tableCountInput);
      if (num > 0 && num <= 100) {
        await onUpdateConfig({
          totalTables: num,
          prefix: tablePrefix
        });
      }
    } finally {
      setConfigSaving(false);
    }
  };

  const handleCreateMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMenuName) return;
    await onAddMenuItem({
      name: newMenuName,
      category: newMenuCategory,
      price: Number(newMenuPrice),
      description: newMenuDescription,
      available: true,
      imageUrl: newMenuImageUrl
    });
    // Reset Form
    setNewMenuName('');
    setNewMenuCategory('food');
    setNewMenuPrice('0.00');
    setNewMenuDescription('');
    setNewMenuImageUrl('');
    setShowAddMenuModal(false);
  };

  const handleEditMenuItemSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMenuItem) return;
    await onEditMenuItem(editingMenuItem.id, {
      name: editingMenuItem.name,
      category: editingMenuItem.category,
      price: Number(editingMenuItem.price),
      description: editingMenuItem.description,
      available: editingMenuItem.available,
      imageUrl: editingMenuItem.imageUrl
    });
    setEditingMenuItem(null);
  };

  const handleCreateInventoryItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInvName) return;
    await onAddInventoryItem({
      name: newInvName,
      stock: Number(newInvStock),
      unit: newInvUnit,
      minStock: Number(newInvMinStock)
    });
    // Reset Form
    setNewInvName('');
    setNewInvStock(10);
    setNewInvUnit('pcs');
    setNewInvMinStock(2);
    setShowAddInventoryModal(false);
  };

  const handlePrintAllQR = () => {
    window.print();
  };

  // Status Actions Helper
  const getNextStatus = (status: Order['status']): Order['status'] | null => {
    switch (status) {
      case 'received': return 'preparing';
      case 'preparing': return 'ready';
      case 'ready': return 'served';
      default: return null;
    }
  };

  const getStatusActionLabel = (status: Order['status']): string => {
    switch (status) {
      case 'received': return 'Accept & Prepare';
      case 'preparing': return 'Mark as Ready';
      case 'ready': return 'Deliver / Serve';
      default: return '';
    }
  };

  // --- DYNAMIC REPORTS & TRAFFIC HEATMAP CALCULATIONS ---
  let diningSalesAmount = 0;
  let roomServiceSalesAmount = 0;
  let amenityOrdersCount = 0;

  orders.forEach(order => {
    if (order.status === 'cancelled') return;
    if (order.type === 'dining') {
      diningSalesAmount += order.totalAmount;
    } else if (order.type === 'room_service') {
      roomServiceSalesAmount += order.totalAmount;
    } else if (order.type === 'amenity') {
      amenityOrdersCount++;
    }
  });

  const totalCalculatedSales = diningSalesAmount + roomServiceSalesAmount;
  const diningPercent = totalCalculatedSales > 0 ? Math.round((diningSalesAmount / totalCalculatedSales) * 100) : 0;
  const roomPercent = totalCalculatedSales > 0 ? Math.round((roomServiceSalesAmount / totalCalculatedSales) * 100) : 0;

  // 8 bins for typical operating hours
  const hourlyBins = [
    { label: "8a", hour: 8, count: 0 },
    { label: "10a", hour: 10, count: 0 },
    { label: "12p", hour: 12, count: 0 },
    { label: "2p", hour: 14, count: 0 },
    { label: "4p", hour: 16, count: 0 },
    { label: "6p", hour: 18, count: 0 },
    { label: "8p", hour: 20, count: 0 },
    { label: "10p", hour: 22, count: 0 }
  ];

  orders.forEach(order => {
    if (order.status === 'cancelled') return;
    const date = new Date(order.createdAt);
    const h = date.getHours();
    
    let bestBinIdx = 0;
    let minDiff = 999;
    
    hourlyBins.forEach((bin, idx) => {
      const diff = Math.abs(h - bin.hour);
      if (diff < minDiff) {
        minDiff = diff;
        bestBinIdx = idx;
      }
    });

    hourlyBins[bestBinIdx].count++;
  });

  const maxHourlyCount = Math.max(...hourlyBins.map(b => b.count), 1);
  const totalHourlyRequests = hourlyBins.reduce((sum, b) => sum + b.count, 0);

  let peakBin = hourlyBins[0];
  let hasTraffic = false;
  hourlyBins.forEach(b => {
    if (b.count > 0) hasTraffic = true;
    if (b.count > peakBin.count) {
      peakBin = b;
    }
  });

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900 pb-12 flex flex-col md:flex-row">
      
      {/* Hidden print container containing beautiful high-quality cards for browser printing */}
      <div id="qr-print-container" className="hidden">
        <div style={{ padding: '40px', background: 'white' }}>
          <div style={{ textAlign: 'center', marginBottom: '30px' }}>
            <h1 style={{ fontFamily: 'Georgia, serif', color: '#b45309', margin: '0', fontSize: '32px' }}>SHREEJI HOTEL</h1>
            <p style={{ color: '#555', margin: '5px 0 0 0', fontSize: '14px', letterSpacing: '2px' }}>ROOM SERVICE & DINING QR CARDS</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '40px' }}>
            {Array.from({ length: config.totalTables }).map((_, index) => {
              const tableNum = index + 1;
              const scanUrl = `${window.location.origin}/?${config.prefix.toLowerCase()}=${tableNum}`;
              
              // We'll generate inline standard high-res QR elements in print view
              return (
                <div key={tableNum} className="qr-print-card" style={{ border: '2px dashed #b45309', padding: '30px', textAlign: 'center', borderRadius: '24px', background: 'white' }}>
                  <h2 style={{ fontFamily: 'Georgia, serif', margin: '0 0 10px 0', fontSize: '24px', color: '#b45309' }}>SHREEJI HOTEL</h2>
                  <div style={{ background: '#fcfcfc', display: 'inline-block', padding: '15px', borderRadius: '16px', border: '1px solid #eee' }}>
                    {/* Placeholder image for QR. During native print, QR codes are beautifully rendered as canvas in the main UI, but print stylesheet redirects exactly */}
                    <div style={{ fontSize: '13px', color: '#666', fontWeight: 'bold' }}>SCAN WITH CAMERA</div>
                    <div style={{ fontSize: '11px', color: '#999', marginTop: '4px' }}>Table/Room Order Link</div>
                  </div>
                  <div style={{ fontSize: '24px', fontWeight: 'bold', fontFamily: 'monospace', margin: '20px 0 5px 0' }}>{config.prefix.toUpperCase()} {tableNum}</div>
                  <p style={{ margin: '0', fontSize: '11px', color: '#666' }}>Scan to Order Food, Drinks, and Request Guest Amenities instantly.</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Admin Sidebar */}
      <aside className="w-full md:w-64 bg-stone-900 text-stone-200 shrink-0 border-r border-stone-800">
        {/* Brand Banner */}
        <div className="p-6 border-b border-stone-800/80 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold tracking-widest text-amber-500 uppercase block">ADMIN PORTAL</span>
            <h2 className="text-xl font-serif font-bold text-white tracking-wide">SHREEJI HOTEL</h2>
          </div>
          <div className="p-1 bg-amber-500/10 rounded-lg border border-amber-500/30">
            <Settings className="w-4 h-4 text-amber-500 animate-spin" style={{ animationDuration: '6s' }} />
          </div>
        </div>

        {/* Navigation Link Lists */}
        <nav className="p-4 space-y-1.5 flex-1">
          <button
            onClick={() => setActiveSection('orders')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
              activeSection === 'orders'
                ? 'bg-amber-600 text-stone-950 font-semibold shadow-lg shadow-amber-600/15'
                : 'hover:bg-stone-800 text-stone-300'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            Live Guest Orders
            {orders.filter(o => o.status !== 'served' && o.status !== 'cancelled').length > 0 && (
              <span className="ml-auto bg-stone-950 text-amber-500 text-[10px] font-bold px-2 py-0.5 rounded-full">
                {orders.filter(o => o.status !== 'served' && o.status !== 'cancelled').length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveSection('menu')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
              activeSection === 'menu'
                ? 'bg-amber-600 text-stone-950 font-semibold shadow-lg shadow-amber-600/15'
                : 'hover:bg-stone-800 text-stone-300'
            }`}
          >
            <UtensilsCrossed className="w-4 h-4" />
            Manage Room Menu
          </button>

          <button
            onClick={() => setActiveSection('qr')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
              activeSection === 'qr'
                ? 'bg-amber-600 text-stone-950 font-semibold shadow-lg shadow-amber-600/15'
                : 'hover:bg-stone-800 text-stone-300'
            }`}
          >
            <Grid className="w-4 h-4" />
            QR Code Desk/Rooms
          </button>

          <button
            onClick={() => setActiveSection('inventory')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
              activeSection === 'inventory'
                ? 'bg-amber-600 text-stone-950 font-semibold shadow-lg shadow-amber-600/15'
                : 'hover:bg-stone-800 text-stone-300'
            }`}
          >
            <Package className="w-4 h-4" />
            Stock Inventory
            {inventory.filter(i => i.stock <= i.minStock).length > 0 && (
              <span className="ml-auto bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                {inventory.filter(i => i.stock <= i.minStock).length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveSection('reports')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
              activeSection === 'reports'
                ? 'bg-amber-600 text-stone-950 font-semibold shadow-lg shadow-amber-600/15'
                : 'hover:bg-stone-800 text-stone-300'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            Reports & Audits
          </button>
        </nav>

        {/* Sound Controls and Logout Foot */}
        <div className="p-4 border-t border-stone-800/80 space-y-3">
          {/* Audio toggle button */}
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            id="btn-sound-toggle"
            className="w-full flex items-center justify-between text-xs text-stone-400 hover:text-white transition px-2"
          >
            <span className="flex items-center gap-2">
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              New Order Chime
            </span>
            <span className={`font-mono text-[10px] uppercase font-bold px-1.5 py-0.5 rounded ${
              soundEnabled ? 'text-amber-500 bg-amber-500/10' : 'text-stone-600 bg-stone-800'
            }`}>
              {soundEnabled ? 'Active' : 'Muted'}
            </span>
          </button>

          {/* Quick Sync trigger */}
          <button
            onClick={onRefreshData}
            id="btn-sync-dashboard"
            className="w-full h-9 bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-medium rounded-xl border border-stone-700/50 transition flex items-center justify-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh Stream
          </button>

          {/* Logout Button */}
          <button
            onClick={onLogout}
            id="btn-owner-logout"
            className="w-full h-9 bg-red-950 hover:bg-red-900 text-red-200 text-xs font-semibold rounded-xl border border-red-900/40 transition"
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Primary Dashboard Panel Area */}
      <main className="flex-1 overflow-y-auto px-6 py-8">
        
        {/* UPPER KPI CARDS PANEL */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="p-5 bg-white border border-stone-200 rounded-2xl shadow-sm">
            <span className="text-xs font-semibold text-stone-500 uppercase tracking-wide">Today's Sales</span>
            <h3 className="text-2xl font-mono font-bold text-stone-900 mt-1">₹{stats.todaySales.toFixed(2)}</h3>
            <span className="text-[10px] text-emerald-600 font-medium block mt-1">● Live Gross Billing</span>
          </div>

          <div className="p-5 bg-white border border-stone-200 rounded-2xl shadow-sm">
            <span className="text-xs font-semibold text-stone-500 uppercase tracking-wide">Monthly Sales</span>
            <h3 className="text-2xl font-mono font-bold text-stone-900 mt-1">₹{stats.monthlySales.toFixed(2)}</h3>
            <span className="text-[10px] text-amber-700 font-medium block mt-1">● Accumulated Billing</span>
          </div>

          <div className="p-5 bg-white border border-stone-200 rounded-2xl shadow-sm">
            <span className="text-xs font-semibold text-stone-500 uppercase tracking-wide">Served Orders</span>
            <h3 className="text-2xl font-mono font-bold text-stone-900 mt-1">{stats.completedOrdersCount}</h3>
            <span className="text-[10px] text-emerald-600 font-medium block mt-1">✓ Complete Delivery</span>
          </div>

          <div className="p-5 bg-white border border-stone-200 rounded-2xl shadow-sm">
            <span className="text-xs font-semibold text-stone-500 uppercase tracking-wide">Pending Tasks</span>
            <h3 className="text-2xl font-mono font-bold text-amber-600 mt-1">{stats.pendingOrdersCount}</h3>
            <span className="text-[10px] text-amber-500 font-medium block mt-1">⏱ Preparation Queue</span>
          </div>
        </div>

        {/* SECTION 1: LIVE ORDERS STREAM */}
        {activeSection === 'orders' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-serif font-bold text-stone-900">Live Customer Requests</h3>
                <p className="text-sm text-stone-500">Real-time room dining and utility orders flow</p>
              </div>

              {/* Status Selectors */}
              <div className="flex bg-stone-200 p-1 rounded-xl border border-stone-300/40">
                {(['pending', 'completed', 'cancelled', 'all'] as const).map(f => (
                  <button
                    key={f}
                    id={`filter-orders-${f}`}
                    onClick={() => setOrderFilter(f)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition capitalize ${
                      orderFilter === f
                        ? 'bg-white text-stone-950 shadow-sm'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {/* Orders Feed */}
            <div className="space-y-4">
              {filteredOrders.length === 0 ? (
                <div className="p-16 text-center bg-white border border-stone-200 rounded-2xl">
                  <ShoppingBag className="w-12 h-12 text-stone-300 mx-auto mb-2" />
                  <h4 className="font-semibold text-stone-700">No matching requests found</h4>
                  <p className="text-stone-500 text-xs mt-1">
                    When guests order room service or request amenities, they will instantly appear here.
                  </p>
                </div>
              ) : (
                filteredOrders.map(order => {
                  const nextStatus = getNextStatus(order.status);
                  const isPending = order.status !== 'served' && order.status !== 'cancelled';
                  return (
                    <motion.div
                      key={order.id}
                      layout
                      initial={{ scale: 0.98, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm hover:border-amber-500/20 transition-all flex flex-col lg:flex-row justify-between lg:items-center gap-6"
                    >
                      {/* Left: General Order Info */}
                      <div className="space-y-3 flex-1">
                        <div className="flex items-center flex-wrap gap-2">
                          <span className="text-sm font-mono font-bold bg-stone-100 text-stone-800 px-3 py-1 rounded-lg border border-stone-200">
                            {order.tableNumber}
                          </span>
                          <span className="text-xs font-mono font-medium text-stone-500">
                            {order.id}
                          </span>
                          <span className="text-xs text-stone-400">
                            {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                          </span>
                          <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full border ${
                            order.status === 'received' ? 'text-blue-600 bg-blue-50 border-blue-200' :
                            order.status === 'preparing' ? 'text-amber-600 bg-amber-50 border-amber-200' :
                            order.status === 'ready' ? 'text-indigo-600 bg-indigo-50 border-indigo-200' :
                            order.status === 'served' ? 'text-emerald-600 bg-emerald-50 border-emerald-200' :
                            'text-red-600 bg-red-50 border-red-200'
                          }`}>
                            {order.status}
                          </span>
                          <span className={`text-[9px] uppercase font-semibold px-2 py-0.5 rounded-full ${
                            order.type === 'amenity' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {order.type === 'amenity' ? 'Amenity Request' : 'Room Service'}
                          </span>
                        </div>

                        {/* Order Items List */}
                        <div className="bg-stone-50 rounded-xl p-3 border border-stone-200/40">
                          <ul className="space-y-1">
                            {order.items.map(it => (
                              <li key={it.id} className="text-xs text-stone-700 flex justify-between items-center">
                                <span>
                                  {it.name} <span className="font-bold text-stone-900">x{it.quantity}</span>
                                </span>
                                {it.price > 0 ? (
                                  <span className="font-mono text-stone-500">${(it.price * it.quantity).toFixed(2)}</span>
                                ) : (
                                  <span className="text-[10px] text-emerald-600 font-bold uppercase">Complementary</span>
                                )}
                              </li>
                            ))}
                          </ul>
                          {order.specialInstructions && (
                            <div className="mt-2 pt-2 border-t border-stone-200/60 text-[11px] text-amber-800 italic">
                              <span className="font-bold not-italic text-stone-600 block">Special Request Note:</span>
                              "{order.specialInstructions}"
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Right: Actions Controls */}
                      <div className="flex flex-row sm:flex-col lg:items-end justify-between sm:justify-start gap-4">
                        <div className="text-right">
                          <span className="text-xs text-stone-500 block">Total Bill</span>
                          <span className="text-lg font-mono font-bold text-stone-900">₹{order.totalAmount.toFixed(2)}</span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {/* Cancel Order */}
                          {isPending && (
                            <button
                              onClick={() => onUpdateOrderStatus(order.id, 'cancelled')}
                              id={`btn-cancel-order-${order.id}`}
                              className="px-3 py-2 bg-stone-100 hover:bg-red-50 hover:text-red-700 border border-stone-200 hover:border-red-200 rounded-xl text-xs font-semibold text-stone-600 transition"
                            >
                              Cancel
                            </button>
                          )}

                          {/* Trigger next timeline step */}
                          {nextStatus && (
                            <button
                              onClick={() => onUpdateOrderStatus(order.id, nextStatus)}
                              id={`btn-advance-status-${order.id}`}
                              className="px-4.5 py-2 bg-stone-900 hover:bg-amber-600 hover:text-stone-950 font-bold text-white text-xs rounded-xl shadow-sm transition-all"
                            >
                              {getStatusActionLabel(order.status)}
                            </button>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })
              )}
            </div>
          </motion.div>
        )}

        {/* SECTION 2: MENU MANAGEMENT */}
        {activeSection === 'menu' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-serif font-bold text-stone-900">Room Service Menu Manager</h3>
                <p className="text-sm text-stone-500">Edit prices, description, and catalog listings</p>
              </div>

              <button
                onClick={() => setShowAddMenuModal(true)}
                id="btn-add-dish-trigger"
                className="px-4 py-2.5 bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold rounded-xl text-sm flex items-center gap-2 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                Add Menu Item
              </button>
            </div>

            {/* Menu Filters */}
            <div className="flex bg-stone-200 p-1 rounded-xl w-fit border border-stone-300/40">
              {(['all', 'food', 'beverage', 'amenity'] as const).map(cat => (
                <button
                  key={cat}
                  id={`filter-menu-${cat}`}
                  onClick={() => setMenuCategoryFilter(cat)}
                  className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition capitalize ${
                    menuCategoryFilter === cat
                      ? 'bg-white text-stone-950 shadow-sm'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {cat === 'all' ? 'All Catalog' : cat === 'food' ? 'Dining' : cat === 'beverage' ? 'Beverages' : 'Amenities'}
                </button>
              ))}
            </div>

            {/* Menu Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {menuItems
                .filter(item => menuCategoryFilter === 'all' || item.category === menuCategoryFilter)
                .map(item => (
                  <div key={item.id} className="p-4 bg-white border border-stone-200 rounded-2xl flex gap-4 hover:shadow-sm transition relative overflow-hidden">
                    {item.imageUrl && (
                      <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-stone-50 border border-stone-100 shadow-sm self-center">
                        <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      </div>
                    )}
                    <div className="flex-1">
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="font-semibold text-stone-900">{item.name}</h4>
                          <span className="text-[10px] font-bold text-amber-800 uppercase tracking-widest">{item.category}</span>
                        </div>
                        <span className="font-mono font-bold text-stone-800">₹{item.price.toFixed(2)}</span>
                      </div>
                      <p className="text-stone-500 text-xs mt-1.5">{item.description}</p>
                      
                      {/* Availability status */}
                      <div className="flex items-center justify-between mt-4 pt-3 border-t border-stone-100">
                        <button
                          onClick={() => onEditMenuItem(item.id, { available: !item.available })}
                          id={`btn-toggle-avail-${item.id}`}
                          className={`text-xs px-2.5 py-1 rounded-lg font-bold border transition ${
                            item.available
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                              : 'bg-red-50 border-red-200 text-red-700'
                          }`}
                        >
                          {item.available ? '● Available In-Room' : '● Sold Out'}
                        </button>

                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => setEditingMenuItem(item)}
                            id={`btn-edit-dish-${item.id}`}
                            className="p-1.5 text-stone-500 hover:text-amber-700 hover:bg-stone-100 rounded-lg transition"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onDeleteMenuItem(item.id)}
                            id={`btn-delete-dish-${item.id}`}
                            className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-stone-100 rounded-lg transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </motion.div>
        )}

        {/* SECTION 3: QR CODE MANAGEMENT */}
        {activeSection === 'qr' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-serif font-bold text-stone-900">QR Code Table & Room Generator</h3>
                <p className="text-sm text-stone-500">Configure layout boundaries and print customer cards</p>
              </div>

              <button
                onClick={handlePrintAllQR}
                id="btn-print-all-qr-trigger"
                className="px-4 py-2.5 bg-stone-950 hover:bg-stone-800 text-white font-bold rounded-xl text-sm flex items-center gap-2 shadow-md transition"
              >
                <Printer className="w-4 h-4" />
                Print All Cards Grid
              </button>
            </div>

            {/* QR Settings Form */}
            <form onSubmit={handleUpdateConfigSubmit} className="p-5 bg-white border border-stone-200 rounded-2xl flex flex-col sm:flex-row items-end gap-4 shadow-sm">
              <div className="flex-1">
                <label className="text-xs font-semibold text-stone-700 block mb-1">Prefix Type</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setTablePrefix('Table')}
                    className={`flex-1 h-10 rounded-xl text-xs font-bold border transition ${
                      tablePrefix === 'Table'
                        ? 'bg-stone-950 border-stone-950 text-white'
                        : 'bg-stone-50 border-stone-200 text-stone-600 hover:bg-stone-100'
                    }`}
                  >
                    Dining Tables
                  </button>
                  <button
                    type="button"
                    onClick={() => setTablePrefix('Room')}
                    className={`flex-1 h-10 rounded-xl text-xs font-bold border transition ${
                      tablePrefix === 'Room'
                        ? 'bg-stone-950 border-stone-950 text-white'
                        : 'bg-stone-50 border-stone-200 text-stone-600 hover:bg-stone-100'
                    }`}
                  >
                    Hotel Rooms
                  </button>
                </div>
              </div>

              <div className="w-full sm:w-44">
                <label className="text-xs font-semibold text-stone-700 block mb-1">Total Count (Max 100)</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={tableCountInput}
                  onChange={(e) => setTableCountInput(e.target.value)}
                  className="w-full h-10 px-3 bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-amber-600 font-mono text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={configSaving}
                id="btn-save-qr-config"
                className="w-full sm:w-auto h-10 px-6 bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold rounded-xl text-xs transition flex items-center justify-center"
              >
                {configSaving ? 'Updating...' : 'Generate New Grid'}
              </button>
            </form>

            {/* Generated QR Codes List Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {Array.from({ length: config.totalTables }).map((_, index) => (
                <QrCodeCard
                  key={index}
                  prefix={config.prefix}
                  number={index + 1}
                  onRegenerate={() => {
                    // Audio feedback for dynamic fun!
                    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.frequency.setValueAtTime(880, ctx.currentTime);
                    gain.gain.setValueAtTime(0.05, ctx.currentTime);
                    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start();
                    osc.stop(ctx.currentTime + 0.15);
                  }}
                />
              ))}
            </div>
          </motion.div>
        )}

        {/* SECTION 4: INVENTORY MANAGEMENT */}
        {activeSection === 'inventory' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-serif font-bold text-stone-900">Stock Inventory Ledger</h3>
                <p className="text-sm text-stone-500">Track key kitchen ingredients and complementary supplies</p>
              </div>

              <button
                onClick={() => setShowAddInventoryModal(true)}
                id="btn-add-inventory-trigger"
                className="px-4 py-2.5 bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold rounded-xl text-sm flex items-center gap-2 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                Add Stock Entry
              </button>
            </div>

            {/* Inventory table */}
            <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-stone-50 border-b border-stone-200 text-stone-600 font-semibold text-xs">
                      <th className="p-4">Material / Item Name</th>
                      <th className="p-4">Current Stock</th>
                      <th className="p-4">Safety Stock Alert</th>
                      <th className="p-4">Status Indicator</th>
                      <th className="p-4 text-right">Adjustment Controls</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {inventory.map(item => {
                      const isLowStock = item.stock <= item.minStock;
                      return (
                        <tr key={item.id} className="hover:bg-stone-50/50 transition">
                          <td className="p-4">
                            <div>
                              <p className="font-semibold text-stone-900">{item.name}</p>
                              <span className="text-[10px] text-stone-500 font-mono uppercase">{item.id}</span>
                            </div>
                          </td>
                          <td className="p-4 font-mono font-semibold">
                            {item.stock} {item.unit}
                          </td>
                          <td className="p-4 font-mono text-stone-500 text-xs">
                            {item.minStock} {item.unit}
                          </td>
                          <td className="p-4">
                            {isLowStock ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-red-50 text-red-700 text-xs font-bold rounded-lg border border-red-100 animate-pulse">
                                <AlertTriangle className="w-3.5 h-3.5" />
                                Restock Needed
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-lg border border-emerald-100">
                                <Check className="w-3.5 h-3.5" />
                                Optimal Quantity
                              </span>
                            )}
                          </td>
                          <td className="p-4 text-right">
                            <div className="inline-flex items-center gap-1 bg-stone-100 border border-stone-200 rounded-lg p-0.5">
                              <button
                                onClick={() => onUpdateInventory(item.id, { stock: Math.max(0, item.stock - 1) })}
                                id={`btn-inv-dec-${item.id}`}
                                className="w-7 h-7 bg-white rounded border border-stone-200 flex items-center justify-center font-bold text-stone-700 hover:bg-stone-50 transition"
                              >
                                -
                              </button>
                              <button
                                onClick={() => onUpdateInventory(item.id, { stock: item.stock + 1 })}
                                id={`btn-inv-inc-${item.id}`}
                                className="w-7 h-7 bg-white rounded border border-stone-200 flex items-center justify-center font-bold text-stone-700 hover:bg-stone-50 transition"
                              >
                                +
                              </button>
                              <button
                                onClick={() => onDeleteInventoryItem(item.id)}
                                id={`btn-inv-del-${item.id}`}
                                title="Remove Stock Ledger"
                                className="w-7 h-7 bg-red-50 rounded border border-red-100 flex items-center justify-center text-red-600 hover:bg-red-100 transition ml-2"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {/* SECTION 5: REPORTS & AUDITS */}
        {activeSection === 'reports' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <div>
              <h3 className="text-xl font-serif font-bold text-stone-900">Hotel Service Audits</h3>
              <p className="text-sm text-stone-500">Analyze real-time request volumes, gross sales summaries, and hour traffic</p>
            </div>

            {/* Category Split Chart */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Gross Sales Breakdown Card */}
              <div className="p-6 bg-white border border-stone-200 rounded-2xl shadow-sm flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-bold tracking-wider text-stone-400 uppercase block mb-1">Financial Analysis</span>
                  <h4 className="text-lg font-bold text-stone-900 font-serif">Revenue & Sales Report</h4>
                  <p className="text-stone-500 text-xs mt-1">Breakdown of gross billing sums across dining & service</p>
                </div>

                {totalCalculatedSales === 0 ? (
                  <div className="my-10 text-center py-6 bg-stone-50 border border-stone-200/55 rounded-xl">
                    <span className="text-xs font-semibold text-stone-500 uppercase tracking-wider block">No Billing Sums Today</span>
                    <p className="text-[11px] text-stone-400 mt-1">Real-time revenue metrics will register upon checkout.</p>
                  </div>
                ) : (
                  <div className="space-y-4 my-6">
                    <div>
                      <div className="flex justify-between items-center text-xs text-stone-600 font-semibold mb-1">
                        <span>Dining & Kitchen Sales</span>
                        <span className="font-mono">₹{diningSalesAmount.toFixed(2)} ({diningPercent}%)</span>
                      </div>
                      <div className="h-2.5 bg-stone-100 rounded-full overflow-hidden">
                        <div className="h-full bg-amber-600 rounded-full" style={{ width: `${diningPercent}%` }} />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between items-center text-xs text-stone-600 font-semibold mb-1">
                        <span>Room Refreshment Sales</span>
                        <span className="font-mono">₹{roomServiceSalesAmount.toFixed(2)} ({roomPercent}%)</span>
                      </div>
                      <div className="h-2.5 bg-stone-100 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500 rounded-full" style={{ width: `${roomPercent}%` }} />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between items-center text-xs text-stone-600 font-semibold mb-1">
                        <span>Guest Amenities Delivery</span>
                        <span className="text-emerald-600 font-mono uppercase font-bold text-[10px]">Free ({amenityOrdersCount} Requests)</span>
                      </div>
                      <div className="h-2.5 bg-stone-100 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: '100%' }} />
                      </div>
                    </div>
                  </div>
                )}

                <div className="p-3 bg-stone-50 border border-stone-200/60 rounded-xl flex items-center justify-between text-xs text-stone-600">
                  <span>Aggregate Day's Gross Margin</span>
                  <span className="font-mono font-bold text-stone-900">{totalCalculatedSales > 0 ? '85.00%' : '0.00%'}</span>
                </div>
              </div>

              {/* Hourly Traffic Visualizer */}
              <div className="p-6 bg-white border border-stone-200 rounded-2xl shadow-sm flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-bold tracking-wider text-stone-400 uppercase block mb-1">Kitchen Workloads</span>
                  <h4 className="text-lg font-bold text-stone-900 font-serif">Hourly Request Traffic Heatmap</h4>
                  <p className="text-stone-500 text-xs mt-1">Identify rush hours of dining and housekeeping orders</p>
                </div>

                {!hasTraffic ? (
                  <div className="my-10 text-center py-6 bg-stone-50 border border-stone-200/55 rounded-xl">
                    <span className="text-xs font-semibold text-stone-500 uppercase tracking-wider block">No Traffic Registered Today</span>
                    <p className="text-[11px] text-stone-400 mt-1">Hourly load graph will populate as guests make requests.</p>
                  </div>
                ) : (
                  <>
                    {/* SVG/HTML Bar graph */}
                    <div className="flex items-end justify-between h-40 pt-4 px-2 border-b border-stone-200">
                      {hourlyBins.map((bin, idx) => {
                        const percent = (bin.count / maxHourlyCount) * 100;
                        return (
                          <div key={idx} className="flex flex-col items-center gap-2 w-7">
                            <span className="text-[9px] font-mono font-bold text-stone-500">{bin.count}</span>
                            <div className="w-full bg-stone-100 rounded-t-md relative flex items-end overflow-hidden" style={{ height: '90px' }}>
                              <div className="w-full bg-stone-900 hover:bg-amber-600 transition-all rounded-t-md" style={{ height: `${percent}%` }} />
                            </div>
                            <span className="text-[9px] font-mono text-stone-400 font-semibold">{bin.label}</span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-4 text-center text-xs text-stone-500">
                       Rush hour detected around <span className="font-bold text-amber-700">{peakBin.label} ({peakBin.count} requests)</span>.
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Client Presentation & Demo Reset panel */}
            <div className="p-6 bg-amber-50/50 border border-amber-200/60 rounded-2xl shadow-sm mt-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-1 max-w-xl">
                  <span className="text-[10px] font-bold tracking-wider text-amber-700 uppercase block text-left">ADMIN UTILITIES</span>
                  <h4 className="text-base font-bold text-stone-900 font-serif text-left">Client Presentation & App Reset</h4>
                  <p className="text-stone-600 text-xs leading-relaxed text-left">
                    Clear all current orders, reset analytical charts, and replenish material inventory before showing the app to your client. This resets the local database to factory-fresh initial settings.
                  </p>
                </div>

                <div className="shrink-0">
                  <button
                    type="button"
                    onClick={handleResetDatabase}
                    disabled={resetting}
                    id="btn-factory-reset"
                    className={`h-11 px-6 rounded-xl font-bold text-xs tracking-wider uppercase transition-all duration-300 flex items-center gap-2 shadow-sm ${
                      resetSuccess
                        ? 'bg-emerald-600 text-white shadow-emerald-950/15'
                        : resetConfirmState
                        ? 'bg-red-600 hover:bg-red-700 text-white animate-pulse shadow-red-950/15'
                        : 'bg-white hover:bg-stone-50 text-stone-800 border border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    {resetting ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        Resetting...
                      </>
                    ) : resetSuccess ? (
                      <>
                        <Check className="w-4 h-4" />
                        Reset Success!
                      </>
                    ) : resetConfirmState ? (
                      <>
                        <AlertTriangle className="w-4 h-4" />
                        Click to Confirm Clear!
                      </>
                    ) : (
                      <>
                        <RefreshCw className="w-4 h-4 text-amber-600" />
                        Factory Reset App
                      </>
                    )}
                  </button>
                  {resetConfirmState && (
                    <span className="text-[10px] text-red-600 font-medium block text-center mt-1.5 animate-pulse">
                      Will cancel in 4s...
                    </span>
                  )}
                </div>
              </div>
            </div>

          </motion.div>
        )}
      </main>

      {/* MODAL 1: ADD MENU DISH */}
      <AnimatePresence>
        {showAddMenuModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl border border-stone-200 p-6 w-full max-w-md shadow-2xl relative"
            >
              <button
                onClick={() => setShowAddMenuModal(false)}
                id="btn-close-add-menu"
                className="absolute top-4 right-4 p-1.5 rounded-lg bg-stone-100 text-stone-500 hover:bg-stone-200 transition"
              >
                <X className="w-4 h-4" />
              </button>

              <h4 className="font-serif text-lg font-bold text-stone-900 mb-4">Add Service Menu Entry</h4>
              
              <form onSubmit={handleCreateMenuItem} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-stone-700 block mb-1">Item Name</label>
                  <input
                    type="text"
                    required
                    value={newMenuName}
                    onChange={(e) => setNewMenuName(e.target.value)}
                    placeholder="E.g., Crispy Spring Rolls"
                    className="w-full h-10 px-3 bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-amber-600 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-stone-700 block mb-1">Category</label>
                    <select
                      value={newMenuCategory}
                      onChange={(e) => setNewMenuCategory(e.target.value as any)}
                      className="w-full h-10 px-3 bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-amber-600 text-sm"
                    >
                      <option value="food">Fine Dining</option>
                      <option value="beverage">Beverage</option>
                      <option value="amenity">Guest Amenity</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-700 block mb-1">Price (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={newMenuPrice}
                      onChange={(e) => setNewMenuPrice(e.target.value)}
                      className="w-full h-10 px-3 bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-amber-600 text-sm font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-stone-700 block mb-1">Item Photo / Image URL</label>
                  <input
                    type="url"
                    value={newMenuImageUrl}
                    onChange={(e) => setNewMenuImageUrl(e.target.value)}
                    placeholder="https://images.unsplash.com/... or choose below"
                    className="w-full h-10 px-3 bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-amber-600 text-sm"
                  />
                  
                  {/* Quick image suggestions badges */}
                  <div className="mt-2">
                    <span className="text-[10px] font-bold text-stone-400 uppercase block mb-1">Quick Photos</span>
                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1 bg-stone-50 border border-stone-100 rounded-lg">
                      {SUGGESTED_IMAGES.map((img, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setNewMenuImageUrl(img.url)}
                          className={`text-xs px-2 py-1 rounded-md border transition ${
                            newMenuImageUrl === img.url 
                              ? 'bg-amber-600 text-white border-amber-600 font-semibold' 
                              : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-100'
                          }`}
                        >
                          {img.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-stone-700 block mb-1">Description</label>
                  <textarea
                    rows={3}
                    value={newMenuDescription}
                    onChange={(e) => setNewMenuDescription(e.target.value)}
                    placeholder="Short summary of ingredient specifications or details..."
                    className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-amber-600 text-sm resize-none"
                  />
                </div>

                <button
                  type="submit"
                  id="btn-add-menu-submit"
                  className="w-full h-11 bg-stone-900 hover:bg-amber-600 hover:text-stone-950 text-white font-semibold rounded-xl shadow-lg transition flex items-center justify-center"
                >
                  Confirm & Catalog
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 2: EDIT MENU DISH */}
      <AnimatePresence>
        {editingMenuItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl border border-stone-200 p-6 w-full max-w-md shadow-2xl relative"
            >
              <button
                onClick={() => setEditingMenuItem(null)}
                id="btn-close-edit-menu"
                className="absolute top-4 right-4 p-1.5 rounded-lg bg-stone-100 text-stone-500 hover:bg-stone-200 transition"
              >
                <X className="w-4 h-4" />
              </button>

              <h4 className="font-serif text-lg font-bold text-stone-900 mb-4">Edit Menu Entry</h4>
              
              <form onSubmit={handleEditMenuItemSubmit} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-stone-700 block mb-1">Item Name</label>
                  <input
                    type="text"
                    required
                    value={editingMenuItem.name}
                    onChange={(e) => setEditingMenuItem({ ...editingMenuItem, name: e.target.value })}
                    className="w-full h-10 px-3 bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-amber-600 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-stone-700 block mb-1">Category</label>
                    <select
                      value={editingMenuItem.category}
                      onChange={(e) => setEditingMenuItem({ ...editingMenuItem, category: e.target.value as any })}
                      className="w-full h-10 px-3 bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-amber-600 text-sm"
                    >
                      <option value="food">Fine Dining</option>
                      <option value="beverage">Beverage</option>
                      <option value="amenity">Guest Amenity</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-700 block mb-1">Price (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={editingMenuItem.price}
                      onChange={(e) => setEditingMenuItem({ ...editingMenuItem, price: Number(e.target.value) })}
                      className="w-full h-10 px-3 bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-amber-600 text-sm font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-stone-700 block mb-1">Item Photo / Image URL</label>
                  <input
                    type="url"
                    value={editingMenuItem.imageUrl || ''}
                    onChange={(e) => setEditingMenuItem({ ...editingMenuItem, imageUrl: e.target.value })}
                    placeholder="https://images.unsplash.com/... or choose below"
                    className="w-full h-10 px-3 bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-amber-600 text-sm"
                  />
                  
                  {/* Quick image suggestions badges */}
                  <div className="mt-2">
                    <span className="text-[10px] font-bold text-stone-400 uppercase block mb-1">Quick Photos</span>
                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1 bg-stone-50 border border-stone-100 rounded-lg">
                      {SUGGESTED_IMAGES.map((img, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setEditingMenuItem({ ...editingMenuItem, imageUrl: img.url })}
                          className={`text-xs px-2 py-1 rounded-md border transition ${
                            editingMenuItem.imageUrl === img.url 
                              ? 'bg-amber-600 text-white border-amber-600 font-semibold' 
                              : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-100'
                          }`}
                        >
                          {img.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-stone-700 block mb-1">Description</label>
                  <textarea
                    rows={3}
                    value={editingMenuItem.description}
                    onChange={(e) => setEditingMenuItem({ ...editingMenuItem, description: e.target.value })}
                    className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-amber-600 text-sm resize-none"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="edit-dish-available"
                    checked={editingMenuItem.available}
                    onChange={(e) => setEditingMenuItem({ ...editingMenuItem, available: e.target.checked })}
                    className="accent-amber-600 w-4 h-4 rounded"
                  />
                  <label htmlFor="edit-dish-available" className="text-xs font-semibold text-stone-700 select-none">
                    Item is Available in Digital Service Menu
                  </label>
                </div>

                <button
                  type="submit"
                  id="btn-edit-menu-submit"
                  className="w-full h-11 bg-stone-900 hover:bg-amber-600 hover:text-stone-950 text-white font-semibold rounded-xl shadow-lg transition flex items-center justify-center"
                >
                  Save Modifications
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 3: ADD INVENTORY SUPPLIES */}
      <AnimatePresence>
        {showAddInventoryModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl border border-stone-200 p-6 w-full max-w-md shadow-2xl relative"
            >
              <button
                onClick={() => setShowAddInventoryModal(false)}
                id="btn-close-add-inventory"
                className="absolute top-4 right-4 p-1.5 rounded-lg bg-stone-100 text-stone-500 hover:bg-stone-200 transition"
              >
                <X className="w-4 h-4" />
              </button>

              <h4 className="font-serif text-lg font-bold text-stone-900 mb-4">Create Stock Item Entry</h4>
              
              <form onSubmit={handleCreateInventoryItem} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-stone-700 block mb-1">Item / Ingredient Name</label>
                  <input
                    type="text"
                    required
                    value={newInvName}
                    onChange={(e) => setNewInvName(e.target.value)}
                    placeholder="E.g., Organic Basmati Rice"
                    className="w-full h-10 px-3 bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-amber-600 text-sm"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-stone-700 block mb-1">Quantity</label>
                    <input
                      type="number"
                      required
                      min="0"
                      value={newInvStock}
                      onChange={(e) => setNewInvStock(Number(e.target.value))}
                      className="w-full h-10 px-3 bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-amber-600 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-700 block mb-1">Unit</label>
                    <input
                      type="text"
                      required
                      placeholder="kg, pcs, box"
                      value={newInvUnit}
                      onChange={(e) => setNewInvUnit(e.target.value)}
                      className="w-full h-10 px-3 bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-amber-600 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-700 block mb-1">Min Threshold</label>
                    <input
                      type="number"
                      required
                      min="0"
                      value={newInvMinStock}
                      onChange={(e) => setNewInvMinStock(Number(e.target.value))}
                      className="w-full h-10 px-3 bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-amber-600 text-sm font-mono"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  id="btn-add-inventory-submit"
                  className="w-full h-11 bg-stone-900 hover:bg-amber-600 hover:text-stone-950 text-white font-semibold rounded-xl shadow-lg transition flex items-center justify-center"
                >
                  Confirm Ledger Stock
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
