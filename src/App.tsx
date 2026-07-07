import React, { useState, useEffect } from 'react';
import { Dish, CartItem, Order, OrderStatus, Table } from './types';
import { DISH_CATALOG, INITIAL_TABLES } from './data';
import CustomerMenu from './components/CustomerMenu';
import CustomerTracker from './components/CustomerTracker';
import KitchenDisplay from './components/KitchenDisplay';
import ManagerDashboard from './components/ManagerDashboard';
import SuperAdminDashboard from './components/SuperAdminDashboard';
import { ShoppingBag, ChefHat, BarChart3, HelpCircle, Receipt, Trash2, X, Sparkles, CheckCircle, Shield, Key, Loader2, LogOut } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [currentRole, setCurrentRole] = useState<'customer-menu' | 'customer-tracker' | 'kitchen' | 'manager' | 'super-admin'>('customer-menu');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [tables, setTables] = useState<Table[]>(INITIAL_TABLES);
  const [dishes, setDishes] = useState<Dish[]>(DISH_CATALOG);
  
  const [tableNumber, setTableNumber] = useState('12');
  const [restaurantId, setRestaurantId] = useState('lebistro');
  const [activeOrderPointer, setActiveOrderPointer] = useState<string | null>(null);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [orderType, setOrderType] = useState<'Dine-in' | 'Takeaway'>('Dine-in');
  const [waiterStatus, setWaiterStatus] = useState<'idle' | 'calling' | 'notified'>('idle');
  
  // Real-time notification list
  const [notifications, setNotifications] = useState<{ id: string; text: string; role: string }[]>([]);

  // JWT auth states
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('gourmetsync_token'));
  const [authenticatedRole, setAuthenticatedRole] = useState<string | null>(() => localStorage.getItem('gourmetsync_role'));
  const [authenticatedUser, setAuthenticatedUser] = useState<any>(() => {
    const saved = localStorage.getItem('gourmetsync_user');
    return saved ? JSON.parse(saved) : null;
  });

  // Login form states
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Sign up form states
  const [authTab, setAuthTab] = useState<'login' | 'signup'>('login');
  const [signupRestaurantName, setSignupRestaurantName] = useState('');
  const [signupOwnerName, setSignupOwnerName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupPhone, setSignupPhone] = useState('');
  const [signupAddress, setSignupAddress] = useState('');
  const [signupCity, setSignupCity] = useState('');
  const [signupState, setSignupState] = useState('');
  const [signupGstNumber, setSignupGstNumber] = useState('');
  const [signupSuccessData, setSignupSuccessData] = useState<any>(null);
  const [signupError, setSignupError] = useState('');
  const [signupLoading, setSignupLoading] = useState(false);

  // Parse QR query parameters on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const rest = params.get('restaurant');
    const table = params.get('table');
    if (rest) {
      setRestaurantId(rest);
    }
    if (table) {
      let clean = table.toUpperCase().trim();
      if (clean.startsWith('T')) {
        clean = clean.substring(1);
      }
      if (clean.length === 1) {
        clean = '0' + clean;
      }
      setTableNumber(clean);
    }
  }, []);

  // Sync initial databases on mount
  const fetchAllData = async () => {
    try {
      const [menuRes, tablesRes, ordersRes] = await Promise.all([
        fetch('/api/menu'),
        fetch('/api/tables'),
        fetch('/api/orders')
      ]);
      if (menuRes.ok) {
        const mData = await menuRes.json();
        setDishes(mData);
      }
      if (tablesRes.ok) {
        const tData = await tablesRes.json();
        setTables(tData);
      }
      if (ordersRes.ok) {
        const oData = await ordersRes.json();
        setOrders(oData);
        // Default to point to the first order or sample 8842
        if (oData.length > 0) {
          const sample = oData.find((o: any) => o.orderNumber === '8842') || oData[0];
          setActiveOrderPointer(sample.id);
        }
      }
    } catch (err) {
      console.error('Error pre-fetching initial GourmetSync database states:', err);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // WebSocket Live Sync Channel
  useEffect(() => {
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${wsProtocol}//${window.location.host}`;
    let socket: WebSocket | null = null;
    let reconnectTimeout: any = null;

    function connect() {
      socket = new WebSocket(wsUrl);

      socket.onopen = () => {
        console.log('[GourmetSync WebSocket] Live sync stream opened');
        socket?.send(JSON.stringify({
          type: 'register',
          role: currentRole === 'customer-menu' || currentRole === 'customer-tracker' ? 'guest' : currentRole,
          tableNumber: tableNumber,
          orderId: activeOrderPointer || undefined
        }));
      };

      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          
          if (payload.type === 'NEW_ORDER') {
            setOrders(prev => {
              if (prev.some(o => o.id === payload.order.id)) return prev;
              return [...prev, payload.order];
            });
            triggerNotification(`New Order #${payload.order.orderNumber} received!`, 'kitchen');
            triggerNotification(`New Order #${payload.order.orderNumber} received!`, 'manager');
          }
          
          if (payload.type === 'ORDER_STATUS_UPDATED') {
            setOrders(prev => prev.map(o => o.id === payload.orderId ? { ...o, status: payload.status } : o));
            triggerNotification(`Order #${payload.order?.orderNumber || payload.orderId} status is now ${payload.status}!`, 'customer-tracker');
          }

          if (payload.type === 'ORDER_DELETED') {
            setOrders(prev => prev.filter(o => o.id !== payload.orderId));
            if (activeOrderPointer === payload.orderId) {
              setActiveOrderPointer(null);
            }
            triggerNotification(`Order #${payload.orderNumber} deleted or cancelled!`, 'customer-tracker');
          }

          if (payload.type === 'TABLES_UPDATED') {
            setTables(payload.tables);
          }

          if (payload.type === 'MENU_UPDATED') {
            setDishes(payload.menu);
          }
        } catch (e) {
          console.error('[GourmetSync WebSocket] Error reading message:', e);
        }
      };

      socket.onclose = () => {
        console.log('[GourmetSync WebSocket] Closed, reconnecting in 3s...');
        reconnectTimeout = setTimeout(connect, 3000);
      };

      socket.onerror = () => {
        socket?.close();
      };
    }

    connect();

    return () => {
      if (socket) socket.close();
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
    };
  }, [currentRole, tableNumber, activeOrderPointer]);

  const triggerNotification = (text: string, role: string) => {
    const id = Math.random().toString();
    setNotifications(prev => [...prev, { id, text, role }]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 4500);
  };

  const handleAddToCart = (dish: Dish, quantity: number, customization: string) => {
    setCart(prev => {
      const existingIdx = prev.findIndex(item => item.dish.id === dish.id && item.customization === customization);
      if (existingIdx > -1) {
        const updated = [...prev];
        updated[existingIdx].quantity += quantity;
        return updated;
      }
      return [...prev, { dish, quantity, customization }];
    });
    triggerNotification(`Added ${quantity}x ${dish.name} to cart!`, 'customer-menu');
  };

  const handleRemoveFromCart = (dishId: string, customization: string) => {
    setCart(prev => {
      const match = prev.find(item => item.dish.id === dishId && item.customization === customization);
      if (!match) return prev;
      if (match.quantity > 1) {
        return prev.map(item => 
          item.dish.id === dishId && item.customization === customization
            ? { ...item, quantity: item.quantity - 1 }
            : item
        );
      }
      return prev.filter(item => !(item.dish.id === dishId && item.customization === customization));
    });
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    
    const subtotal = cart.reduce((acc, item) => acc + (item.dish.price * item.quantity), 0);
    const taxAndService = subtotal * 0.16; // 16% taxes and service charge
    const total = subtotal + taxAndService;
    
    const orderPayload = {
      items: cart,
      subtotal,
      taxAndService,
      total,
      type: orderType,
      tableNumber: orderType === 'Takeaway' ? 'Takeaway' : tableNumber,
      paymentMethod: 'UPI'
    };

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderPayload)
      });
      if (res.ok) {
        const newOrder = await res.json();
        setOrders(prev => [...prev, newOrder]);
        setActiveOrderPointer(newOrder.id);
        setCart([]);
        setShowCheckoutModal(false);
        setCurrentRole('customer-tracker');
        triggerNotification(`Success! Order #${newOrder.orderNumber} submitted successfully!`, 'customer-tracker');
      } else {
        throw new Error('Failed to post checkout order payload');
      }
    } catch (err) {
      console.error('Error during checkout:', err);
      triggerNotification('Order placement failed. Please try again.', 'customer-menu');
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, newStatus: OrderStatus) => {
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        const updatedOrder = await res.json();
        setOrders(prev => prev.map(o => o.id === orderId ? updatedOrder : o));
        triggerNotification(`Order #${updatedOrder.orderNumber} status updated to ${newStatus}!`, 'kitchen');
      }
    } catch (err) {
      console.error('Error updating status on server:', err);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setOrders(prev => prev.filter(o => o.id !== orderId));
        if (activeOrderPointer === orderId) {
          setActiveOrderPointer(null);
        }
        triggerNotification('Order cancelled/deleted successfully!', 'customer-tracker');
        triggerNotification('An order was cancelled!', 'kitchen');
      } else {
        // Fallback to setting status as cancelled via status API
        const res2 = await fetch(`/api/orders/${orderId}/status`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'cancelled' })
        });
        if (res2.ok) {
          const updated = await res2.json();
          setOrders(prev => prev.map(o => o.id === orderId ? updated : o));
          triggerNotification('Order status updated to cancelled!', 'customer-tracker');
        }
      }
    } catch (err) {
      console.error('Error cancelling order:', err);
    }
  };

  const handleToggleTableStatus = async (tableId: string) => {
    const tableObj = tables.find(t => t.id === tableId);
    if (!tableObj) return;

    const nextStatusMap: Record<Table['status'], Table['status']> = {
      'available': 'occupied',
      'occupied': 'occupied-call',
      'occupied-call': 'occupied-alert',
      'occupied-alert': 'blocked',
      'blocked': 'available'
    };
    const nextStatus = nextStatusMap[tableObj.status] || 'available';

    try {
      const res = await fetch(`/api/tables/${tableId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus })
      });
      if (res.ok) {
        const updatedTable = await res.json();
        setTables(prev => prev.map(t => t.id === tableId ? updatedTable : t));
      }
    } catch (err) {
      console.error('Error toggling table status:', err);
    }
  };

  const handleCallWaiterAction = async () => {
    if (waiterStatus === 'idle') {
      setWaiterStatus('calling');
      
      const activeTable = tables.find(t => t.name === tableNumber);
      if (activeTable) {
        try {
          await fetch(`/api/tables/${activeTable.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'occupied-alert' })
          });
        } catch (err) {
          console.error('Error calling waiter:', err);
        }
      }

      setTimeout(() => {
        setWaiterStatus('notified');
      }, 2500);

      setTimeout(() => {
        setWaiterStatus('idle');
      }, 15000);
    } else {
      setWaiterStatus('idle');
    }
  };

  // JWT Login submission handler
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    
    let targetRole = 'kitchen';
    if (currentRole === 'manager') targetRole = 'manager';
    if (currentRole === 'super-admin') targetRole = 'admin';

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword, role: targetRole })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Authentication rejected');
      }
      
      localStorage.setItem('gourmetsync_token', data.token);
      localStorage.setItem('gourmetsync_role', data.role);
      localStorage.setItem('gourmetsync_user', JSON.stringify(data));
      
      setToken(data.token);
      setAuthenticatedRole(data.role);
      setAuthenticatedUser(data);
      
      setLoginEmail('');
      setLoginPassword('');
    } catch (err: any) {
      setLoginError(err.message || 'Incorrect credentials. Please verify your email and security key.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('gourmetsync_token');
    localStorage.removeItem('gourmetsync_role');
    localStorage.removeItem('gourmetsync_user');
    setToken(null);
    setAuthenticatedRole(null);
    setAuthenticatedUser(null);
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignupError('');
    setSignupLoading(true);

    const payload = {
      restaurantName: signupRestaurantName,
      ownerName: signupOwnerName,
      email: signupEmail,
      password: signupPassword,
      phone: signupPhone,
      address: signupAddress,
      city: signupCity,
      state: signupState,
      gstNumber: signupGstNumber
    };

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Registration failed');
      }
      setSignupSuccessData({
        restaurantName: signupRestaurantName,
        ownerName: signupOwnerName,
        email: signupEmail,
        phone: signupPhone,
        date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
      });
      // Clear form fields
      setSignupRestaurantName('');
      setSignupOwnerName('');
      setSignupEmail('');
      setSignupPassword('');
      setSignupPhone('');
      setSignupAddress('');
      setSignupCity('');
      setSignupState('');
      setSignupGstNumber('');
    } catch (err: any) {
      setSignupError(err.message || 'Registration failed. Please try again.');
    } finally {
      setSignupLoading(false);
    }
  };

  const handleAddTable = async (table: { name: string; capacity: number; status: Table['status'] }) => {
    try {
      const res = await fetch('/api/tables', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(table)
      });
      if (res.ok) {
        const newTable = await res.json();
        setTables(prev => [...prev, newTable]);
        triggerNotification(`Table ${newTable.name} added successfully!`, 'manager');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateTable = async (tableId: string, updates: Partial<Table>) => {
    try {
      const res = await fetch(`/api/tables/${tableId}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updates)
      });
      if (res.ok) {
        const updatedTable = await res.json();
        setTables(prev => prev.map(t => t.id === tableId ? updatedTable : t));
        triggerNotification(`Table ${updatedTable.name} updated successfully!`, 'manager');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteTable = async (tableId: string) => {
    try {
      const res = await fetch(`/api/tables/${tableId}`, {
        method: 'DELETE',
        headers: { 
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        setTables(prev => prev.filter(t => t.id !== tableId));
        triggerNotification(`Table removed successfully!`, 'manager');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddDish = async (dish: Omit<Dish, 'id' | 'rating'>) => {
    try {
      const res = await fetch('/api/menu', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(dish)
      });
      if (res.ok) {
        const newDish = await res.json();
        setDishes(prev => [...prev, newDish]);
        triggerNotification(`Dish ${newDish.name} added to menu!`, 'manager');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateDish = async (dishId: string, updates: Partial<Dish>) => {
    try {
      const res = await fetch(`/api/menu/${dishId}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updates)
      });
      if (res.ok) {
        const updatedDish = await res.json();
        setDishes(prev => prev.map(d => d.id === dishId ? updatedDish : d));
        triggerNotification(`Dish ${updatedDish.name} updated!`, 'manager');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteDish = async (dishId: string) => {
    try {
      const res = await fetch(`/api/menu/${dishId}`, {
        method: 'DELETE',
        headers: { 
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        setDishes(prev => prev.filter(d => d.id !== dishId));
        triggerNotification(`Dish removed from menu!`, 'manager');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // RBAC Access Evaluation
  const isViewProtected = currentRole === 'kitchen' || currentRole === 'manager' || currentRole === 'super-admin';
  const isAuthorized = !isViewProtected || (
    token && (
      (currentRole === 'kitchen' && authenticatedRole === 'kitchen') ||
      (currentRole === 'manager' && authenticatedRole === 'manager') ||
      (currentRole === 'super-admin' && authenticatedRole === 'admin')
    )
  );

  const activeCustomerOrder = orders.find(o => o.id === activeOrderPointer) || null;

  const handleGoToMenuWithCategory = () => {
    setCurrentRole('customer-menu');
  };

  return (
    <div className="relative min-h-screen bg-[#fff8f6] text-[#271814] flex flex-col font-sans overflow-x-hidden">
      
      {/* Floating Role Switcher Portal Tray at the top */}
      <div className="bg-[#1b1c1c] text-white py-2 px-4 shadow-xl z-50 sticky top-0 border-b border-[#fadcd6]/10">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-2">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 bg-red-600 rounded-full animate-ping"></span>
            <span className="text-[10px] font-sans font-extrabold tracking-widest text-[#ffdad3] uppercase">
              Role Simulation Console
            </span>
          </div>

          {/* Role Switching Buttons */}
          <div className="flex gap-1 bg-white/5 p-1 rounded-xl border border-white/10 overflow-x-auto hide-scrollbar max-w-full">
            <button
              onClick={() => setCurrentRole('customer-menu')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                currentRole === 'customer-menu' 
                  ? 'bg-[#b51c01] text-white shadow-md' 
                  : 'text-gray-300 hover:text-white'
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>🍽️ Guest Menu</span>
              {cart.length > 0 && (
                <span className="bg-white text-[#b51c01] text-[9px] px-1 py-0.2 rounded-full font-extrabold animate-bounce">
                  {cart.reduce((s, i) => s + i.quantity, 0)}
                </span>
              )}
            </button>

            <button
              onClick={() => setCurrentRole('customer-tracker')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                currentRole === 'customer-tracker' 
                  ? 'bg-[#b51c01] text-white shadow-md' 
                  : 'text-gray-300 hover:text-white'
              }`}
            >
              <Receipt className="h-3.5 w-3.5" />
              <span>📍 Tracker</span>
              {activeCustomerOrder && (
                <span className={`w-2 h-2 rounded-full ${
                  activeCustomerOrder.status === 'ready' ? 'bg-green-400' : 'bg-amber-400'
                } animate-pulse`}></span>
              )}
            </button>

            <button
              onClick={() => setCurrentRole('kitchen')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                currentRole === 'kitchen' 
                  ? 'bg-[#b51c01] text-white shadow-md' 
                  : 'text-gray-300 hover:text-white'
              }`}
            >
              <ChefHat className="h-3.5 w-3.5" />
              <span>🍳 Kitchen KDS</span>
              <span className="bg-[#b51c01] text-white text-[9px] px-1 py-0.2 rounded font-bold">
                {orders.filter(o => o.status !== 'served').length}
              </span>
            </button>

            <button
              onClick={() => setCurrentRole('manager')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                currentRole === 'manager' 
                  ? 'bg-[#b51c01] text-white shadow-md' 
                  : 'text-gray-300 hover:text-white'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              <span>📊 Manager</span>
            </button>

            <button
              onClick={() => setCurrentRole('super-admin')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                currentRole === 'super-admin' 
                  ? 'bg-[#b51c01] text-white shadow-md' 
                  : 'text-gray-300 hover:text-white'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              <span>🛡️ Super Admin</span>
            </button>
          </div>

          {token && (
            <button 
              onClick={handleLogout}
              className="text-[10px] uppercase font-bold text-red-400 hover:text-red-300 flex items-center gap-1 bg-white/5 px-2 py-1 rounded border border-white/10"
            >
              <LogOut className="h-3 w-3" /> Log Out
            </button>
          )}
        </div>
      </div>

      {/* Screen Render Switcher or Login Security Gate */}
      <div className="flex-grow">
        {!isAuthorized ? (
          <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4">
            {signupSuccessData ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white rounded-3xl p-8 border border-[#e4beb6]/30 shadow-xl max-w-lg w-full text-center space-y-6"
              >
                <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto border border-amber-200/50 shadow-sm">
                  <CheckCircle className="h-8 w-8 text-amber-600" />
                </div>
                <div>
                  <h2 className="font-display font-black text-2xl text-[#271814] tracking-tight">Registration Submitted Successfully!</h2>
                  <p className="text-xs text-gray-400 mt-1 uppercase tracking-widest font-bold">
                    GourmetSync Platform Review
                  </p>
                </div>

                <div className="bg-[#fff8f6] rounded-2xl p-4 border border-[#e4beb6]/25 text-left text-xs font-semibold space-y-2.5">
                  <p className="flex justify-between border-b border-gray-100 pb-2">
                    <span className="text-gray-400">Restaurant Name:</span>
                    <span className="text-gray-800 font-bold">{signupSuccessData.restaurantName}</span>
                  </p>
                  <p className="flex justify-between border-b border-gray-100 pb-2">
                    <span className="text-gray-400">Owner Name:</span>
                    <span className="text-gray-800">{signupSuccessData.ownerName}</span>
                  </p>
                  <p className="flex justify-between border-b border-gray-100 pb-2">
                    <span className="text-gray-400">Email Address:</span>
                    <span className="text-gray-800">{signupSuccessData.email}</span>
                  </p>
                  <p className="flex justify-between border-b border-gray-100 pb-2">
                    <span className="text-gray-400">Phone Number:</span>
                    <span className="text-gray-800">{signupSuccessData.phone}</span>
                  </p>
                  <p className="flex justify-between border-b border-gray-100 pb-2">
                    <span className="text-gray-400">Registration Date:</span>
                    <span className="text-gray-800">{signupSuccessData.date}</span>
                  </p>
                  <p className="flex justify-between items-center">
                    <span className="text-gray-400">Approval Status:</span>
                    <span className="px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase bg-amber-100 text-amber-800 border border-amber-200 animate-pulse">
                      Pending Approval
                    </span>
                  </p>
                </div>

                <div className="bg-amber-50/50 border border-amber-100 p-3 rounded-xl text-[11px] text-amber-800 text-left leading-relaxed">
                  Your application is currently under review by our Super Admin. Once approved, you will be granted access to select your subscription plan and proceed to your dashboard.
                </div>

                <button
                  onClick={() => {
                    setSignupSuccessData(null);
                    setAuthTab('login');
                  }}
                  className="w-full bg-[#b51c01] hover:bg-[#d9371b] text-white py-3 rounded-full font-bold text-xs uppercase tracking-wider shadow-md transition-colors"
                >
                  Back to Login
                </button>
              </motion.div>
            ) : (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={`bg-white rounded-3xl p-8 border border-[#e4beb6]/30 shadow-xl w-full transition-all duration-300 ${
                  currentRole === 'manager' && authTab === 'signup' ? 'max-w-2xl' : 'max-w-md'
                }`}
              >
                <div className="text-center mb-6">
                  <div className="w-16 h-16 bg-[#fff0ee] text-[#b51c01] rounded-full flex items-center justify-center mx-auto mb-4 border border-[#e4beb6]/25 shadow-sm">
                    <Key className="h-8 w-8" />
                  </div>
                  <h2 className="font-display font-black text-2xl text-[#271814] tracking-tight">
                    {currentRole === 'manager' && authTab === 'signup' ? 'Manager Registration' : 'Terminal Security Login'}
                  </h2>
                  <p className="text-xs text-gray-400 mt-1 uppercase tracking-widest font-bold">
                    {currentRole === 'manager' && authTab === 'signup' ? 'GourmetSync SaaS Multi-Tenant' : 'GourmetSync Access Token Required'}
                  </p>
                  <div className="mt-2 text-[10px] text-amber-700 bg-amber-50 border border-amber-200/50 p-2 rounded-xl text-left leading-relaxed">
                    🔐 Restricted to authorized roles only. Guests are automatically blocked from accessing staff dashboards.
                  </div>
                </div>

                {currentRole === 'manager' && (
                  <div className="flex bg-[#fff0ee] p-1 rounded-xl gap-1 mb-6">
                    <button
                      onClick={() => setAuthTab('login')}
                      className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                        authTab === 'login' ? 'bg-[#b51c01] text-white shadow-sm' : 'text-[#5b403b] hover:bg-[#ffe2dc]'
                      }`}
                    >
                      Login
                    </button>
                    <button
                      onClick={() => setAuthTab('signup')}
                      className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                        authTab === 'signup' ? 'bg-[#b51c01] text-white shadow-sm' : 'text-[#5b403b] hover:bg-[#ffe2dc]'
                      }`}
                    >
                      Sign Up
                    </button>
                  </div>
                )}

                {authTab === 'login' || currentRole !== 'manager' ? (
                  <>
                    {loginError && (
                      <div className="p-3 mb-4 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-bold">
                        {loginError}
                      </div>
                    )}

                    <form onSubmit={handleLoginSubmit} className="space-y-4">
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Credential Email</label>
                        <input 
                          type="email" 
                          required
                          placeholder="name@restaurant.com"
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          className="w-full px-4 py-2.5 bg-[#fff8f6] border border-[#e4beb6]/40 focus:border-[#b51c01] rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#b51c01]"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Security Key Password</label>
                        <input 
                          type="password" 
                          required
                          placeholder="••••••••"
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          className="w-full px-4 py-2.5 bg-[#fff8f6] border border-[#e4beb6]/40 focus:border-[#b51c01] rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#b51c01]"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={loginLoading}
                        className="w-full mt-4 bg-[#b51c01] text-white py-3 rounded-full font-bold hover:bg-[#d9371b] transition-all flex items-center justify-center gap-2 shadow-md disabled:opacity-50"
                      >
                        {loginLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : 'Verify & Grant Token'}
                      </button>
                    </form>

                    <div className="mt-6 pt-4 border-t border-gray-100">
                      <p className="text-[10px] font-bold text-[#5b403b] uppercase mb-2 text-center">Fast-Fill Evaluation Accounts</p>
                      <div className="space-y-1 text-[10px] text-gray-500">
                        <div 
                          onClick={() => { setLoginEmail('kitchen@lebistro.com'); setLoginPassword('kitchen123'); }}
                          className="flex justify-between items-center bg-[#fff8f6] hover:bg-[#ffe9e5] p-2 rounded-lg cursor-pointer border border-[#e4beb6]/10"
                        >
                          <span className="font-bold text-[#b51c01]">🍳 Kitchen:</span>
                          <span>kitchen@lebistro.com (pass: kitchen123)</span>
                        </div>
                        <div 
                          onClick={() => { setLoginEmail('manager@lebistro.com'); setLoginPassword('manager123'); }}
                          className="flex justify-between items-center bg-[#fff8f6] hover:bg-[#ffe9e5] p-2 rounded-lg cursor-pointer border border-[#e4beb6]/10"
                        >
                          <span className="font-bold text-[#b51c01]">📊 Manager:</span>
                          <span>manager@lebistro.com (pass: manager123)</span>
                        </div>
                        <div 
                          onClick={() => { setLoginEmail('admin@gourmetsync.com'); setLoginPassword('admin123'); }}
                          className="flex justify-between items-center bg-[#fff8f6] hover:bg-[#ffe9e5] p-2 rounded-lg cursor-pointer border border-[#e4beb6]/10"
                        >
                          <span className="font-bold text-[#b51c01]">🛡️ Admin:</span>
                          <span>admin@gourmetsync.com (pass: admin123)</span>
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    {signupError && (
                      <div className="p-3 mb-4 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-bold">
                        {signupError}
                      </div>
                    )}

                    <form onSubmit={handleSignupSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold">
                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-gray-500 uppercase">Restaurant Name *</label>
                        <input 
                          type="text" 
                          required
                          placeholder="e.g. Royal Punjab Bistro"
                          value={signupRestaurantName}
                          onChange={(e) => setSignupRestaurantName(e.target.value)}
                          className="w-full px-4 py-2.5 bg-[#fff8f6] border border-[#e4beb6]/40 focus:border-[#b51c01] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#b51c01]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-gray-500 uppercase">Owner Name *</label>
                        <input 
                          type="text" 
                          required
                          placeholder="e.g. Rajat Sharma"
                          value={signupOwnerName}
                          onChange={(e) => setSignupOwnerName(e.target.value)}
                          className="w-full px-4 py-2.5 bg-[#fff8f6] border border-[#e4beb6]/40 focus:border-[#b51c01] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#b51c01]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-gray-500 uppercase">Email Address *</label>
                        <input 
                          type="email" 
                          required
                          placeholder="rajat@bistro.com"
                          value={signupEmail}
                          onChange={(e) => setSignupEmail(e.target.value)}
                          className="w-full px-4 py-2.5 bg-[#fff8f6] border border-[#e4beb6]/40 focus:border-[#b51c01] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#b51c01]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-gray-500 uppercase">Password *</label>
                        <input 
                          type="password" 
                          required
                          placeholder="••••••••"
                          value={signupPassword}
                          onChange={(e) => setSignupPassword(e.target.value)}
                          className="w-full px-4 py-2.5 bg-[#fff8f6] border border-[#e4beb6]/40 focus:border-[#b51c01] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#b51c01]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-gray-500 uppercase">Phone Number *</label>
                        <input 
                          type="tel" 
                          required
                          placeholder="e.g. +91 9876543210"
                          value={signupPhone}
                          onChange={(e) => setSignupPhone(e.target.value)}
                          className="w-full px-4 py-2.5 bg-[#fff8f6] border border-[#e4beb6]/40 focus:border-[#b51c01] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#b51c01]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-gray-500 uppercase">GST Number (Optional)</label>
                        <input 
                          type="text" 
                          placeholder="e.g. 07AAAAA1111A1Z1"
                          value={signupGstNumber}
                          onChange={(e) => setSignupGstNumber(e.target.value)}
                          className="w-full px-4 py-2.5 bg-[#fff8f6] border border-[#e4beb6]/40 focus:border-[#b51c01] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#b51c01]"
                        />
                      </div>

                      <div className="space-y-1 md:col-span-2">
                        <label className="block text-[10px] font-bold text-gray-500 uppercase">Restaurant Address *</label>
                        <input 
                          type="text" 
                          required
                          placeholder="e.g. Block C, Connaught Place"
                          value={signupAddress}
                          onChange={(e) => setSignupAddress(e.target.value)}
                          className="w-full px-4 py-2.5 bg-[#fff8f6] border border-[#e4beb6]/40 focus:border-[#b51c01] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#b51c01]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-gray-500 uppercase">City *</label>
                        <input 
                          type="text" 
                          required
                          placeholder="e.g. New Delhi"
                          value={signupCity}
                          onChange={(e) => setSignupCity(e.target.value)}
                          className="w-full px-4 py-2.5 bg-[#fff8f6] border border-[#e4beb6]/40 focus:border-[#b51c01] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#b51c01]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-gray-500 uppercase">State *</label>
                        <input 
                          type="text" 
                          required
                          placeholder="e.g. Delhi"
                          value={signupState}
                          onChange={(e) => setSignupState(e.target.value)}
                          className="w-full px-4 py-2.5 bg-[#fff8f6] border border-[#e4beb6]/40 focus:border-[#b51c01] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#b51c01]"
                        />
                      </div>

                      <div className="md:col-span-2 pt-2">
                        <button
                          type="submit"
                          disabled={signupLoading}
                          className="w-full bg-[#b51c01] text-white py-3 rounded-full font-bold hover:bg-[#d9371b] transition-all flex items-center justify-center gap-2 shadow-md disabled:opacity-50"
                        >
                          {signupLoading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : 'Submit Registration'}
                        </button>
                      </div>
                    </form>
                  </>
                )}
              </motion.div>
            )}
          </div>
        ) : (
          <>
            {currentRole === 'customer-menu' && (
              <CustomerMenu 
                cart={cart}
                onAddToCart={handleAddToCart}
                onRemoveFromCart={handleRemoveFromCart}
                onCheckout={() => setShowCheckoutModal(true)}
                tableNumber={tableNumber}
                setTableNumber={setTableNumber}
                onCallWaiter={handleCallWaiterAction}
                waiterStatus={waiterStatus}
                dishes={dishes}
              />
            )}

            {currentRole === 'customer-tracker' && (
              <CustomerTracker 
                order={activeCustomerOrder}
                onGoToMenu={handleGoToMenuWithCategory}
                onCallWaiter={handleCallWaiterAction}
                waiterStatus={waiterStatus}
                onCancelOrder={handleCancelOrder}
              />
            )}

            {currentRole === 'kitchen' && (
              <KitchenDisplay 
                orders={orders}
                onUpdateOrderStatus={handleUpdateOrderStatus}
                onSelectRole={setCurrentRole}
                onCancelOrder={handleCancelOrder}
              />
            )}

            {currentRole === 'manager' && (
              <ManagerDashboard 
                orders={orders}
                tables={tables}
                dishes={dishes}
                onToggleTableStatus={handleToggleTableStatus}
                onAddTable={handleAddTable}
                onUpdateTable={handleUpdateTable}
                onDeleteTable={handleDeleteTable}
                onAddDish={handleAddDish}
                onUpdateDish={handleUpdateDish}
                onDeleteDish={handleDeleteDish}
                onSelectRole={setCurrentRole}
                onLogout={handleLogout}
                token={token || ''}
              />
            )}

            {currentRole === 'super-admin' && (
              <SuperAdminDashboard 
                token={token || ''}
                onLogout={handleLogout}
              />
            )}
          </>
        )}
      </div>

      {/* Real-Time Toast Notifications Overlay */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 max-w-sm w-[calc(100%-3rem)]">
        <AnimatePresence>
          {notifications.map((notif) => (
            <motion.div
              key={notif.id}
              initial={{ opacity: 0, x: 50, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 50, scale: 0.9 }}
              className="bg-[#1b1c1c] text-white p-4 rounded-xl border border-[#fadcd6]/10 shadow-xl flex items-start gap-3 relative overflow-hidden"
            >
              <span className="text-amber-400 text-lg font-bold">🔔</span>
              <div className="flex-1 text-xs font-semibold leading-relaxed pr-4">
                {notif.text}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Checkout Shopping Cart Summary Modal overlay */}
      <AnimatePresence>
        {showCheckoutModal && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
              <div className="fixed inset-0 transition-opacity" aria-hidden="true" onClick={() => setShowCheckoutModal(false)}>
                <div className="absolute inset-0 bg-[#3e2c28]/60 backdrop-blur-xs"></div>
              </div>

              <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
              <motion.div 
                initial={{ opacity: 0, scale: 0.95, y: 30 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 30 }}
                className="relative z-10 inline-block align-bottom bg-white rounded-3xl text-left overflow-hidden shadow-2xl transform transition-all sm:my-8 sm:align-middle sm:max-w-md sm:w-full w-full"
              >
                {/* Header */}
                <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-[#fff8f6]">
                  <div>
                    <h3 className="font-display font-extrabold text-lg text-[#b51c01]">Your Basket</h3>
                    <p className="text-xs text-gray-500">Confirm items to place order</p>
                  </div>
                  <button 
                    onClick={() => setShowCheckoutModal(false)}
                    className="p-1 rounded-full hover:bg-gray-100"
                  >
                    <X className="h-5 w-5 text-gray-500" />
                  </button>
                </div>

                {/* Items */}
                <div className="p-6 max-h-96 overflow-y-auto space-y-4">
                  {cart.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center py-2 border-b border-gray-50 last:border-b-0">
                      <div className="flex gap-3 items-center min-w-0">
                        <div className="w-10 h-10 rounded bg-gray-100 overflow-hidden flex-shrink-0">
                          <img src={item.dish.image} alt={item.dish.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-xs text-[#271814] truncate">{item.dish.name}</h4>
                          <p className="text-[10px] text-gray-400 italic truncate">{item.customization || 'Standard prepare'}</p>
                        </div>
                      </div>

                      <div className="text-right flex-shrink-0 ml-4 flex items-center gap-3">
                        <span className="text-xs font-semibold text-gray-500">x{item.quantity}</span>
                        <span className="text-xs font-extrabold text-[#b51c01]">₹{item.dish.price * item.quantity}</span>
                        <button 
                          onClick={() => handleRemoveFromCart(item.dish.id, item.customization)}
                          className="p-1 text-gray-400 hover:text-red-600 rounded"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Service Type Selection */}
                <div className="px-6 py-4 bg-[#fff8f6] border-t border-b border-gray-50 flex justify-between items-center gap-4">
                  <span className="text-xs font-bold text-[#5b403b] uppercase">Order Type</span>
                  <div className="flex bg-[#ffe9e5] p-1 rounded-full border border-[#e4beb6]/40">
                    <button
                      onClick={() => setOrderType('Dine-in')}
                      className={`px-4 py-1.5 rounded-full text-[10px] font-bold uppercase transition-all ${
                        orderType === 'Dine-in' ? 'bg-[#b51c01] text-white shadow-sm' : 'text-[#5b403b]'
                      }`}
                    >
                      Dine-In (Table {tableNumber})
                    </button>
                    <button
                      onClick={() => setOrderType('Takeaway')}
                      className={`px-4 py-1.5 rounded-full text-[10px] font-bold uppercase transition-all ${
                        orderType === 'Takeaway' ? 'bg-[#b51c01] text-white shadow-sm' : 'text-[#5b403b]'
                      }`}
                    >
                      Takeaway
                    </button>
                  </div>
                </div>

                {/* Calculations & Order Button */}
                <div className="p-6 space-y-4">
                  <div className="space-y-1.5 text-xs text-gray-500">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span className="font-bold text-[#271814]">₹{cart.reduce((s, i) => s + (i.dish.price * i.quantity), 0)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Taxes &amp; Service Charge (16%)</span>
                      <span className="font-bold text-[#271814]">₹{(cart.reduce((s, i) => s + (i.dish.price * i.quantity), 0) * 0.16).toFixed(0)}</span>
                    </div>
                    <div className="flex justify-between text-base font-bold text-[#271814] pt-2 border-t border-gray-100">
                      <span>Total Invoice</span>
                      <span className="text-[#b51c01] font-extrabold">
                        ₹{(cart.reduce((s, i) => s + (i.dish.price * i.quantity), 0) * 1.16).toFixed(0)}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={handleCheckout}
                    className="w-full bg-[#b51c01] text-white py-3 rounded-full font-bold hover:bg-[#d9371b] transition-all flex items-center justify-center gap-2 shadow-lg"
                  >
                    <CheckCircle className="h-4.5 w-4.5" /> Place Order &amp; Pay
                  </button>
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
