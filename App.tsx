import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ConciergeBell, ShieldCheck, KeyRound, Coffee, Soup, Sparkles, 
  HelpCircle, RefreshCw, AlertCircle, LogIn, Compass, CheckCircle2 
} from 'lucide-react';
import { MenuItem, Order, InventoryItem, TableConfig, DashboardStats } from './types';
import CustomerView from './components/CustomerView';
import OwnerDashboard from './components/OwnerDashboard';
import PasscodeDialog from './components/PasscodeDialog';

type AppMode = 'HOME' | 'CUSTOMER' | 'OWNER_LOGIN' | 'OWNER_DASHBOARD';

export default function App() {
  const [mode, setMode] = useState<AppMode>('HOME');
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [config, setConfig] = useState<TableConfig>({ totalTables: 20, prefix: 'Table' });
  const [stats, setStats] = useState<DashboardStats>({ todaySales: 0, monthlySales: 0, completedOrdersCount: 0, pendingOrdersCount: 0 });
  
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [apiError, setApiError] = useState<string | null>(null);

  const [time, setTime] = useState<Date>(new Date());
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedDate = time.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'short' });
  const formattedTime = time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  // Core Data Fetcher
  const fetchAllData = async () => {
    try {
      const [menuRes, ordersRes, invRes, configRes, statsRes] = await Promise.all([
        fetch('/api/menu'),
        fetch('/api/orders'),
        fetch('/api/inventory'),
        fetch('/api/config'),
        fetch('/api/stats')
      ]);

      if (!menuRes.ok || !ordersRes.ok || !invRes.ok || !configRes.ok || !statsRes.ok) {
        throw new Error('Some API resources failed to load.');
      }

      const menuData = await menuRes.json();
      const ordersData = await ordersRes.json();
      const invData = await invRes.json();
      const configData = await configRes.json();
      const statsData = await statsRes.json();

      setMenuItems(menuData);
      setOrders(ordersData);
      setInventory(invData);
      setConfig(configData);
      setStats(statsData);
      setApiError(null);
    } catch (err: any) {
      console.error('Fetch error:', err);
      setApiError('API connection offline. Retrying... Ensure your Express server is running.');
    } finally {
      setIsLoading(false);
    }
  };

  // Initial Fetch
  useEffect(() => {
    fetchAllData();

    // Check if query parameters already specify table/room
    const params = new URLSearchParams(window.location.search);
    if (params.get('table') || params.get('room')) {
      setMode('CUSTOMER');
    }
  }, []);

  // Real-Time Active Polling (Every 2.5 seconds)
  useEffect(() => {
    const interval = setInterval(() => {
      fetchAllData();
    }, 2500);

    return () => clearInterval(interval);
  }, []);

  // API Call helper wrappers
  const handlePlaceOrder = async (orderData: { tableNumber: string; type: 'dining' | 'room_service' | 'amenity'; items: { menuItemId: string; name: string; price: number; quantity: number }[]; specialInstructions: string }): Promise<Order> => {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderData)
    });
    if (!res.ok) throw new Error('Failed to create order');
    const newOrder = await res.json();
    
    // Optimistic state sync
    setOrders(prev => [newOrder, ...prev]);
    fetchAllData(); // Deep refresh stats
    return newOrder;
  };

  const handleUpdateOrderStatus = async (id: string, status: Order['status']) => {
    const res = await fetch(`/api/orders/${id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    if (!res.ok) throw new Error('Failed to update status');
    
    // Optimistic state sync
    setOrders(prev => prev.map(ord => ord.id === id ? { ...ord, status } : ord));
    fetchAllData();
  };

  const handleAddMenuItem = async (item: Omit<MenuItem, 'id'>) => {
    const res = await fetch('/api/menu', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item)
    });
    if (!res.ok) throw new Error('Failed to add menu item');
    fetchAllData();
  };

  const handleEditMenuItem = async (id: string, updates: Partial<MenuItem>) => {
    const res = await fetch(`/api/menu/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    if (!res.ok) throw new Error('Failed to update menu item');
    fetchAllData();
  };

  const handleDeleteMenuItem = async (id: string) => {
    const res = await fetch(`/api/menu/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete menu item');
    fetchAllData();
  };

  const handleUpdateInventory = async (id: string, updates: Partial<InventoryItem>) => {
    const res = await fetch(`/api/inventory/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    if (!res.ok) throw new Error('Failed to update stock');
    fetchAllData();
  };

  const handleAddInventoryItem = async (item: Omit<InventoryItem, 'id'>) => {
    const res = await fetch('/api/inventory', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item)
    });
    if (!res.ok) throw new Error('Failed to create inventory item');
    fetchAllData();
  };

  const handleDeleteInventoryItem = async (id: string) => {
    const res = await fetch(`/api/inventory/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete inventory');
    fetchAllData();
  };

  const handleUpdateConfig = async (updates: Partial<TableConfig>) => {
    const res = await fetch('/api/config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    if (!res.ok) throw new Error('Failed to update table bounds');
    fetchAllData();
  };

  // Exit from Customer or Dashboard views
  const handleReturnHome = () => {
    // Clear any search parameters
    if (typeof window !== 'undefined') {
      window.history.replaceState({}, document.title, '/');
    }
    setMode('HOME');
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans antialiased text-slate-900 selection:bg-indigo-500/20 selection:text-indigo-900 flex flex-col justify-between">
      
      {/* Background Ambience Overlays */}
      <div className="fixed inset-0 bg-radial-gradient from-indigo-500/5 to-transparent pointer-events-none" />

      {/* Loading Block State */}
      {isLoading && (
        <div className="fixed inset-0 z-50 bg-slate-50 flex flex-col items-center justify-center p-6">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1.2, ease: "linear" }}
            className="w-10 h-10 border-4 border-indigo-600/20 border-t-indigo-600 rounded-full mb-4"
          />
          <h4 className="font-sans font-extrabold text-lg text-slate-800">SHREEJI HOTEL</h4>
          <p className="text-xs text-slate-500 mt-1">Synchronizing hospitality services...</p>
        </div>
      )}

      {/* Persistent Connection Status Warning Banner */}
      {apiError && (
        <div className="bg-indigo-600 text-white px-4 py-2 text-center text-xs font-semibold flex items-center justify-center gap-2 relative z-50 border-b border-indigo-700">
          <AlertCircle className="w-4 h-4" />
          <span>{apiError}</span>
        </div>
      )}

      {/* MAIN SCREEN ROUTING VIEWPORTS */}
      <AnimatePresence mode="wait">
        
        {/* VIEW 1: SELECTION SPLASH SCREEN */}
        {mode === 'HOME' && (
          <motion.div
            key="home-screen"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="w-full min-h-screen flex flex-col justify-between"
          >
            {/* Header */}
            <header className="h-20 bg-white border-b border-slate-200 px-6 md:px-10 flex items-center justify-between shrink-0 shadow-sm relative z-10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-100">
                  <ConciergeBell className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-extrabold tracking-tight text-slate-900 leading-none">SHREEJI HOTEL</h1>
                  <p className="text-[9px] uppercase tracking-widest font-bold text-indigo-500 mt-1">Hospitality Management System</p>
                </div>
              </div>
              <div className="flex items-center gap-4 md:gap-8">
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-semibold text-slate-900">{formattedDate}</p>
                  <p className="text-xs text-slate-400">{formattedTime}</p>
                </div>
                <div className="h-10 w-px bg-slate-200 hidden sm:block"></div>
                <div className="flex items-center gap-2 px-4 py-2 bg-slate-100 rounded-full">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Live Sync Active</span>
                </div>
              </div>
            </header>

            {/* Main grid */}
            <main className="flex-1 p-6 md:p-10 grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10 bg-gradient-to-br from-slate-50 to-indigo-50/30 items-stretch">
              
              {/* Card Left: Guest Experience */}
              <div 
                onClick={() => setMode('CUSTOMER')}
                className="relative group flex flex-col bg-white rounded-[32px] border border-slate-200 p-8 shadow-xl hover:shadow-2xl transition-all duration-300 cursor-pointer overflow-hidden justify-between"
              >
                <div className="absolute top-0 right-0 p-8 opacity-[0.03] scale-150 pointer-events-none group-hover:scale-175 transition-all duration-500">
                  <ConciergeBell className="h-40 w-40 text-slate-900" />
                </div>
                <div>
                  <div className="mb-6 w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center">
                    <Coffee className="h-8 w-8 text-blue-600" />
                  </div>
                  <h2 className="text-3xl font-extrabold text-slate-900 mb-2">Guest Experience</h2>
                  <p className="text-slate-500 text-base leading-relaxed mb-8">
                    Order gourmet meals, request towels/amenities, and manage your entire stay with instant room dispatch.
                  </p>
                </div>
                <div className="mt-auto space-y-4">
                  <div className="flex gap-3">
                    <div className="flex-1 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Available</p>
                      <p className="text-xs font-semibold text-slate-700">Room Service Menu</p>
                    </div>
                    <div className="flex-1 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Request</p>
                      <p className="text-xs font-semibold text-slate-700">Suite Amenities</p>
                    </div>
                  </div>
                  <button className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold text-base shadow-lg shadow-blue-200 transition-all duration-300 transform active:scale-98">
                    Enter Guest Mode
                  </button>
                </div>
              </div>

              {/* Card Right: Owner Dashboard */}
              <div 
                onClick={() => setMode('OWNER_LOGIN')}
                className="relative group flex flex-col bg-slate-900 rounded-[32px] p-8 shadow-2xl transition-all duration-300 cursor-pointer overflow-hidden justify-between"
              >
                <div className="absolute top-0 right-0 p-8 opacity-[0.07] scale-150 pointer-events-none group-hover:scale-175 transition-all duration-500 text-indigo-400">
                  <ShieldCheck className="h-40 w-40" />
                </div>
                <div>
                  <div className="mb-6 w-16 h-16 bg-slate-800 rounded-2xl flex items-center justify-center">
                    <KeyRound className="h-8 w-8 text-indigo-400" />
                  </div>
                  <h2 className="text-3xl font-extrabold text-white mb-2">Owner Dashboard</h2>
                  <p className="text-slate-400 text-base leading-relaxed mb-8">
                    Real-time inventory management, live ticket updates, and printable table QR placards.
                  </p>
                </div>
                <div className="mt-auto space-y-4">
                  <div className="flex gap-3">
                    <div className="flex-1 bg-slate-800/50 p-4 rounded-2xl border border-slate-700">
                      <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">Orders Today</p>
                      <p className="text-xs font-semibold text-white">{orders.length} requests</p>
                    </div>
                    <div className="flex-1 bg-slate-800/50 p-4 rounded-2xl border border-slate-700">
                      <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">Inventory</p>
                      <p className="text-xs font-semibold text-white">{inventory.filter(i => i.stock > 0).length} Items Stocked</p>
                    </div>
                  </div>
                  <button className="w-full py-4 bg-indigo-500 hover:bg-indigo-600 text-white rounded-2xl font-bold text-base shadow-lg shadow-indigo-950 transition-all duration-300 transform active:scale-98">
                    Access Portal
                  </button>
                </div>
              </div>

            </main>

            {/* Footer */}
            <footer className="h-16 bg-white border-t border-slate-200 px-6 md:px-10 flex flex-col sm:flex-row items-center justify-between shrink-0 py-2 sm:py-0 gap-2">
              <div className="flex gap-6">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-[10px] font-semibold text-slate-500 uppercase">Database Connected</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <span className="text-[10px] font-semibold text-slate-500 uppercase">Table bounds: {config.totalTables} active</span>
                </div>
              </div>
              <p className="text-[10px] font-medium text-slate-400 text-center sm:text-right">
                v2.4.1 (Stable Build) &copy; {new Date().getFullYear()} Shreeji Hotel Management
              </p>
            </footer>

          </motion.div>
        )}

        {/* VIEW 2: CUSTOMER VIEW */}
        {mode === 'CUSTOMER' && (
          <motion.div
            key="customer-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="min-h-screen flex flex-col"
          >
            <CustomerView
              menuItems={menuItems}
              onPlaceOrder={handlePlaceOrder}
              activeOrders={orders}
              config={config}
            />

            {/* Back to main selector float button */}
            <div className="fixed bottom-6 left-6 z-40">
              <button
                onClick={handleReturnHome}
                id="btn-return-home"
                className="h-12 px-5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl shadow-xl flex items-center gap-1.5 transition active:scale-95 border border-slate-800"
              >
                ➔ Exit to Lobby
              </button>
            </div>
          </motion.div>
        )}

        {/* VIEW 3: ADMINISTRATIVE PORTAL (OWNER DASHBOARD) */}
        {mode === 'OWNER_DASHBOARD' && (
          <motion.div
            key="owner-dashboard"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <OwnerDashboard
              orders={orders}
              menuItems={menuItems}
              inventory={inventory}
              config={config}
              stats={stats}
              onUpdateOrderStatus={handleUpdateOrderStatus}
              onAddMenuItem={handleAddMenuItem}
              onEditMenuItem={handleEditMenuItem}
              onDeleteMenuItem={handleDeleteMenuItem}
              onUpdateInventory={handleUpdateInventory}
              onAddInventoryItem={handleAddInventoryItem}
              onDeleteInventoryItem={handleDeleteInventoryItem}
              onUpdateConfig={handleUpdateConfig}
              onRefreshData={fetchAllData}
              onLogout={handleReturnHome}
            />
          </motion.div>
        )}

      </AnimatePresence>

      {/* PORTAL LOGIN SECURITY DIGIT PASSCODE MODAL DIALOG */}
      <AnimatePresence>
        {mode === 'OWNER_LOGIN' && (
          <PasscodeDialog
            onSuccess={() => {
              setMode('OWNER_DASHBOARD');
            }}
            onClose={() => {
              setMode('HOME');
            }}
          />
        )}
      </AnimatePresence>

    </div>
  );
}
