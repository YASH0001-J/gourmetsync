import React, { useState, useEffect } from 'react';
import { Order, Table, OrderStatus, Dish } from '../types';
import { Search, Bell, TrendingUp, IndianRupee, Receipt, AlertCircle, Eye, Users, CheckCircle, Ban, BellRing, Plus, Edit2, Trash2, QrCode, Download, Printer, Save, LogOut, ShieldAlert, CreditCard, Copy, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ManagerDashboardProps {
  orders: Order[];
  tables: Table[];
  dishes: Dish[];
  onToggleTableStatus: (tableId: string) => void;
  onAddTable: (table: { name: string; capacity: number; status: Table['status'] }) => Promise<void>;
  onUpdateTable: (tableId: string, updates: Partial<Table>) => Promise<void>;
  onDeleteTable: (tableId: string) => Promise<void>;
  onAddDish: (dish: Omit<Dish, 'id' | 'rating'>) => Promise<void>;
  onUpdateDish: (dishId: string, updates: Partial<Dish>) => Promise<void>;
  onDeleteDish: (dishId: string) => Promise<void>;
  onSelectRole: (role: string) => void;
  onLogout: () => void;
  token: string;
}

export default function ManagerDashboard({
  orders,
  tables,
  dishes,
  onToggleTableStatus,
  onAddTable,
  onUpdateTable,
  onDeleteTable,
  onAddDish,
  onUpdateDish,
  onDeleteDish,
  onSelectRole,
  onLogout,
  token
}: ManagerDashboardProps) {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'menu' | 'tables' | 'billing'>('dashboard');
  const [timeRange, setTimeRange] = useState<'Last 7 Days' | 'Last 30 Days'>('Last 7 Days');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedActivityOrder, setSelectedActivityOrder] = useState<Order | null>(null);
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);

  // Subscription states
  const [subscription, setSubscription] = useState<any | null>(null);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loadingSub, setLoadingSub] = useState(true);
  const [selectedPlanForPay, setSelectedPlanForPay] = useState<'Starter' | 'Professional' | 'Enterprise'>('Starter');
  const [selectedBillingCycle, setSelectedBillingCycle] = useState<'Monthly' | 'Yearly'>('Monthly');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showInvoiceDetail, setShowInvoiceDetail] = useState<any | null>(null);

  // Gateway integration states
  const [isSandbox, setIsSandbox] = useState(true);
  const [gatewayOrderId, setGatewayOrderId] = useState('');
  const [razorpayKeyId, setRazorpayKeyId] = useState('');
  const [showSandboxModal, setShowSandboxModal] = useState(false);
  const [verifyingPayment, setVerifyingPayment] = useState(false);

  // Load Razorpay Checkout.js dynamically
  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    document.body.appendChild(script);
    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, []);

  const fetchSubscriptionInfo = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/subscriptions/my-subscription', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setSubscription(data.subscription);
        setInvoices(data.invoices);
      }
    } catch (e) {
      console.error("Failed to load subscription status:", e);
    } finally {
      setLoadingSub(false);
    }
  };

  useEffect(() => {
    fetchSubscriptionInfo();
  }, [token]);

  // Force redirect to billing tab if locked
  useEffect(() => {
    if (subscription && (subscription.status !== 'Paid' || subscription.daysRemaining <= 0)) {
      setActiveTab('billing');
    }
  }, [subscription]);

  const handleSelectPlan = async (plan: 'Starter' | 'Professional' | 'Enterprise') => {
    try {
      const res = await fetch('/api/subscriptions/select-plan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ plan, billing: selectedBillingCycle })
      });
      if (res.ok) {
        const data = await res.json();
        setSubscription(data.subscription);
        await fetchSubscriptionInfo();
        setSelectedPlanForPay(plan);
        
        // Populate gateway state
        setGatewayOrderId(data.orderId || '');
        setRazorpayKeyId(data.keyId || '');
        setIsSandbox(data.isSandbox ?? true);
        
        setShowPaymentModal(true);
      }
    } catch (e) {
      console.error("Failed to select plan:", e);
    }
  };

  const handleRazorpayPaymentSuccess = async (response: any) => {
    setVerifyingPayment(true);
    try {
      const res = await fetch('/api/subscriptions/verify-payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
          plan: selectedPlanForPay,
          billing: selectedBillingCycle
        })
      });
      if (res.ok) {
        const data = await res.json();
        setSubscription(data.subscription);
        await fetchSubscriptionInfo();
        setShowPaymentModal(false);
        setShowSandboxModal(false);
        alert("Payment verified successfully! Your subscription is active, and the Manager Dashboard has been unlocked.");
      } else {
        const errorData = await res.json();
        alert(`Payment verification failed: ${errorData.error || 'Please contact support.'}`);
      }
    } catch (e) {
      console.error("Failed to verify payment:", e);
      alert("Network error during payment verification. Please retry or contact support.");
    } finally {
      setVerifyingPayment(false);
    }
  };

  const handlePaymentFailed = async (orderId: string) => {
    try {
      await fetch('/api/subscriptions/payment-failed', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ orderId })
      });
      await fetchSubscriptionInfo();
    } catch (e) {
      console.error("Failed to register payment failure:", e);
    }
  };

  const handlePayGateway = () => {
    if (isSandbox) {
      setShowSandboxModal(true);
      return;
    }

    const options = {
      key: razorpayKeyId,
      amount: getPrice(selectedPlanForPay, selectedBillingCycle) * 100,
      currency: "INR",
      name: "GourmetSync",
      description: `${selectedPlanForPay} Plan - ${selectedBillingCycle}`,
      order_id: gatewayOrderId,
      handler: async function (response: any) {
        await handleRazorpayPaymentSuccess(response);
      },
      modal: {
        ondismiss: function() {
          handlePaymentFailed(gatewayOrderId);
          alert("Payment canceled by the user.");
        }
      },
      prefill: {
        name: subscription?.managerName || "Manager",
        email: "manager@gourmetsync.com"
      },
      theme: {
        color: "#b51c01"
      }
    };
    
    if ((window as any).Razorpay) {
      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    } else {
      alert("Razorpay checkout is loading. Please wait a moment and try again.");
    }
  };

  const handleConfirmPayment = async () => {
    try {
      const res = await fetch('/api/subscriptions/pay', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        setShowPaymentModal(false);
        await fetchSubscriptionInfo();
        alert("Payment notice submitted. The Super Admin is verifying your payment details. Access will be restored upon verification.");
      }
    } catch (e) {
      console.error("Failed to confirm payment:", e);
    }
  };

  const getPrice = (planName: string, cycle: 'Monthly' | 'Yearly') => {
    if (planName === 'Starter') {
      return cycle === 'Yearly' ? 9999 : 999;
    }
    if (planName === 'Professional') {
      return cycle === 'Yearly' ? 19999 : 1999;
    }
    if (planName === 'Enterprise') {
      return cycle === 'Yearly' ? 39999 : 3999;
    }
    return 0;
  };

  const isLocked = !subscription || subscription.status !== 'Paid' || subscription.daysRemaining <= 0;

  // Table management states
  const [showAddTableModal, setShowAddTableModal] = useState(false);
  const [newTableName, setNewTableName] = useState('');
  const [newTableCapacity, setNewTableCapacity] = useState(4);
  const [selectedTableForQr, setSelectedTableForQr] = useState<Table | null>(null);

  // Menu management states
  const [showAddDishModal, setShowAddDishModal] = useState(false);
  const [editingDish, setEditingDish] = useState<Dish | null>(null);
  
  // New Dish Form State
  const [dishName, setDishName] = useState('');
  const [dishCategory, setDishCategory] = useState<'Appetizers' | 'Mains' | 'Drinks' | 'Desserts'>('Mains');
  const [dishPrice, setDishPrice] = useState(299);
  const [dishDescription, setDishDescription] = useState('');
  const [dishIsVeg, setDishIsVeg] = useState(true);
  const [dishIsBestseller, setDishIsBestseller] = useState(false);
  const [dishImage, setDishImage] = useState('https://lh3.googleusercontent.com/aida-public/AB6AXuAQ62wCwfyoeAJLPMaio2A8hc5T6Gu6sQ9RjdaKvLvxbBbkua9dLkoZVXoQFrhlROFp0pG89oBmDar29OUk1Vv3KmWhvfzi7jkPYSriDIzK5N9iu2hFll44MWy8Eg2dKcDguPMAQfATXdT9ReRCZQGdVhFe1xqYFnT4rIx-g8iC-GA6sxG_2BGbvhpDR-MzC4W8_C77yylS2FPykol4Ru2-SLUFNveyobOTwWhlUdoL16adPrpYRJhKa8QQm_a9P6YcNtjTAY_4ZSeq');

  // Stats calculations based on live orders plus Indian Rupees baseline
  const baseRevenue = 14280.00;
  const baseOrders = 142;
  const currentRevenue = baseRevenue + orders.reduce((sum, o) => sum + o.total, 0);
  const currentOrders = baseOrders + orders.length;

  const activeOccupancy = tables.filter(t => t.status !== 'available' && t.status !== 'blocked').length;
  const totalAvailableTables = tables.filter(t => t.status !== 'blocked').length;
  const occupancyPercentage = totalAvailableTables > 0 ? Math.round((activeOccupancy / totalAvailableTables) * 100) : 0;

  const pendingKitchenCount = orders.filter(o => o.status === 'received' || o.status === 'preparing').length;

  // Chart data definitions in INR
  const chartDays7 = [
    { day: 'MON', value: 8800, count: 48 },
    { day: 'TUE', value: 11400, count: 65 },
    { day: 'WED', value: 9100, count: 59 },
    { day: 'THU', value: 13400, count: 91 },
    { day: 'FRI', value: 18280, count: 118, isActive: true },
    { day: 'SAT', value: 16800, count: 104 },
    { day: 'SUN', value: 12500, count: 72 }
  ];

  const chartDays30 = [
    { day: 'W1', value: 62500, count: 320 },
    { day: 'W2', value: 74800, count: 390 },
    { day: 'W3', value: 86200, count: 425 },
    { day: 'W4', value: 98900, count: 512, isActive: true }
  ];

  const activeChartData = timeRange === 'Last 7 Days' ? chartDays7 : chartDays30;

  // Render icons dynamically
  const getTableIcon = (status: Table['status']) => {
    switch (status) {
      case 'occupied': return <Users className="h-4.5 w-4.5" />;
      case 'occupied-alert': return <BellRing className="h-4.5 w-4.5 text-white animate-bounce" />;
      case 'occupied-call': return <Users className="h-4.5 w-4.5 text-white animate-pulse" />;
      case 'available': return <span class="material-symbols-outlined text-sm font-bold">person_add</span>;
      case 'blocked': return <Ban className="h-4 w-4" />;
    }
  };

  const getTableBg = (status: Table['status']) => {
    switch (status) {
      case 'occupied': return 'bg-[#b51c01] text-white border-transparent';
      case 'occupied-alert': return 'bg-amber-500 text-white border-transparent animate-pulse';
      case 'occupied-call': return 'bg-orange-500 text-white border-transparent';
      case 'available': return 'bg-white text-[#b51c01] border-2 border-[#b51c01]';
      case 'blocked': return 'bg-gray-100 text-gray-400 border-transparent opacity-50';
    }
  };

  // QR link generator
  const getQrUrl = (tableName: string) => {
    const tableId = tableName.toLowerCase().replace(/\s+/g, '');
    return `${window.location.origin}/menu?restaurant=lebistro&table=${tableId}`;
  };

  const handleDownloadQr = (tableName: string) => {
    const dataUrl = getQrUrl(tableName);
    const qrImageApi = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(dataUrl)}`;
    
    // Fetch and download
    fetch(qrImageApi)
      .then(response => response.blob())
      .then(blob => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `QR_Table_${tableName}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      })
      .catch(err => console.error("Could not download QR:", err));
  };

  const handlePrintQr = (tableName: string) => {
    const dataUrl = getQrUrl(tableName);
    const qrImageApi = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(dataUrl)}`;
    
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Print QR Table ${tableName}</title>
            <style>
              body {
                font-family: 'Inter', sans-serif;
                text-align: center;
                padding: 40px;
                background-color: #fff;
              }
              .card {
                border: 2px solid #b51c01;
                border-radius: 24px;
                padding: 30px;
                max-width: 350px;
                margin: 0 auto;
                box-shadow: 0 4px 15px rgba(0,0,0,0.05);
              }
              .logo {
                font-weight: 800;
                color: #b51c01;
                font-size: 24px;
                margin-bottom: 5px;
              }
              .subtitle {
                font-size: 12px;
                color: #5b403b;
                margin-bottom: 25px;
              }
              img {
                width: 220px;
                height: 220px;
                margin-bottom: 20px;
              }
              .table-number {
                font-size: 20px;
                font-weight: 800;
                color: #271814;
                margin-bottom: 10px;
              }
              .instructions {
                font-size: 11px;
                color: #5b403b;
                opacity: 0.8;
              }
            </style>
          </head>
          <body>
            <div class="card">
              <div class="logo">GourmetSync</div>
              <div class="subtitle">Le Bistro Dining</div>
              <img src="${qrImageApi}" />
              <div class="table-number">TABLE ${tableName}</div>
              <div class="instructions">Scan this QR code to view the menu, customize items, and place your order instantly!</div>
            </div>
            <script>
              window.onload = function() {
                window.print();
                setTimeout(function() { window.close(); }, 500);
              };
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();
    }
  };

  const handleAddNewTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTableName) return;
    await onAddTable({
      name: newTableName,
      capacity: newTableCapacity,
      status: 'available'
    });
    setNewTableName('');
    setShowAddTableModal(false);
  };

  const handleAddNewDish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dishName || dishPrice <= 0) return;
    
    const itemData = {
      name: dishName,
      category: dishCategory,
      price: Number(dishPrice),
      description: dishDescription,
      isVeg: dishIsVeg,
      isBestseller: dishIsBestseller,
      image: dishImage
    };

    if (editingDish) {
      await onUpdateDish(editingDish.id, itemData);
      setEditingDish(null);
    } else {
      await onAddDish(itemData);
    }

    // Reset forms
    setDishName('');
    setDishDescription('');
    setDishPrice(299);
    setShowAddDishModal(false);
  };

  const handleEditDishClick = (dish: Dish) => {
    setEditingDish(dish);
    setDishName(dish.name);
    setDishCategory(dish.category);
    setDishPrice(dish.price);
    setDishDescription(dish.description);
    setDishIsVeg(dish.isVeg);
    setDishIsBestseller(dish.isBestseller);
    setDishImage(dish.image);
    setShowAddDishModal(true);
  };

  const handleDeleteDishClick = async (dishId: string) => {
    if (confirm("Are you sure you want to delete this delicious menu item?")) {
      await onDeleteDish(dishId);
    }
  };

  return (
    <div id="manager-dashboard" class="bg-[#fff8f6] min-h-screen text-[#271814] font-sans flex flex-col md:flex-row">
      
      {/* Sidebar - fixed left on desktop, matches screenshot */}
      <aside class="h-full w-[240px] fixed left-0 top-0 z-30 bg-[#fff8f6] border-r border-[#e4beb6]/40 flex flex-col py-6 hidden md:flex">
        <div class="font-display font-extrabold text-[#b51c01] px-6 text-xl mb-6">
          GourmetSync
        </div>
        
        <nav class="flex-grow space-y-1">
          <button 
            onClick={() => !isLocked && setActiveTab('dashboard')}
            class={`w-[calc(100%-1.5rem)] flex items-center justify-between mx-3 px-4 py-2.5 rounded-xl transition-all font-semibold text-xs ${
              isLocked && activeTab !== 'dashboard' ? 'opacity-50 cursor-not-allowed text-gray-400 bg-gray-100/30' :
              activeTab === 'dashboard' ? 'bg-[#b51c01] text-white shadow-md' : 'text-[#5b403b] hover:bg-[#ffe9e5]'
            }`}
          >
            <div class="flex items-center gap-3">
              <span class="material-symbols-outlined text-lg">dashboard</span>
              <span>Dashboard</span>
            </div>
            {isLocked && <span class="material-symbols-outlined text-xs text-gray-400">lock</span>}
          </button>
          
          <button 
            onClick={() => !isLocked && setActiveTab('menu')}
            class={`w-[calc(100%-1.5rem)] flex items-center justify-between mx-3 px-4 py-2.5 rounded-xl transition-all font-semibold text-xs ${
              isLocked && activeTab !== 'menu' ? 'opacity-50 cursor-not-allowed text-gray-400 bg-gray-100/30' :
              activeTab === 'menu' ? 'bg-[#b51c01] text-white shadow-md' : 'text-[#5b403b] hover:bg-[#ffe9e5]'
            }`}
          >
            <div class="flex items-center gap-3">
              <span class="material-symbols-outlined text-lg">menu_book</span>
              <span>Manage Menu</span>
            </div>
            {isLocked && <span class="material-symbols-outlined text-xs text-gray-400">lock</span>}
          </button>

          <button 
            onClick={() => !isLocked && setActiveTab('tables')}
            class={`w-[calc(100%-1.5rem)] flex items-center justify-between mx-3 px-4 py-2.5 rounded-xl transition-all font-semibold text-xs ${
              isLocked && activeTab !== 'tables' ? 'opacity-50 cursor-not-allowed text-gray-400 bg-gray-100/30' :
              activeTab === 'tables' ? 'bg-[#b51c01] text-white shadow-md' : 'text-[#5b403b] hover:bg-[#ffe9e5]'
            }`}
          >
            <div class="flex items-center gap-3">
              <span class="material-symbols-outlined text-lg">grid_view</span>
              <span>Table Outlets</span>
            </div>
            {isLocked && <span class="material-symbols-outlined text-xs text-gray-400">lock</span>}
          </button>

          <button 
            onClick={() => !isLocked && onSelectRole('kitchen')}
            class={`w-[calc(100%-1.5rem)] flex items-center justify-between mx-3 px-4 py-2.5 rounded-xl transition-all font-semibold text-xs ${
              isLocked ? 'opacity-50 cursor-not-allowed text-gray-400' : 'text-[#5b403b] hover:bg-[#ffe9e5]'
            }`}
          >
            <div class="flex items-center gap-3">
              <span class="material-symbols-outlined text-lg">cable_car</span>
              <span>Live Kitchen KDS</span>
            </div>
            {isLocked && <span class="material-symbols-outlined text-xs text-gray-400">lock</span>}
          </button>

          <button 
            onClick={() => setActiveTab('billing')}
            class={`w-[calc(100%-1.5rem)] flex items-center gap-3 mx-3 px-4 py-2.5 rounded-xl transition-all font-semibold text-xs ${
              activeTab === 'billing' ? 'bg-[#b51c01] text-white shadow-md' : 'text-[#5b403b] hover:bg-[#ffe9e5]'
            }`}
          >
            <span class="material-symbols-outlined text-lg">credit_card</span>
            <span>SaaS Billing</span>
          </button>
        </nav>

        {/* Manager role footer */}
        <div class="px-4 mt-auto mb-4 pt-4 border-t border-[#e4beb6]/30">
          <div class="flex items-center gap-3 bg-[#ffe2dc] rounded-2xl p-3 border border-[#e4beb6]/30">
            <div class="w-10 h-10 rounded-full bg-[#ffb4a5] text-[#b51c01] flex items-center justify-center font-bold shadow-sm">
              LM
            </div>
            <div class="min-w-0">
              <p class="font-sans font-bold text-xs text-[#271814] truncate">Le Bistro Manager</p>
              <p class="text-[10px] text-[#5b403b] font-semibold">Store Administrator</p>
            </div>
          </div>
          <button 
            onClick={onLogout}
            class="w-full mt-3 flex items-center justify-center gap-2 text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 py-2.5 rounded-xl transition-all"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Panel */}
      <main class="flex-1 md:ml-[240px] flex flex-col min-h-screen overflow-x-hidden">
        
        {/* Top App Bar */}
        <header class="bg-[#fff8f6] border-b border-[#e4beb6]/30 flex justify-between items-center px-4 md:px-6 h-16 w-full sticky top-0 z-20 shrink-0">
          <div class="flex items-center gap-3">
            <span class="material-symbols-outlined text-[#b51c01] text-2xl font-bold">restaurant_menu</span>
            <h1 class="font-display font-bold text-lg md:text-xl text-[#271814] tracking-tight">
              {activeTab === 'dashboard' && 'Dashboard Overview'}
              {activeTab === 'menu' && 'Menu Customizer & Items'}
              {activeTab === 'tables' && 'Table outlets & QR Generator'}
              {activeTab === 'billing' && 'SaaS Billing & Subscription'}
            </h1>
          </div>

          <div class="flex items-center gap-4">
            <div class="hidden sm:flex bg-[#fff0ee] rounded-full px-4 py-1.5 items-center gap-2 border border-[#e4beb6]/30">
              <Search className="h-4 w-4 text-[#5b403b]" />
              <input 
                type="text" 
                placeholder="Search database..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                class="bg-transparent border-none text-xs w-40 focus:ring-0 focus:outline-none text-[#271814]"
              />
            </div>
            
            <button class="hover:bg-[#fff0ee] p-2 rounded-full relative">
              <span class="material-symbols-outlined text-[#5b403b]">notifications</span>
              <span class="absolute top-1 right-1 w-2 h-2 bg-[#b51c01] rounded-full animate-pulse"></span>
            </button>
          </div>
        </header>

        {/* Tab Selection on Mobile */}
        <div class="flex md:hidden bg-[#fff0ee] border-b border-[#e4beb6]/20 p-2 gap-1 overflow-x-auto">
          {(['dashboard', 'menu', 'tables', 'billing'] as const).map(tab => {
            const locked = isLocked && tab !== 'billing';
            return (
              <button
                key={tab}
                onClick={() => !locked && setActiveTab(tab)}
                class={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1 shrink-0 ${
                  locked ? 'opacity-50 cursor-not-allowed text-gray-400 bg-gray-50' :
                  activeTab === tab ? 'bg-[#b51c01] text-white' : 'text-[#5b403b]'
                }`}
              >
                <span>{tab}</span>
                {locked && <span class="material-symbols-outlined text-[10px]">lock</span>}
              </button>
            );
          })}
        </div>

        {/* Dynamic content rendering */}
        <div class="p-4 md:p-6 space-y-6">
          {/* SaaS Subscription Expiry Banners */}
          {subscription && subscription.status === 'Paid' && subscription.daysRemaining > 0 && subscription.daysRemaining <= 7 && (
            <div class={`p-4 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3 border shadow-xs ${
              subscription.daysRemaining <= 1 
                ? 'bg-red-50 border-red-200 text-red-800' 
                : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}>
              <div class="flex items-center gap-3">
                <ShieldAlert className={`h-5 w-5 shrink-0 ${subscription.daysRemaining <= 1 ? 'text-red-600' : 'text-amber-600'}`} />
                <div class="text-left">
                  <p class="font-bold text-xs">
                    {subscription.daysRemaining <= 1 
                      ? 'Subscription Expiring Today!' 
                      : `Subscription Expiring in ${subscription.daysRemaining} Days`}
                  </p>
                  <p class="text-[10px] opacity-80 font-medium">
                    Please renew your subscription to prevent disruption of your manager dashboard and order services.
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setActiveTab('billing');
                  handleSelectPlan(subscription.plan);
                }}
                class={`text-[10px] font-bold px-4 py-2 rounded-lg shadow-sm transition-all cursor-pointer ${
                  subscription.daysRemaining <= 1
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-amber-600 hover:bg-amber-700 text-white'
                }`}
              >
                Renew Subscription
              </button>
            </div>
          )}

          <AnimatePresence mode="wait">
            {activeTab === 'dashboard' && (
              <motion.div 
                key="dashboard"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                class="space-y-6"
              >
                {/* Summary KPIs Row */}
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                  {/* KPI 1: Today's Revenue */}
                  <div class="bg-white shadow-[0_4px_12px_rgba(0,0,0,0.03)] rounded-2xl p-5 flex flex-col gap-2 border border-[#e4beb6]/20 hover:scale-102 transition-all duration-300">
                    <div class="flex justify-between items-start">
                      <span class="text-[#5b403b] font-sans text-xs font-bold uppercase tracking-wider">Today's Revenue</span>
                      <div class="bg-teal-50 text-teal-700 p-1.5 rounded-lg">
                        <IndianRupee className="h-4.5 w-4.5" />
                      </div>
                    </div>
                    <p class="font-display font-extrabold text-2xl text-[#b51c01]">
                      ₹{currentRevenue.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                    </p>
                    <div class="flex items-center gap-1 text-teal-600 font-bold text-[11px]">
                      <TrendingUp className="h-3.5 w-3.5" />
                      <span>+12.5% vs yesterday</span>
                    </div>
                  </div>

                  {/* KPI 2: Total Orders */}
                  <div class="bg-white shadow-[0_4px_12px_rgba(0,0,0,0.03)] rounded-2xl p-5 flex flex-col gap-2 border border-[#e4beb6]/20 hover:scale-102 transition-all duration-300">
                    <div class="flex justify-between items-start">
                      <span class="text-[#5b403b] font-sans text-xs font-bold uppercase tracking-wider">Total Orders</span>
                      <div class="bg-[#ffe9e5] text-[#b51c01] p-1.5 rounded-lg">
                        <Receipt className="h-4.5 w-4.5" />
                      </div>
                    </div>
                    <p class="font-display font-extrabold text-2xl text-[#271814]">{currentOrders}</p>
                    <div class="flex items-center gap-1 text-teal-600 font-bold text-[11px]">
                      <TrendingUp className="h-3.5 w-3.5" />
                      <span>8 new since 1h</span>
                    </div>
                  </div>

                  {/* KPI 3: Active Tables */}
                  <div class="bg-white shadow-[0_4px_12px_rgba(0,0,0,0.03)] rounded-2xl p-5 flex flex-col gap-2 border border-[#e4beb6]/20 hover:scale-102 transition-all duration-300">
                    <div class="flex justify-between items-start">
                      <span class="text-[#5b403b] font-sans text-xs font-bold uppercase tracking-wider">Active Tables</span>
                      <div class="bg-gray-100 text-[#5b403b] p-1.5 rounded-lg">
                        <Users className="h-4.5 w-4.5" />
                      </div>
                    </div>
                    <p class="font-display font-extrabold text-2xl text-[#271814]">{activeOccupancy} / {totalAvailableTables}</p>
                    <div class="w-full bg-[#fadcd6] h-1.5 rounded-full mt-1.5">
                      <div class="bg-[#b51c01] h-1.5 rounded-full transition-all duration-1000" style={{ width: `${occupancyPercentage}%` }}></div>
                    </div>
                    <span class="text-[#5b403b] text-[10px] font-semibold">Occupancy: {occupancyPercentage}%</span>
                  </div>

                  {/* KPI 4: Pending Kitchen */}
                  <div class="bg-white shadow-[0_4px_12px_rgba(0,0,0,0.03)] rounded-2xl p-5 flex flex-col gap-2 border border-[#e4beb6]/20 hover:scale-102 transition-all duration-300">
                    <div class="flex justify-between items-start">
                      <span class="text-[#5b403b] font-sans text-xs font-bold uppercase tracking-wider">Pending Kitchen</span>
                      <div class="bg-[#ffdad6] text-[#93000a] p-1.5 rounded-lg">
                        <span class="material-symbols-outlined text-[18px] font-bold">timer</span>
                      </div>
                    </div>
                    <p class="font-display font-extrabold text-2xl text-red-600">{pendingKitchenCount}</p>
                    <div class="flex items-center gap-1 text-red-600 font-bold text-[11px]">
                      <AlertCircle className="h-3.5 w-3.5" />
                      <span>Avg wait: 14 mins</span>
                    </div>
                  </div>
                </div>

                {/* Bento analytics section */}
                <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  
                  {/* Weekly Sales Revenue interactive chart */}
                  <div class="lg:col-span-2 bg-white rounded-2xl p-6 border border-[#e4beb6]/30 shadow-sm flex flex-col justify-between">
                    <div class="flex justify-between items-center mb-6">
                      <div>
                        <h3 class="font-display font-bold text-base md:text-lg text-[#271814]">Weekly Sales Revenue</h3>
                        <p class="text-[10px] text-[#5b403b] font-semibold">Interactive transaction reports</p>
                      </div>
                      <select 
                        value={timeRange}
                        onChange={(e) => setTimeRange(e.target.value as any)}
                        class="bg-[#fff0ee] border border-[#e4beb6]/40 rounded-xl text-xs font-bold px-3 py-1.5 text-[#5b403b] focus:ring-[#b51c01] focus:border-[#b51c01] cursor-pointer"
                      >
                        <option>Last 7 Days</option>
                        <option>Last 30 Days</option>
                      </select>
                    </div>

                    {/* Animated Custom Chart using pure CSS and SVGs */}
                    <div class="h-64 w-full flex items-end justify-between px-2 pt-6 border-b border-l border-[#e4beb6]/20 relative">
                      {/* Y-axis grid references */}
                      <div class="absolute left-0 right-0 top-6 border-t border-[#e4beb6]/10 text-[9px] text-[#5b403b] opacity-40 select-none pointer-events-none"></div>
                      <div class="absolute left-0 right-0 top-1/2 border-t border-[#e4beb6]/10 text-[9px] text-[#5b403b] opacity-40 select-none pointer-events-none"></div>

                      {activeChartData.map((data, index) => {
                        const maxVal = Math.max(...activeChartData.map(d => d.value));
                        const heightPercent = `${(data.value / maxVal) * 100}%`;
                        const isHovered = hoveredDay === data.day;
                        const isFridayActive = data.day === 'FRI' && timeRange === 'Last 7 Days';

                        return (
                          <div 
                            key={index} 
                            onMouseEnter={() => setHoveredDay(data.day)}
                            onMouseLeave={() => setHoveredDay(null)}
                            class="flex-1 flex flex-col items-center group relative cursor-pointer"
                          >
                            {/* Interactive Tooltip Card */}
                            <AnimatePresence>
                              {isHovered && (
                                <motion.div 
                                  initial={{ opacity: 0, y: -10, scale: 0.9 }}
                                  animate={{ opacity: 1, y: 0, scale: 1 }}
                                  exit={{ opacity: 0, y: -10, scale: 0.9 }}
                                  className="absolute bottom-full mb-2 bg-[#271814] text-white text-[10px] py-1.5 px-3 rounded-lg shadow-md z-10 text-center whitespace-nowrap"
                                >
                                  <span class="font-bold block">{data.day} Sales</span>
                                  <span class="text-amber-300 font-extrabold">₹{data.value.toLocaleString('en-IN')}</span>
                                  <span class="block text-[8px] opacity-80">{data.count} orders filled</span>
                                </motion.div>
                              )}
                            </AnimatePresence>

                            {/* Bar indicator with motion animations */}
                            <div 
                              style={{ height: heightPercent }}
                              class="w-8 sm:w-10 rounded-t-lg transition-all duration-700 relative overflow-hidden"
                            >
                              <div 
                                className={`absolute inset-0 transition-colors ${
                                  isFridayActive 
                                    ? 'bg-[#b51c01]' 
                                    : isHovered 
                                    ? 'bg-[#d9371b]' 
                                    : 'bg-[#ffdad3]'
                                }`}
                              ></div>
                              {/* Interactive dynamic sheen shine */}
                              {isFridayActive && (
                                <div class="absolute inset-0 bg-gradient-to-t from-transparent via-white/20 to-transparent animate-pulse"></div>
                              )}
                            </div>

                            <span class={`text-[9px] mt-3 font-bold tracking-wider ${isFridayActive ? 'text-[#b51c01] font-extrabold' : 'text-[#5b403b]'}`}>
                              {data.day}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Popular Dishes right panel */}
                  <div class="bg-white rounded-2xl p-6 border border-[#e4beb6]/30 shadow-sm flex flex-col">
                    <h3 class="font-display font-bold text-base md:text-lg text-[#271814] mb-6">Top Sellers</h3>
                    <div class="space-y-4 flex-grow">
                      {[
                        { name: 'Truffle Burger', pct: 92, color: 'bg-[#b51c01]', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAQ62wCwfyoeAJLPMaio2A8hc5T6Gu6sQ9RjdaKvLvxbBbkua9dLkoZVXoQFrhlROFp0pG89oBmDar29OUk1Vv3KmWhvfzi7jkPYSriDIzK5N9iu2hFll44MWy8Eg2dKcDguPMAQfATXdT9ReRCZQGdVhFe1xqYFnT4rIx-g8iC-GA6sxG_2BGbvhpDR-MzC4W8_C77yylS2FPykol4Ru2-SLUFNveyobOTwWhlUdoL16adPrpYRJhKa8QQm_a9P6YcNtjTAY_4ZSeq' },
                        { name: 'Mushroom Risotto', pct: 78, color: 'bg-[#007f9b]', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuC7OJPzYhfpb5E-WQ26nzSIbgYA93BGL7LjqfLHk8iEPXz58Tyaa4txvzoyGg44n-r9vhmmqufLDQH5a8kHdImQH8bp1_ERuKnUI34ACvJsgC8q8N5znvE_2EBrHlke8I7RxqdQg-zeYnnezpnOxmbYPGZEkqb8mu0yKbsQ3NoOJbCN6Q1uu3o-QQEOzvIIOyNR-GgC9fplncBTktMXpdjGd48n67jsAJ0l7ARRRNQvjFGYCqfTz2dyewWvAw3zHH0pBATFGw9IEoVB' },
                        { name: 'Lava Cake', pct: 65, color: 'bg-amber-600', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCNZV0eFEOpki1rig0_FRfAokXxgrxPLEL9cO79hkQiyUYObmMepWn1cNMeJlSrh3YJ_vFhxAhPl46Ar5OGbvlMOsCDZKmjFsBZwLolVy3K3hjKmjVn8qCnlz6LOwiVZwx8wHZZmHcaNDxlbBBcYEHD7sLV815zhcYVuqtZJv-U75go_I3mE-ez_tPU8-o_5v1-02TXR4DsdN75Fjdh1OZJZNhvkzahV_fn7gSY5l1vbDbKsfVK-ZUOJUa_Bxn43Rklpzpv11L0KjyF' }
                      ].map((dish, i) => (
                        <div key={i} class="flex items-center gap-3">
                          <div class="w-10 h-10 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                            <img src={dish.img} alt={dish.name} class="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          </div>
                          <div class="flex-grow">
                            <div class="flex justify-between items-center text-xs">
                              <span class="font-bold text-[#271814]">{dish.name}</span>
                              <span class="font-extrabold text-[#b51c01]">{dish.pct}%</span>
                            </div>
                            <div class="w-full bg-[#fadcd6]/40 h-2 rounded-full mt-1 relative">
                              <div className={`h-2 rounded-full ${dish.color}`} style={{ width: `${dish.pct}%` }}></div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                    <button 
                      onClick={() => setActiveTab('menu')}
                      class="mt-6 w-full py-2.5 rounded-xl border border-[#b51c01] text-[#b51c01] font-bold text-xs uppercase tracking-wider hover:bg-[#b51c01] hover:text-white transition-colors"
                    >
                      Configure Dishes
                    </button>
                  </div>
                </div>

                {/* Bottom section grid (live tables and activities) */}
                <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  
                  {/* Live Activities feed table */}
                  <div class="lg:col-span-2 bg-white rounded-2xl p-6 border border-[#e4beb6]/30 shadow-sm">
                    <div class="flex justify-between items-center mb-4">
                      <div>
                        <h3 class="font-display font-bold text-base text-[#271814]">Recent Guest Orders</h3>
                        <p class="text-[10px] text-[#5b403b] font-semibold">Active guest transaction streams</p>
                      </div>
                      <span class="flex items-center gap-1.5 text-[#b51c01] text-[10px] font-extrabold animate-pulse uppercase tracking-wider">
                        <span class="w-2 h-2 bg-[#b51c01] rounded-full"></span>
                        Live updates active
                      </span>
                    </div>

                    <div class="overflow-x-auto">
                      <table class="w-full text-left border-collapse">
                        <thead class="bg-[#fff0ee] text-[#5b403b] font-sans text-[10px] uppercase font-bold tracking-wider">
                          <tr>
                            <th class="px-3 py-2.5">Order ID</th>
                            <th class="px-3 py-2.5">Table</th>
                            <th class="px-3 py-2.5">Items Count</th>
                            <th class="px-3 py-2.5">Total Paid</th>
                            <th class="px-3 py-2.5">Status</th>
                            <th class="px-3 py-2.5 text-right">Time</th>
                          </tr>
                        </thead>
                        <tbody class="text-xs font-semibold">
                          {orders.slice().reverse().map((order) => (
                            <tr 
                              key={order.id}
                              onClick={() => setSelectedActivityOrder(order)}
                              class="border-b border-[#e4beb6]/10 hover:bg-[#fff0ee]/50 transition-colors cursor-pointer"
                            >
                              <td class="px-3 py-3 text-[#b51c01] font-bold">#{order.orderNumber}</td>
                              <td class="px-3 py-3 text-gray-700">Table {order.tableNumber}</td>
                              <td class="px-3 py-3 text-gray-500">
                                {order.items.reduce((sum, item) => sum + item.quantity, 0)} items
                              </td>
                              <td class="px-3 py-3 text-[#271814] font-bold">₹{order.total.toFixed(0)}</td>
                              <td class="px-3 py-3">
                                <span class={`px-2 py-0.5 rounded text-[9px] font-extrabold ${
                                  order.status === 'received' ? 'bg-[#ffdad6] text-[#93000a]' : 
                                  order.status === 'preparing' ? 'bg-amber-100 text-amber-800' : 
                                  order.status === 'ready' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-700'
                                }`}>
                                  {order.status.toUpperCase()}
                                </span>
                              </td>
                              <td class="px-3 py-3 text-right text-[#5b403b] opacity-85">Just now</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Table occupancy grid map */}
                  <div class="bg-[#fff0ee]/50 border border-[#e4beb6]/30 rounded-2xl p-6 flex flex-col justify-between">
                    <div>
                      <h3 class="font-display font-bold text-base text-[#271814]">Table Occupancy</h3>
                      <p class="text-[10px] text-[#5b403b] font-semibold mb-4">Live fast table status</p>
                    </div>

                    <div class="grid grid-cols-4 gap-2">
                      {tables.map((table) => {
                        const bgClass = getTableBg(table.status);
                        const icon = getTableIcon(table.status);

                        return (
                          <div 
                            key={table.id}
                            onClick={() => onToggleTableStatus(table.id)}
                            className={`aspect-square rounded-xl flex flex-col items-center justify-center cursor-pointer shadow-sm transition-all duration-300 hover:scale-105 active:scale-95 ${bgClass}`}
                          >
                            <span class="text-[9px] font-bold tracking-wider">{table.name}</span>
                            <div class="mt-1">{icon}</div>
                            <span class="text-[8px] font-semibold opacity-75 mt-0.5">{table.capacity} pax</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'menu' && (
              <motion.div 
                key="menu"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                class="space-y-6"
              >
                <div class="flex justify-between items-center bg-white p-6 rounded-2xl border border-[#e4beb6]/20 shadow-sm">
                  <div>
                    <h2 class="font-display font-bold text-lg text-[#271814]">Menu Catalog</h2>
                    <p class="text-xs text-gray-500">Add, edit, or remove dishes in your restaurant outlet catalog</p>
                  </div>
                  <button 
                    onClick={() => {
                      setEditingDish(null);
                      setDishName('');
                      setDishDescription('');
                      setDishPrice(299);
                      setDishIsVeg(true);
                      setDishIsBestseller(false);
                      setShowAddDishModal(true);
                    }}
                    class="bg-[#b51c01] hover:bg-[#d9371b] text-white font-bold text-xs px-4 py-2 rounded-full flex items-center gap-1.5 shadow-md"
                  >
                    <Plus className="h-4 w-4" /> Add New Dish
                  </button>
                </div>

                {/* Grid list of dishes */}
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {dishes.map(dish => (
                    <div key={dish.id} class="bg-white rounded-2xl overflow-hidden border border-[#e4beb6]/30 shadow-sm flex flex-col justify-between">
                      <div>
                        <div class="h-40 bg-gray-100 relative">
                          <img src={dish.image} alt={dish.name} class="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          <span class="absolute top-3 left-3 bg-white/95 backdrop-blur-sm px-2.5 py-0.5 rounded-full text-[10px] font-bold text-[#b51c01] shadow-xs">
                            {dish.category}
                          </span>
                          <span class={`absolute top-3 right-3 w-6 h-6 rounded-full border bg-white flex items-center justify-center ${dish.isVeg ? 'border-green-600' : 'border-red-600'}`}>
                            <span class={`w-2.5 h-2.5 rounded-full ${dish.isVeg ? 'bg-green-600' : 'bg-red-600'}`}></span>
                          </span>
                        </div>
                        <div class="p-4">
                          <div class="flex justify-between items-start gap-1">
                            <h4 class="font-sans font-bold text-sm text-[#271814]">{dish.name}</h4>
                            <span class="font-display font-bold text-base text-[#b51c01]">₹{dish.price}</span>
                          </div>
                          <p class="text-xs text-[#5b403b] mt-1 line-clamp-2">{dish.description}</p>
                          {dish.isBestseller && (
                            <span class="inline-block mt-2 bg-amber-100 text-amber-800 text-[9px] font-extrabold px-2 py-0.5 rounded uppercase">
                              Best Seller
                            </span>
                          )}
                        </div>
                      </div>

                      <div class="p-3 border-t border-[#e4beb6]/20 bg-[#fff8f6]/50 flex gap-2 justify-end">
                        <button 
                          onClick={() => handleEditDishClick(dish)}
                          class="p-1.5 rounded-full bg-white border border-[#e4beb6]/30 text-gray-700 hover:text-[#b51c01] transition-colors"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button 
                          onClick={() => handleDeleteDishClick(dish.id)}
                          class="p-1.5 rounded-full bg-white border border-[#e4beb6]/30 text-red-500 hover:text-red-700 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {activeTab === 'tables' && (
              <motion.div 
                key="tables"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                class="space-y-6"
              >
                <div class="flex justify-between items-center bg-white p-6 rounded-2xl border border-[#e4beb6]/20 shadow-sm">
                  <div>
                    <h2 class="font-display font-bold text-lg text-[#271814]">Table Layout Outlets</h2>
                    <p class="text-xs text-gray-500">Configure outlet table capacities, active status &amp; print QR codes</p>
                  </div>
                  <button 
                    onClick={() => setShowAddTableModal(true)}
                    class="bg-[#b51c01] hover:bg-[#d9371b] text-white font-bold text-xs px-4 py-2 rounded-full flex items-center gap-1.5 shadow-md"
                  >
                    <Plus className="h-4 w-4" /> Add Table
                  </button>
                </div>

                <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Table lists */}
                  <div class="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {tables.map(table => {
                      const bgClass = getTableBg(table.status);
                      const isSelected = selectedTableForQr?.id === table.id;

                      return (
                        <div 
                          key={table.id}
                          onClick={() => setSelectedTableForQr(table)}
                          class={`p-5 rounded-2xl border flex flex-col justify-between transition-all cursor-pointer ${
                            isSelected ? 'ring-4 ring-[#b51c01]/30 border-[#b51c01]' : 'border-[#e4beb6]/30'
                          } bg-white hover:shadow-md`}
                        >
                          <div>
                            <div class="flex justify-between items-center">
                              <span class="text-sm font-extrabold text-[#271814]">{table.name}</span>
                              <span class={`w-2.5 h-2.5 rounded-full ${
                                table.status === 'available' ? 'bg-green-500' : 'bg-red-500'
                              }`}></span>
                            </div>
                            <p class="text-xs text-gray-400 mt-0.5">Capacity: {table.capacity} Pax</p>
                          </div>

                          <div class="mt-4 flex justify-between items-center pt-3 border-t border-[#e4beb6]/10 text-xs">
                            <span class="font-bold text-[#b51c01] flex items-center gap-1">
                              <QrCode className="h-4 w-4" /> QR Code ready
                            </span>
                            <div class="flex gap-1">
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (confirm("Delete this table?")) onDeleteTable(table.id);
                                }}
                                class="p-1 text-red-500 hover:bg-red-50 rounded"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* QR code generator panel */}
                  <div class="bg-[#fff0ee]/50 rounded-2xl border border-[#e4beb6]/30 p-6 flex flex-col items-center justify-center text-center">
                    {selectedTableForQr ? (
                      <div class="space-y-4 w-full">
                        <h4 class="font-display font-extrabold text-base text-[#271814]">Table QR Tent Card</h4>
                        <p class="text-xs text-gray-500">Table: {selectedTableForQr.name} ({selectedTableForQr.capacity} pax)</p>

                        <div class="bg-white p-4 rounded-2xl inline-block border-2 border-[#b51c01] shadow-xs">
                          <img 
                            src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(getQrUrl(selectedTableForQr.name))}`}
                            alt="Table QR"
                            class="w-40 h-40"
                          />
                        </div>

                        <p class="text-[10px] text-gray-500 font-mono break-all bg-white p-2 rounded border border-[#e4beb6]/20">
                          {getQrUrl(selectedTableForQr.name)}
                        </p>

                        <div class="flex gap-2">
                          <button 
                            onClick={() => handleDownloadQr(selectedTableForQr.name)}
                            class="flex-1 bg-white border border-[#b51c01] text-[#b51c01] py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-[#ffe9e5] transition-colors"
                          >
                            <Download className="h-4 w-4" /> Download QR
                          </button>
                          <button 
                            onClick={() => handlePrintQr(selectedTableForQr.name)}
                            class="flex-1 bg-[#b51c01] hover:bg-[#d9371b] text-white py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-colors"
                          >
                            <Printer className="h-4 w-4" /> Print Tent
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div class="py-12 space-y-2">
                        <QrCode className="h-12 w-12 text-[#b51c01] opacity-50 mx-auto" />
                        <h4 class="font-display font-bold text-sm text-[#271814]">QR Generator</h4>
                        <p class="text-xs text-gray-500 max-w-[200px] mx-auto">Select any table outlet card to preview, download, or print its QR tent placard</p>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'billing' && (
              <motion.div
                key="billing"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                class="space-y-6"
              >
                {/* 1. Status Notice if Inactive / Pending / Under Verification / Rejected */}
                {subscription && subscription.status !== 'Paid' && (
                  <div class={`p-4 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm text-left ${
                    subscription.status === 'Under Verification' 
                      ? 'bg-amber-50 border-amber-200 text-amber-800' 
                      : subscription.status === 'Rejected'
                        ? 'bg-red-50 border-red-200 text-red-800'
                        : 'bg-orange-50 border-orange-200 text-orange-800'
                  }`}>
                    <div class="flex items-start gap-3">
                      <ShieldAlert className={`h-6 w-6 shrink-0 mt-0.5 ${
                        subscription.status === 'Under Verification' ? 'text-amber-600' :
                        subscription.status === 'Rejected' ? 'text-red-600' : 'text-orange-600'
                      }`} />
                      <div class="text-left">
                        <h4 class="font-display font-bold text-sm">
                          {subscription.status === 'Under Verification' && 'Payment Under Verification'}
                          {subscription.status === 'Rejected' && 'Payment Rejected'}
                          {subscription.status === 'Pending' && 'Subscription Required'}
                        </h4>
                        <p class="text-xs opacity-90 font-medium max-w-2xl mt-1">
                          {subscription.status === 'Under Verification' && 'Your payment of ₹' + subscription.amount.toLocaleString('en-IN') + ' for ' + subscription.plan + ' plan is undergoing review. Access to other dashboard services remains locked until approved by the Super Admin.'}
                          {subscription.status === 'Rejected' && 'Your previous payment details were rejected by the Super Admin. Please re-verify your transaction or select another plan to pay now.'}
                          {subscription.status === 'Pending' && 'You do not have an active subscription for ' + subscription.restaurantName + '. Please purchase a SaaS plan below to unlock your Store Administrator features and live kitchen order services.'}
                        </p>
                      </div>
                    </div>
                    {subscription.status === 'Under Verification' && (
                      <div class="bg-amber-100 text-amber-800 text-[10px] font-bold px-3 py-1.5 rounded-full w-max shrink-0 uppercase tracking-wider animate-pulse">
                        Verifying Proof...
                      </div>
                    )}
                  </div>
                )}

                {/* 2. Billing Main Content Switch */}
                {!isLocked && subscription ? (
                  // ACTIVE SAAS MANAGER BILLING PANEL
                  <div class="space-y-6">
                    {/* Active Subscription Summary Grid */}
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div class="bg-white rounded-2xl p-6 border border-[#e4beb6]/30 shadow-sm text-left">
                        <div class="flex justify-between items-start mb-4">
                          <span class="bg-green-50 text-green-700 px-2.5 py-1 rounded-full text-[9px] font-extrabold flex items-center gap-1 w-max">
                            <span class="w-1.5 h-1.5 bg-green-500 rounded-full"></span> ACTIVE PLAN
                          </span>
                          <CreditCard className="h-5 w-5 text-gray-400" />
                        </div>
                        <h3 class="font-display font-bold text-2xl text-[#271814]">{subscription.plan}</h3>
                        <p class="text-xs text-gray-500 mt-1 font-semibold">{subscription.billing} recurring model</p>
                        <div class="mt-4 pt-4 border-t border-gray-100 flex justify-between items-center">
                          <span class="text-xs text-gray-500 font-bold">Billing Amount</span>
                          <span class="text-sm font-extrabold text-[#b51c01]">₹{subscription.amount.toLocaleString('en-IN')}</span>
                        </div>
                      </div>

                      <div class="bg-white rounded-2xl p-6 border border-[#e4beb6]/30 shadow-sm text-left">
                        <span class="text-gray-400 text-[10px] uppercase font-bold">RENEWAL SCHEDULE</span>
                        <h3 class="font-display font-bold text-lg text-[#271814] mt-3">
                          {subscription.expiryDate || 'N/A'}
                        </h3>
                        <p class="text-xs text-gray-500 mt-1 font-semibold">Active since {subscription.startDate || 'N/A'}</p>
                        <div class="mt-4 pt-4 border-t border-gray-100 flex justify-between items-center">
                          <span class="text-xs text-gray-500 font-bold">Time Left</span>
                          <span class={`text-xs font-extrabold ${subscription.daysRemaining <= 7 ? 'text-red-600' : 'text-green-600'}`}>
                            {subscription.daysRemaining} days remaining
                          </span>
                        </div>
                      </div>

                      <div class="bg-white rounded-2xl p-6 border border-[#e4beb6]/30 shadow-sm text-left flex flex-col justify-between">
                        <div>
                          <span class="text-gray-400 text-[10px] uppercase font-bold">EXTEND OR UPGRADE</span>
                          <p class="text-xs text-gray-500 mt-2 font-semibold">Switch plans or prolong your current active billing cycle in real-time</p>
                        </div>
                        <div class="mt-4 pt-4 border-t border-gray-100 flex gap-3">
                          <button
                            onClick={() => {
                              setSelectedPlanForPay(subscription.plan);
                              handleSelectPlan(subscription.plan);
                            }}
                            class="flex-1 bg-white border border-[#b51c01] text-[#b51c01] text-xs font-bold py-2 rounded-xl text-center hover:bg-[#ffe9e5] transition-colors cursor-pointer"
                          >
                            Renew Cycle
                          </button>
                          <button
                            onClick={() => {
                              const el = document.getElementById('plan-selector-section');
                              el?.scrollIntoView({ behavior: 'smooth' });
                            }}
                            class="flex-1 bg-[#b51c01] text-white text-xs font-bold py-2 rounded-xl text-center hover:bg-[#d9371b] shadow-sm transition-colors cursor-pointer"
                          >
                            Change Plan
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Active Plan Selector (Change/Upgrade) */}
                    <div id="plan-selector-section" class="bg-white rounded-2xl p-6 border border-[#e4beb6]/30 shadow-sm text-left">
                      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                        <div>
                          <h3 class="font-display font-bold text-base text-[#271814]">Upgrade or Switch Plans</h3>
                          <p class="text-xs text-gray-400">Select any plan to instantly generate renewal or upgrade invoices</p>
                        </div>
                        {/* Billing cycle toggle */}
                        <div class="bg-[#fff0ee] p-1 rounded-xl flex gap-1 w-max">
                          <button
                            onClick={() => setSelectedBillingCycle('Monthly')}
                            class={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              selectedBillingCycle === 'Monthly' ? 'bg-[#b51c01] text-white shadow-xs' : 'text-[#5b403b] hover:bg-[#ffe2dc]'
                            }`}
                          >
                            Monthly
                          </button>
                          <button
                            onClick={() => setSelectedBillingCycle('Yearly')}
                            class={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              selectedBillingCycle === 'Yearly' ? 'bg-[#b51c01] text-white shadow-xs' : 'text-[#5b403b] hover:bg-[#ffe2dc]'
                            }`}
                          >
                            Yearly (Save ~20%)
                          </button>
                        </div>
                      </div>

                      {/* Side-by-side plan selection */}
                      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Plan 1: Starter */}
                        <div class={`rounded-2xl p-5 border flex flex-col justify-between h-full text-left ${
                          subscription.plan === 'Starter' ? 'border-[#b51c01] bg-[#fffcfb]' : 'border-gray-100 bg-white'
                        }`}>
                          <div>
                            <div class="flex justify-between items-center mb-3">
                              <h4 class="font-display font-bold text-base text-[#271814]">Starter Plan</h4>
                              {subscription.plan === 'Starter' && (
                                <span class="bg-amber-100 text-amber-800 text-[9px] font-extrabold px-2 py-0.5 rounded-full">Current</span>
                              )}
                            </div>
                            <p class="text-xs text-gray-500 font-medium mb-4">Perfect for smaller cafes, diners, and fast food trucks.</p>
                            <div class="mb-4">
                              <span class="text-2xl font-extrabold text-[#b51c01]">₹{selectedBillingCycle === 'Yearly' ? '9,999' : '999'}</span>
                              <span class="text-xs text-gray-500 font-semibold"> / {selectedBillingCycle === 'Yearly' ? 'year' : 'month'}</span>
                            </div>
                            <ul class="space-y-2 text-xs font-semibold text-gray-600 mb-6 border-t border-gray-50 pt-4">
                              <li class="flex items-center gap-2">
                                <span class="material-symbols-outlined text-[#b51c01] text-xs font-bold">check_circle</span>
                                <span>Up to 5 dine-in tables</span>
                              </li>
                              <li class="flex items-center gap-2">
                                <span class="material-symbols-outlined text-[#b51c01] text-xs font-bold">check_circle</span>
                                <span>Customer self-ordering QR</span>
                              </li>
                              <li class="flex items-center gap-2">
                                <span class="material-symbols-outlined text-[#b51c01] text-xs font-bold">check_circle</span>
                                <span>Standard digital KDS routing</span>
                              </li>
                            </ul>
                          </div>
                          <button
                            onClick={() => handleSelectPlan('Starter')}
                            class="w-full bg-[#ffe9e5] hover:bg-[#ffd9d2] text-[#b51c01] text-xs font-bold py-2.5 rounded-xl text-center shadow-xs transition-colors cursor-pointer"
                          >
                            {subscription.plan === 'Starter' ? 'Renew Plan' : 'Switch Plan'}
                          </button>
                        </div>

                        {/* Plan 2: Professional */}
                        <div class={`rounded-2xl p-5 border flex flex-col justify-between h-full text-left relative overflow-hidden ${
                          subscription.plan === 'Professional' ? 'border-[#b51c01] bg-[#fffcfb]' : 'border-gray-100 bg-white'
                        }`}>
                          {subscription.plan !== 'Professional' && (
                            <div class="absolute top-0 right-0 bg-[#b51c01] text-white text-[9px] font-extrabold uppercase px-3 py-1 rounded-bl-xl tracking-wider">
                              POPULAR
                            </div>
                          )}
                          <div>
                            <div class="flex justify-between items-center mb-3">
                              <h4 class="font-display font-bold text-base text-[#271814]">Professional</h4>
                              {subscription.plan === 'Professional' && (
                                <span class="bg-amber-100 text-amber-800 text-[9px] font-extrabold px-2 py-0.5 rounded-full">Current</span>
                              )}
                            </div>
                            <p class="text-xs text-gray-500 font-medium mb-4">Best for mid-sized restaurants & high volume bars.</p>
                            <div class="mb-4">
                              <span class="text-2xl font-extrabold text-[#b51c01]">₹{selectedBillingCycle === 'Yearly' ? '19,999' : '1,999'}</span>
                              <span class="text-xs text-gray-500 font-semibold"> / {selectedBillingCycle === 'Yearly' ? 'year' : 'month'}</span>
                            </div>
                            <ul class="space-y-2 text-xs font-semibold text-gray-600 mb-6 border-t border-gray-50 pt-4">
                              <li class="flex items-center gap-2">
                                <span class="material-symbols-outlined text-[#b51c01] text-xs font-bold">check_circle</span>
                                <span>Up to 20 tables & dining rooms</span>
                              </li>
                              <li class="flex items-center gap-2">
                                <span class="material-symbols-outlined text-[#b51c01] text-xs font-bold">check_circle</span>
                                <span>Fast-fill digital catalog</span>
                              </li>
                              <li class="flex items-center gap-2">
                                <span class="material-symbols-outlined text-[#b51c01] text-xs font-bold">check_circle</span>
                                <span>Advanced sales dashboard analytics</span>
                              </li>
                            </ul>
                          </div>
                          <button
                            onClick={() => handleSelectPlan('Professional')}
                            class="w-full bg-[#b51c01] hover:bg-[#d9371b] text-white text-xs font-bold py-2.5 rounded-xl text-center shadow-xs transition-colors cursor-pointer"
                          >
                            {subscription.plan === 'Professional' ? 'Renew Plan' : 'Switch Plan'}
                          </button>
                        </div>

                        {/* Plan 3: Enterprise */}
                        <div class={`rounded-2xl p-5 border flex flex-col justify-between h-full text-left ${
                          subscription.plan === 'Enterprise' ? 'border-[#b51c01] bg-[#fffcfb]' : 'border-gray-100 bg-white'
                        }`}>
                          <div>
                            <div class="flex justify-between items-center mb-3">
                              <h4 class="font-display font-bold text-base text-[#271814]">Enterprise</h4>
                              {subscription.plan === 'Enterprise' && (
                                <span class="bg-amber-100 text-amber-800 text-[9px] font-extrabold px-2 py-0.5 rounded-full">Current</span>
                              )}
                            </div>
                            <p class="text-xs text-gray-500 font-medium mb-4">Perfect for high-density multi-outlet luxury chains.</p>
                            <div class="mb-4">
                              <span class="text-2xl font-extrabold text-[#b51c01]">₹{selectedBillingCycle === 'Yearly' ? '39,999' : '3,999'}</span>
                              <span class="text-xs text-gray-500 font-semibold"> / {selectedBillingCycle === 'Yearly' ? 'year' : 'month'}</span>
                            </div>
                            <ul class="space-y-2 text-xs font-semibold text-gray-600 mb-6 border-t border-gray-50 pt-4">
                              <li class="flex items-center gap-2">
                                <span class="material-symbols-outlined text-[#b51c01] text-xs font-bold">check_circle</span>
                                <span>Unlimited dining table outlets</span>
                              </li>
                              <li class="flex items-center gap-2">
                                <span class="material-symbols-outlined text-[#b51c01] text-xs font-bold">check_circle</span>
                                <span>Multi-terminal sync & priority streams</span>
                              </li>
                              <li class="flex items-center gap-2">
                                <span class="material-symbols-outlined text-[#b51c01] text-xs font-bold">check_circle</span>
                                <span>24/7 account manager support</span>
                              </li>
                            </ul>
                          </div>
                          <button
                            onClick={() => handleSelectPlan('Enterprise')}
                            class="w-full bg-[#ffe9e5] hover:bg-[#ffd9d2] text-[#b51c01] text-xs font-bold py-2.5 rounded-xl text-center shadow-xs transition-colors cursor-pointer"
                          >
                            {subscription.plan === 'Enterprise' ? 'Renew Plan' : 'Switch Plan'}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Invoice History & Download Receipts list */}
                    <div class="bg-white rounded-2xl p-6 border border-[#e4beb6]/30 shadow-sm text-left">
                      <h3 class="font-display font-bold text-base text-[#271814] mb-1">Invoice Archive</h3>
                      <p class="text-xs text-gray-400 mb-6">Generated invoices, status records, and download receipts</p>
                      <div class="overflow-x-auto">
                        <table class="w-full text-left border-collapse">
                          <thead class="bg-[#fff0ee] text-[#5b403b] text-[10px] uppercase font-bold">
                            <tr>
                              <th class="px-4 py-3">Invoice ID</th>
                              <th class="px-4 py-3">Plan</th>
                              <th class="px-4 py-3">Billing Mode</th>
                              <th class="px-4 py-3">Amount</th>
                              <th class="px-4 py-3">Invoice Date</th>
                              <th class="px-4 py-3">Current Status</th>
                              <th class="px-4 py-3 text-right">Receipts</th>
                            </tr>
                          </thead>
                          <tbody class="text-xs font-semibold">
                            {invoices.length === 0 ? (
                              <tr>
                                <td colSpan={7} class="px-4 py-6 text-center text-gray-400 italic">No billing history found.</td>
                              </tr>
                            ) : (
                              invoices.map((inv) => (
                                <tr key={inv.id} class="border-b border-[#e4beb6]/10 hover:bg-[#fff8f6]/50 transition-colors">
                                  <td class="px-4 py-4 text-[#271814] font-bold">{inv.id}</td>
                                  <td class="px-4 py-4 text-gray-600">{inv.plan}</td>
                                  <td class="px-4 py-4 text-gray-500">{inv.billing}</td>
                                  <td class="px-4 py-4 text-[#b51c01] font-extrabold">₹{inv.amount.toLocaleString('en-IN')}</td>
                                  <td class="px-4 py-4 text-gray-500">{inv.date}</td>
                                  <td class="px-4 py-4">
                                    <span class={`px-2 py-0.5 rounded text-[9px] font-extrabold ${
                                      inv.status === 'Paid' ? 'bg-green-50 text-green-700' :
                                      inv.status === 'Under Verification' ? 'bg-amber-50 text-amber-700' :
                                      inv.status === 'Rejected' ? 'bg-red-50 text-red-700' : 'bg-orange-50 text-orange-700'
                                    }`}>
                                      {inv.status}
                                    </span>
                                  </td>
                                  <td class="px-4 py-4 text-right">
                                    <button
                                      onClick={() => setShowInvoiceDetail(inv)}
                                      class="text-[#b51c01] hover:text-[#d9371b] hover:underline flex items-center gap-1 ml-auto text-[11px] font-bold cursor-pointer"
                                    >
                                      <Download class="h-3.5 w-3.5" /> Receipt
                                    </button>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                ) : (
                  // INACTIVE SAAS SUBSCRIPTION REQUIRED PAGE
                  <div class="bg-white rounded-3xl p-8 border border-[#e4beb6]/30 shadow-sm text-center max-w-4xl mx-auto space-y-8">
                    <div class="space-y-3">
                      <div class="w-16 h-16 bg-[#fff0ee] text-[#b51c01] rounded-full flex items-center justify-center mx-auto shadow-sm">
                        <span class="material-symbols-outlined text-3xl font-bold">lock</span>
                      </div>
                      <h2 class="font-display font-extrabold text-xl md:text-2xl text-[#271814] tracking-tight">
                        Manager Dashboard Locked
                      </h2>
                      <p class="text-xs text-gray-500 max-w-xl mx-auto font-medium leading-relaxed">
                        An active SaaS subscription is required to access your GourmetSync Store Administrator panels. Please select a plan below and pay via UPI QR code to instantly submit proof and unlock your systems.
                      </p>
                    </div>

                    {/* Cycle selection toggle */}
                    <div class="bg-[#fff0ee] p-1 rounded-xl flex gap-1 w-max mx-auto">
                      <button
                        onClick={() => setSelectedBillingCycle('Monthly')}
                        class={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          selectedBillingCycle === 'Monthly' ? 'bg-[#b51c01] text-white shadow-xs' : 'text-[#5b403b] hover:bg-[#ffe2dc]'
                        }`}
                      >
                        Monthly
                      </button>
                      <button
                        onClick={() => setSelectedBillingCycle('Yearly')}
                        class={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          selectedBillingCycle === 'Yearly' ? 'bg-[#b51c01] text-white shadow-xs' : 'text-[#5b403b] hover:bg-[#ffe2dc]'
                        }`}
                      >
                        Yearly (Save ~20%)
                      </button>
                    </div>

                    {/* Three Plans Display */}
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
                      {/* Plan 1: Starter */}
                      <div class="bg-white border border-[#e4beb6]/20 rounded-2xl p-6 flex flex-col justify-between h-full shadow-xs hover:border-[#b51c01] transition-all text-left">
                        <div>
                          <h3 class="font-display font-bold text-base text-[#271814] mb-1">Starter</h3>
                          <p class="text-[11px] text-gray-400 font-medium mb-4">Great for small cafes, kiosks, and food trucks.</p>
                          <div class="mb-4">
                            <span class="text-2xl font-extrabold text-[#b51c01]">₹{selectedBillingCycle === 'Yearly' ? '9,999' : '999'}</span>
                            <span class="text-xs text-gray-400 font-semibold"> / {selectedBillingCycle === 'Yearly' ? 'year' : 'month'}</span>
                          </div>
                          <ul class="space-y-2 text-xs font-semibold text-[#5b403b] mb-6 border-t border-gray-50 pt-4 text-left">
                            <li class="flex items-center gap-2">
                              <span class="material-symbols-outlined text-[#b51c01] text-xs font-bold">check_circle</span>
                              <span>Up to 5 dine-in tables</span>
                            </li>
                            <li class="flex items-center gap-2">
                              <span class="material-symbols-outlined text-[#b51c01] text-xs font-bold">check_circle</span>
                              <span>Customer self-ordering QR</span>
                            </li>
                            <li class="flex items-center gap-2">
                              <span class="material-symbols-outlined text-[#b51c01] text-xs font-bold">check_circle</span>
                              <span>Standard digital KDS routing</span>
                            </li>
                          </ul>
                        </div>
                        <button
                          onClick={() => handleSelectPlan('Starter')}
                          disabled={subscription?.status === 'Under Verification'}
                          class={`w-full text-center text-xs font-bold py-3 rounded-xl transition-all cursor-pointer shadow-xs ${
                            subscription?.status === 'Under Verification' 
                              ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                              : 'bg-[#b51c01] hover:bg-[#d9371b] text-white'
                          }`}
                        >
                          {subscription?.status === 'Under Verification' ? 'Under Review' : 'Select Plan & Pay'}
                        </button>
                      </div>

                      {/* Plan 2: Professional */}
                      <div class="bg-white border border-[#b51c01] rounded-2xl p-6 flex flex-col justify-between h-full shadow-md relative overflow-hidden text-left">
                        <div class="absolute top-0 right-0 bg-[#b51c01] text-white text-[9px] font-extrabold uppercase px-3 py-1 rounded-bl-xl tracking-wider">
                          POPULAR
                        </div>
                        <div>
                          <h3 class="font-display font-bold text-base text-[#271814] mb-1">Professional</h3>
                          <p class="text-[11px] text-gray-400 font-medium mb-4">Best for busy bistros & high-density restaurants.</p>
                          <div class="mb-4">
                            <span class="text-2xl font-extrabold text-[#b51c01]">₹{selectedBillingCycle === 'Yearly' ? '19,999' : '1,999'}</span>
                            <span class="text-xs text-gray-400 font-semibold"> / {selectedBillingCycle === 'Yearly' ? 'year' : 'month'}</span>
                          </div>
                          <ul class="space-y-2 text-xs font-semibold text-[#5b403b] mb-6 border-t border-gray-50 pt-4 text-left">
                            <li class="flex items-center gap-2">
                              <span class="material-symbols-outlined text-[#b51c01] text-xs font-bold">check_circle</span>
                              <span>Up to 20 tables & dining rooms</span>
                            </li>
                            <li class="flex items-center gap-2">
                              <span class="material-symbols-outlined text-[#b51c01] text-xs font-bold">check_circle</span>
                              <span>Fast-fill digital catalog</span>
                            </li>
                            <li class="flex items-center gap-2">
                              <span class="material-symbols-outlined text-[#b51c01] text-xs font-bold">check_circle</span>
                              <span>Advanced sales dashboard analytics</span>
                            </li>
                          </ul>
                        </div>
                        <button
                          onClick={() => handleSelectPlan('Professional')}
                          disabled={subscription?.status === 'Under Verification'}
                          class={`w-full text-center text-xs font-bold py-3 rounded-xl transition-all cursor-pointer shadow-xs ${
                            subscription?.status === 'Under Verification' 
                              ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                              : 'bg-[#b51c01] hover:bg-[#d9371b] text-white'
                          }`}
                        >
                          {subscription?.status === 'Under Verification' ? 'Under Review' : 'Select Plan & Pay'}
                        </button>
                      </div>

                      {/* Plan 3: Enterprise */}
                      <div class="bg-white border border-[#e4beb6]/20 rounded-2xl p-6 flex flex-col justify-between h-full shadow-xs hover:border-[#b51c01] transition-all text-left">
                        <div>
                          <h3 class="font-display font-bold text-base text-[#271814] mb-1">Enterprise</h3>
                          <p class="text-[11px] text-gray-400 font-medium mb-4">Built for fine dining chains & multi-outlet hotels.</p>
                          <div class="mb-4">
                            <span class="text-2xl font-extrabold text-[#b51c01]">₹{selectedBillingCycle === 'Yearly' ? '39,999' : '3,999'}</span>
                            <span class="text-xs text-gray-400 font-semibold"> / {selectedBillingCycle === 'Yearly' ? 'year' : 'month'}</span>
                          </div>
                          <ul class="space-y-2 text-xs font-semibold text-[#5b403b] mb-6 border-t border-gray-50 pt-4 text-left">
                            <li class="flex items-center gap-2">
                              <span class="material-symbols-outlined text-[#b51c01] text-xs font-bold">check_circle</span>
                              <span>Unlimited dining table outlets</span>
                            </li>
                            <li class="flex items-center gap-2">
                              <span class="material-symbols-outlined text-[#b51c01] text-xs font-bold">check_circle</span>
                              <span>Multi-terminal sync & priority streams</span>
                            </li>
                            <li class="flex items-center gap-2">
                              <span class="material-symbols-outlined text-[#b51c01] text-xs font-bold">check_circle</span>
                              <span>24/7 account manager support</span>
                            </li>
                          </ul>
                        </div>
                        <button
                          onClick={() => handleSelectPlan('Enterprise')}
                          disabled={subscription?.status === 'Under Verification'}
                          class={`w-full text-center text-xs font-bold py-3 rounded-xl transition-all cursor-pointer shadow-xs ${
                            subscription?.status === 'Under Verification' 
                              ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                              : 'bg-[#b51c01] hover:bg-[#d9371b] text-white'
                          }`}
                        >
                          {subscription?.status === 'Under Verification' ? 'Under Review' : 'Select Plan & Pay'}
                        </button>
                      </div>
                    </div>

                    {/* Show a mini billing history for context in lock mode too if exists */}
                    {invoices.length > 0 && (
                      <div class="pt-6 border-t border-[#e4beb6]/20 text-left">
                        <h4 class="font-display font-bold text-xs text-[#271814] mb-3">Your Billing History</h4>
                        <div class="overflow-x-auto text-xs">
                          <table class="w-full text-left">
                            <thead class="bg-[#fff0ee] text-[#5b403b] font-bold">
                              <tr>
                                <th class="px-3 py-2 rounded-l-lg">Invoice ID</th>
                                <th class="px-3 py-2">Plan</th>
                                <th class="px-3 py-2">Cycle</th>
                                <th class="px-3 py-2">Amount</th>
                                <th class="px-3 py-2">Status</th>
                                <th class="px-3 py-2 text-right rounded-r-lg">Actions</th>
                              </tr>
                            </thead>
                            <tbody class="font-semibold">
                              {invoices.map(inv => (
                                <tr key={inv.id} class="border-b border-gray-100 hover:bg-[#fff8f6]/50">
                                  <td class="px-3 py-3 font-bold text-gray-800">{inv.id}</td>
                                  <td class="px-3 py-3 text-gray-600">{inv.plan}</td>
                                  <td class="px-3 py-3 text-gray-500">{inv.billing}</td>
                                  <td class="px-3 py-3 text-[#b51c01]">₹{inv.amount.toLocaleString('en-IN')}</td>
                                  <td class="px-3 py-3">
                                    <span class={`px-2 py-0.5 rounded text-[9px] font-extrabold ${
                                      inv.status === 'Paid' ? 'bg-green-50 text-green-700' :
                                      inv.status === 'Under Verification' ? 'bg-amber-50 text-amber-700' :
                                      inv.status === 'Rejected' ? 'bg-red-50 text-red-700' : 'bg-orange-50 text-orange-700'
                                    }`}>
                                      {inv.status}
                                    </span>
                                  </td>
                                  <td class="px-3 py-3 text-right">
                                    <button
                                      onClick={() => setShowInvoiceDetail(inv)}
                                      class="text-[#b51c01] hover:underline text-[10px] font-bold cursor-pointer"
                                    >
                                      View Receipt
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Invoice receipt overlay drawer modal */}
      <AnimatePresence>
        {selectedActivityOrder && (
          <div class="fixed inset-0 z-50 overflow-y-auto">
            <div class="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
              <div class="fixed inset-0 transition-opacity" onClick={() => setSelectedActivityOrder(null)}>
                <div class="absolute inset-0 bg-black/50 backdrop-blur-xs"></div>
              </div>

              <span class="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="relative z-10 inline-block align-middle bg-white rounded-2xl text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full w-full max-w-sm p-6"
              >
                <div class="flex justify-between items-start border-b border-gray-100 pb-4 mb-4">
                  <div>
                    <h3 class="font-display font-bold text-base text-[#b51c01]">Order details</h3>
                    <p class="text-xs text-gray-500">Order #{selectedActivityOrder.orderNumber}</p>
                  </div>
                  <button 
                    onClick={() => setSelectedActivityOrder(null)}
                    class="p-1 rounded-full hover:bg-gray-100"
                  >
                    <span class="material-symbols-outlined text-sm">close</span>
                  </button>
                </div>

                <div class="space-y-3">
                  {selectedActivityOrder.items.map((item, idx) => (
                    <div key={idx} class="flex justify-between text-xs text-[#271814]">
                      <span>{item.quantity}x {item.dish.name}</span>
                      <span class="font-bold">₹{(item.dish.price * item.quantity).toFixed(0)}</span>
                    </div>
                  ))}
                </div>

                <div class="mt-6 pt-4 border-t border-dashed border-[#e4beb6]/40 space-y-2">
                  <div class="flex justify-between text-xs text-gray-500">
                    <span>Subtotal</span>
                    <span>₹{selectedActivityOrder.subtotal.toFixed(0)}</span>
                  </div>
                  <div class="flex justify-between text-xs text-gray-500">
                    <span>GST &amp; Service Charge</span>
                    <span>₹{selectedActivityOrder.taxAndService.toFixed(0)}</span>
                  </div>
                  <div class="flex justify-between text-xs font-bold pt-2 border-t border-gray-100 text-[#b51c01]">
                    <span>Total Paid</span>
                    <span>₹{selectedActivityOrder.total.toFixed(0)}</span>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Table Modal */}
      <AnimatePresence>
        {showAddTableModal && (
          <div class="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
            <div class="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setShowAddTableModal(false)}></div>
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              class="bg-white rounded-3xl p-6 max-w-sm w-full relative z-10 shadow-2xl border border-gray-100"
            >
              <h3 class="font-display font-bold text-base text-[#b51c01] mb-2">Create Table Outlet</h3>
              <form onSubmit={handleAddNewTable} class="space-y-4 text-xs font-semibold">
                <div class="space-y-1">
                  <label class="text-[#5b403b]">Table Name / Number</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Table 15, Cabin B"
                    value={newTableName}
                    onChange={(e) => setNewTableName(e.target.value)}
                    required
                    class="w-full px-4 py-2.5 bg-[#fff8f6] border border-[#e4beb6]/40 rounded-xl focus:border-[#b51c01] focus:outline-none focus:ring-1 focus:ring-[#b51c01]"
                  />
                </div>

                <div class="space-y-1">
                  <label class="text-[#5b403b]">Capacity (Pax)</label>
                  <input 
                    type="number" 
                    min="1"
                    value={newTableCapacity}
                    onChange={(e) => setNewTableCapacity(Number(e.target.value))}
                    class="w-full px-4 py-2.5 bg-[#fff8f6] border border-[#e4beb6]/40 rounded-xl focus:border-[#b51c01] focus:outline-none focus:ring-1 focus:ring-[#b51c01]"
                  />
                </div>

                <button 
                  type="submit"
                  class="w-full bg-[#b51c01] hover:bg-[#d9371b] text-white py-3 rounded-full font-bold text-xs uppercase tracking-wider shadow-md transition-all"
                >
                  Confirm Table Outlet
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add / Edit Dish Modal */}
      <AnimatePresence>
        {showAddDishModal && (
          <div class="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
            <div class="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setShowAddDishModal(false)}></div>
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              class="bg-white rounded-3xl p-6 max-w-md w-full relative z-10 shadow-2xl border border-gray-100"
            >
              <h3 class="font-display font-bold text-base text-[#b51c01] mb-2">
                {editingDish ? 'Edit Dish Catalog' : 'Add Dish Catalog'}
              </h3>
              <form onSubmit={handleAddNewDish} class="space-y-4 text-xs font-semibold">
                <div class="space-y-1">
                  <label class="text-[#5b403b]">Dish Title</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Garlic Naan Basket"
                    value={dishName}
                    onChange={(e) => setDishName(e.target.value)}
                    required
                    class="w-full px-4 py-2.5 bg-[#fff8f6] border border-[#e4beb6]/40 rounded-xl focus:border-[#b51c01] focus:outline-none focus:ring-1 focus:ring-[#b51c01]"
                  />
                </div>

                <div class="grid grid-cols-2 gap-4">
                  <div class="space-y-1">
                    <label class="text-[#5b403b]">Category</label>
                    <select 
                      value={dishCategory}
                      onChange={(e) => setDishCategory(e.target.value as any)}
                      class="w-full px-4 py-2.5 bg-[#fff8f6] border border-[#e4beb6]/40 rounded-xl focus:border-[#b51c01] focus:outline-none cursor-pointer"
                    >
                      <option value="Appetizers">Appetizers (Starters)</option>
                      <option value="Mains">Mains</option>
                      <option value="Drinks">Drinks</option>
                      <option value="Desserts">Desserts</option>
                    </select>
                  </div>

                  <div class="space-y-1">
                    <label class="text-[#5b403b]">Price (₹)</label>
                    <input 
                      type="number" 
                      value={dishPrice}
                      onChange={(e) => setDishPrice(Number(e.target.value))}
                      required
                      class="w-full px-4 py-2.5 bg-[#fff8f6] border border-[#e4beb6]/40 rounded-xl focus:border-[#b51c01] focus:outline-none focus:ring-1 focus:ring-[#b51c01]"
                    />
                  </div>
                </div>

                <div class="space-y-1">
                  <label class="text-[#5b403b]">Dish Description</label>
                  <textarea 
                    placeholder="Describe ingredients, cooking styles, allergen warnings..."
                    value={dishDescription}
                    onChange={(e) => setDishDescription(e.target.value)}
                    rows={3}
                    class="w-full px-4 py-2.5 bg-[#fff8f6] border border-[#e4beb6]/40 rounded-xl focus:border-[#b51c01] focus:outline-none focus:ring-1 focus:ring-[#b51c01]"
                  />
                </div>

                <div class="space-y-1">
                  <label class="text-[#5b403b]">Display Image URL</label>
                  <input 
                    type="text" 
                    value={dishImage}
                    onChange={(e) => setDishImage(e.target.value)}
                    required
                    class="w-full px-4 py-2.5 bg-[#fff8f6] border border-[#e4beb6]/40 rounded-xl focus:border-[#b51c01] focus:outline-none focus:ring-1 focus:ring-[#b51c01]"
                  />
                </div>

                <div class="flex gap-6 py-2">
                  <label class="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={dishIsVeg}
                      onChange={(e) => setDishIsVeg(e.target.checked)}
                      class="w-4 h-4 rounded text-[#b51c01] border-[#e4beb6]/40 focus:ring-[#b51c01]"
                    />
                    <span>Is Veg Dish</span>
                  </label>

                  <label class="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={dishIsBestseller}
                      onChange={(e) => setDishIsBestseller(e.target.checked)}
                      class="w-4 h-4 rounded text-[#b51c01] border-[#e4beb6]/40 focus:ring-[#b51c01]"
                    />
                    <span>Is Bestseller</span>
                  </label>
                </div>

                <button 
                  type="submit"
                  class="w-full bg-[#b51c01] hover:bg-[#d9371b] text-white py-3 rounded-full font-bold text-xs uppercase tracking-wider shadow-md transition-all"
                >
                  {editingDish ? 'Update Dish' : 'Confirm New Dish'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Subscription Checkout Modal */}
      <AnimatePresence>
        {showPaymentModal && (
          <div class="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
            <div class="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setShowPaymentModal(false)}></div>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              class="bg-white rounded-3xl p-6 max-w-md w-full relative z-10 shadow-2xl border border-gray-100 text-center space-y-6"
            >
              <div class="space-y-1">
                <span class="px-3 py-1 rounded-full text-[9px] font-extrabold uppercase bg-[#ffe9e5] text-[#b51c01] tracking-widest inline-block">
                  SaaS Activation Checkout
                </span>
                <h3 class="font-display font-extrabold text-base text-[#271814] pt-1">Activate subscription</h3>
                <p class="text-xs text-gray-400 font-semibold">
                  Select payment route below to unlock GourmetSync Manager privileges
                </p>
              </div>

              {/* ROUTE 1: AUTOMATED GATEWAY (RECOMMENDED) */}
              <div class="bg-gradient-to-r from-[#ffe9e5]/40 to-white rounded-2xl p-4 border border-[#e4beb6]/30 text-left space-y-3">
                <div class="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-[#b51c01]" />
                  <h4 class="text-xs font-extrabold text-[#b51c01] uppercase tracking-wider">Option A: Instant Online Gateway</h4>
                </div>
                <p class="text-[11px] text-gray-500 font-medium">
                  Pay securely using Credit Cards, Net Banking, or Instant UPI. Dashboard access is unlocked <strong class="text-gray-700">instantly</strong> upon checkout signature validation.
                </p>
                <button
                  type="button"
                  onClick={handlePayGateway}
                  class="w-full bg-[#b51c01] hover:bg-[#d9371b] text-white py-3 rounded-xl font-bold text-xs uppercase tracking-wider shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  Pay Instantly (Razorpay Gateway)
                </button>
              </div>

              {/* ROUTE 2: UPI MANUAL TRANSFER (BACKUP) */}
              <div class="bg-gray-50 rounded-2xl p-4 border border-gray-200 text-left space-y-3">
                <div class="flex items-center gap-2">
                  <QrCode className="h-4 w-4 text-gray-600" />
                  <h4 class="text-xs font-extrabold text-gray-700 uppercase tracking-wider">Option B: Scan QR &amp; Pay Manually</h4>
                </div>
                <p class="text-[11px] text-gray-500 font-medium">
                  Transfer the exact amount to the merchant UPI address below, then click "I Have Paid" for admin manual verification.
                </p>

                <div class="flex flex-col items-center py-2 space-y-3">
                  {/* Dynamic QR Code display */}
                  <div class="bg-white p-3 rounded-2xl border border-gray-200 inline-block shadow-xs">
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(
                        `upi://pay?pa=gourmetsync@okhdfcbank&pn=GourmetSync&am=${getPrice(selectedPlanForPay, selectedBillingCycle)}&cu=INR`
                      )}`}
                      alt="UPI QR Code"
                      referrerPolicy="no-referrer"
                      class="w-36 h-36 mx-auto block rounded-lg"
                    />
                  </div>

                  {/* UPI ID Copy Field */}
                  <div class="space-y-1 w-full">
                    <label class="text-[9px] text-gray-400 font-bold uppercase">UPI Merchant Address</label>
                    <div class="flex gap-2">
                      <input
                        type="text"
                        readOnly
                        value="gourmetsync@okhdfcbank"
                        class="flex-1 bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-xs font-mono font-bold text-gray-700 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText("gourmetsync@okhdfcbank");
                          setCopied(true);
                          setTimeout(() => setCopied(false), 2000);
                        }}
                        class="bg-gray-800 text-white px-3 py-1.5 rounded-lg flex items-center justify-center hover:bg-gray-700 transition-colors cursor-pointer"
                      >
                        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleConfirmPayment}
                  class="w-full bg-gray-800 hover:bg-gray-700 text-white py-3 rounded-xl font-bold text-xs uppercase tracking-wider shadow-sm transition-all cursor-pointer"
                >
                  I Have Paid (Manual Review)
                </button>
              </div>

              {/* Price Details Summary */}
              <div class="bg-[#fff0ee] p-3 rounded-xl border border-[#e4beb6]/20 text-xs font-semibold text-left space-y-2">
                <div class="flex justify-between">
                  <span class="text-[#5b403b]">Selected Plan</span>
                  <span class="text-[#271814] font-extrabold">{selectedPlanForPay} ({selectedBillingCycle})</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-[#5b403b]">Total Due</span>
                  <span class="text-[#b51c01] font-extrabold">₹{getPrice(selectedPlanForPay, selectedBillingCycle).toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div class="pt-2">
                <button
                  onClick={() => setShowPaymentModal(false)}
                  class="w-full text-gray-400 hover:text-gray-600 py-1 text-xs font-bold cursor-pointer"
                >
                  Cancel Checkout
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Razorpay Sandbox Simulation Checkout Modal */}
      <AnimatePresence>
        {showSandboxModal && (
          <div class="fixed inset-0 z-55 overflow-y-auto flex items-center justify-center p-4">
            <div class="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setShowSandboxModal(false)}></div>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              class="bg-white rounded-3xl p-6 max-w-sm w-full relative z-10 shadow-2xl border border-gray-100 text-center space-y-6"
            >
              <div class="flex items-center justify-between border-b pb-3 border-gray-100">
                <div class="flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-[#b51c01]" />
                  <span class="text-[10px] font-extrabold uppercase tracking-wider text-gray-500">Razorpay Sandbox Checkout</span>
                </div>
                <span class="px-2 py-0.5 rounded text-[8px] font-bold bg-[#fff0ee] text-[#b51c01]">SIMULATOR</span>
              </div>

              <div class="space-y-2">
                <h3 class="font-display font-extrabold text-[#271814] text-base">GourmetSync Technologies</h3>
                <p class="text-xs text-gray-400 font-semibold">{selectedPlanForPay} Plan — {selectedBillingCycle} Billing</p>
                <div class="bg-[#fff8f6] py-3 px-4 rounded-2xl border border-[#e4beb6]/20 inline-block w-full">
                  <p class="text-[10px] text-gray-400 font-bold uppercase">Amount Due</p>
                  <p class="text-xl font-extrabold text-[#b51c01] mt-0.5">₹{getPrice(selectedPlanForPay, selectedBillingCycle).toLocaleString('en-IN')}</p>
                </div>
              </div>

              <div class="bg-gray-50 rounded-xl p-3 text-left space-y-2 text-[11px] font-semibold text-gray-500 border border-gray-100">
                <p class="flex justify-between">
                  <span>Order ID:</span>
                  <span class="font-mono text-gray-700 font-bold">{gatewayOrderId}</span>
                </p>
                <p class="flex justify-between">
                  <span>Gateway Mode:</span>
                  <span class="text-[#b51c01] font-bold">Secure Mock Signature Verification</span>
                </p>
              </div>

              <div class="space-y-2 pt-2">
                <button
                  disabled={verifyingPayment}
                  onClick={async () => {
                    const simPaymentId = `pay_sim_${Math.random().toString(36).substring(2, 10)}`;
                    const simSignature = `sim_sig_${Math.random().toString(36).substring(2, 10)}`;
                    await handleRazorpayPaymentSuccess({
                      razorpay_order_id: gatewayOrderId,
                      razorpay_payment_id: simPaymentId,
                      razorpay_signature: simSignature
                    });
                  }}
                  class="w-full bg-[#10b981] hover:bg-[#059669] text-white py-3 rounded-full font-bold text-xs uppercase tracking-wider shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {verifyingPayment ? 'Verifying...' : 'Simulate Success (Auto-Verify)'}
                </button>
                <button
                  disabled={verifyingPayment}
                  onClick={async () => {
                    await handlePaymentFailed(gatewayOrderId);
                    setShowSandboxModal(false);
                    alert("Payment simulator declared transaction failure. Invoice recorded as Failed.");
                  }}
                  class="w-full bg-red-600 hover:bg-red-700 text-white py-2.5 rounded-full font-bold text-xs uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50"
                >
                  Simulate Failure
                </button>
                <button
                  disabled={verifyingPayment}
                  onClick={() => setShowSandboxModal(false)}
                  class="w-full text-gray-500 hover:text-gray-700 py-1 text-xs font-bold cursor-pointer"
                >
                  Cancel Simulation
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Invoice Detail Printable overlay Drawer */}
      <AnimatePresence>
        {showInvoiceDetail && (
          <div class="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
            <div class="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setShowInvoiceDetail(null)}></div>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              class="bg-white rounded-3xl p-6 max-w-lg w-full relative z-10 shadow-2xl border border-gray-100 text-left space-y-6"
            >
              {/* Header */}
              <div class="flex justify-between items-start border-b border-gray-100 pb-4">
                <div>
                  <h3 class="font-display font-extrabold text-lg text-[#b51c01]">GourmetSync SaaS Receipt</h3>
                  <p class="text-[10px] text-gray-400 font-bold uppercase mt-1">Invoice #{showInvoiceDetail.id}</p>
                </div>
                <button
                  onClick={() => setShowInvoiceDetail(null)}
                  class="p-1 rounded-full hover:bg-gray-100 cursor-pointer"
                >
                  <span class="material-symbols-outlined text-sm">close</span>
                </button>
              </div>

              {/* Bill From & To details */}
              <div class="grid grid-cols-2 gap-4 text-xs font-semibold">
                <div>
                  <p class="text-gray-400 text-[9px] uppercase font-bold">BILL FROM</p>
                  <p class="text-gray-800 font-bold mt-1">GourmetSync Technologies Pvt. Ltd.</p>
                  <p class="text-gray-500 text-[11px] mt-0.5">BKC, Bandra East, Mumbai</p>
                  <p class="text-gray-500 text-[11px]">support@gourmetsync.com</p>
                </div>
                <div>
                  <p class="text-gray-400 text-[9px] uppercase font-bold">BILL TO</p>
                  <p class="text-gray-800 font-bold mt-1">{showInvoiceDetail.restaurantName}</p>
                  <p class="text-gray-500 text-[11px] mt-0.5">{showInvoiceDetail.managerName}</p>
                  <p class="text-gray-500 text-[11px]">Client ID: {showInvoiceDetail.restaurantId}</p>
                </div>
              </div>

              {/* Particulars Table */}
              <div class="border border-gray-100 rounded-2xl overflow-hidden text-xs font-semibold">
                <div class="bg-[#fff0ee] text-[#5b403b] px-4 py-2 flex justify-between font-bold text-[10px] uppercase">
                  <span>Particulars</span>
                  <span>Amount</span>
                </div>
                <div class="p-4 space-y-3">
                  <div class="flex justify-between">
                    <div class="text-gray-700">
                      <p class="font-bold">GourmetSync SaaS subscription plan</p>
                      <p class="text-[10px] text-gray-400 mt-0.5">Tier: {showInvoiceDetail.plan} — {showInvoiceDetail.billing} cycle</p>
                    </div>
                    <span class="font-extrabold text-gray-800">
                      ₹{(showInvoiceDetail.amount / 1.18).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Taxes and Totals */}
              <div class="pt-4 border-t border-dashed border-[#e4beb6]/40 text-xs font-semibold space-y-2">
                <div class="flex justify-between text-gray-500">
                  <span>Subtotal (Net of Tax)</span>
                  <span>₹{(showInvoiceDetail.amount / 1.18).toFixed(2)}</span>
                </div>
                <div class="flex justify-between text-gray-500">
                  <span>CGST (9%)</span>
                  <span>₹{(showInvoiceDetail.amount * 0.09 / 1.18).toFixed(2)}</span>
                </div>
                <div class="flex justify-between text-gray-500">
                  <span>SGST (9%)</span>
                  <span>₹{(showInvoiceDetail.amount * 0.09 / 1.18).toFixed(2)}</span>
                </div>
                <div class="flex justify-between text-base font-extrabold text-[#b51c01] pt-2 border-t border-gray-100">
                  <span>Grand Total (Incl. Taxes)</span>
                  <span>₹{showInvoiceDetail.amount.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Actions */}
              <div class="flex gap-3 pt-2">
                <button
                  onClick={() => window.print()}
                  class="flex-1 bg-white border border-[#b51c01] text-[#b51c01] text-xs font-bold py-2.5 rounded-full text-center hover:bg-[#ffe9e5] flex items-center justify-center gap-1 cursor-pointer transition-colors"
                >
                  <Printer className="h-4 w-4" /> Print Invoice
                </button>
                <button
                  onClick={() => setShowInvoiceDetail(null)}
                  class="flex-1 bg-[#b51c01] hover:bg-[#d9371b] text-white text-xs font-bold py-2.5 rounded-full text-center shadow-xs cursor-pointer transition-colors"
                >
                  Close Receipt
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
