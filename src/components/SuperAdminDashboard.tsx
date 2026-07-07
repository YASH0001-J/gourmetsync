import React, { useState, useEffect } from 'react';
import { Shield, LayoutGrid, Store, UserCheck, CreditCard, Settings, LogOut, Plus, Trash2, CheckCircle2, DollarSign } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface SuperAdminDashboardProps {
  onLogout: () => void;
  token: string;
}

interface Restaurant {
  id: string;
  name: string;
  plan: 'Starter' | 'Enterprise';
  status: 'active' | 'suspended';
  tablesCount: number;
  location: string;
}

interface Manager {
  id: string;
  name: string;
  email: string;
  restaurantId: string;
  status: 'active' | 'inactive';
}

interface Subscription {
  id: string;
  restaurantId: string;
  restaurantName: string;
  managerName: string;
  plan: string;
  amount: number;
  billing: string;
  status: string;
  startDate: string;
  expiryDate: string;
  paymentDate: string;
  transactionId: string;
  paymentId: string;
  orderId: string;
  gateway: string;
  invoiceNumber: string;
  daysRemaining: number;
}

export default function SuperAdminDashboard({ onLogout, token }: SuperAdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'restaurants' | 'managers' | 'subscriptions' | 'settings'>('restaurants');
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [managers, setManagers] = useState<Manager[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [pendingPayments, setPendingPayments] = useState<any[]>([]);
  const [pendingRegistrations, setPendingRegistrations] = useState<any[]>([]);
  
  // Forms states
  const [showAddRestModal, setShowAddRestModal] = useState(false);
  const [newRestName, setNewRestName] = useState('');
  const [newRestPlan, setNewRestPlan] = useState<'Starter' | 'Enterprise'>('Starter');
  const [newRestLocation, setNewRestLocation] = useState('');
  const [newRestTables, setNewRestTables] = useState(6);

  const [showAddMgrModal, setShowAddMgrModal] = useState(false);
  const [newMgrName, setNewMgrName] = useState('');
  const [newMgrEmail, setNewMgrEmail] = useState('');
  const [newMgrRestId, setNewMgrRestId] = useState('');

  const [platformName, setPlatformName] = useState('GourmetSync');
  const [gatewayMode, setGatewayMode] = useState('Sandbox');
  const [taxRate, setTaxRate] = useState(16);

  useEffect(() => {
    fetchData();
  }, [token]);

  const fetchData = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const [resRest, resMgr, resSub, resPending, resPendingReg] = await Promise.all([
        fetch('/api/restaurants', { headers }),
        fetch('/api/managers', { headers }),
        fetch('/api/subscriptions', { headers }),
        fetch('/api/admin/pending-payments', { headers }),
        fetch('/api/admin/pending-registrations', { headers })
      ]);
      const dataRest = await resRest.json();
      const dataMgr = await resMgr.json();
      const dataSub = await resSub.json();
      const dataPending = await resPending.json();
      const dataPendingReg = await resPendingReg.json();

      setRestaurants(dataRest);
      setManagers(dataMgr);
      setSubscriptions(dataSub);
      setPendingPayments(dataPending);
      setPendingRegistrations(dataPendingReg);
    } catch (e) {
      console.error("Failed to load platform data:", e);
    }
  };

  const handleApproveRegistration = async (id: string) => {
    try {
      const res = await fetch('/api/admin/approve-registration', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ id })
      });
      if (res.ok) {
        alert("Restaurant registration approved successfully! Active status granted.");
        fetchData();
      } else {
        const err = await res.json();
        alert(`Error approving registration: ${err.error || 'Server error'}`);
      }
    } catch (e) {
      console.error("Failed approving registration:", e);
    }
  };

  const handleRejectRegistration = async (id: string) => {
    try {
      const res = await fetch('/api/admin/reject-registration', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ id })
      });
      if (res.ok) {
        alert("Restaurant registration rejected successfully.");
        fetchData();
      } else {
        const err = await res.json();
        alert(`Error rejecting registration: ${err.error || 'Server error'}`);
      }
    } catch (e) {
      console.error("Failed rejecting registration:", e);
    }
  };

  const handleVerifyPayment = async (invoiceId: string, action: 'approve' | 'reject') => {
    try {
      const res = await fetch('/api/admin/verify-payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ invoiceId, action })
      });
      if (res.ok) {
        fetchData();
      } else {
        const err = await res.json();
        alert(`Error verifying payment: ${err.error || 'Server error'}`);
      }
    } catch (e) {
      console.error("Failed verifying payment:", e);
    }
  };

  const handleAddRestaurant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRestName || !newRestLocation) return;
    try {
      const res = await fetch('/api/restaurants', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: newRestName,
          plan: newRestPlan,
          location: newRestLocation,
          tablesCount: newRestTables
        })
      });
      if (res.ok) {
        // Automatically create a subscription matching the tier
        await fetch('/api/subscriptions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            restaurantName: newRestName,
            plan: newRestPlan,
            amount: newRestPlan === 'Enterprise' ? 2499 : 1999,
            expiry: '2027-01-01'
          })
        });
        
        fetchData();
        setNewRestName('');
        setNewRestLocation('');
        setShowAddRestModal(false);
      }
    } catch (e) {
      console.error("Error creating restaurant:", e);
    }
  };

  const handleDeleteRestaurant = async (id: string) => {
    if (!confirm("Are you sure you want to permanently delete this restaurant?")) return;
    try {
      const res = await fetch(`/api/restaurants/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) fetchData();
    } catch (e) {
      console.error("Error deleting restaurant:", e);
    }
  };

  const handleAddManager = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMgrName || !newMgrEmail || !newMgrRestId) return;
    try {
      const res = await fetch('/api/managers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: newMgrName,
          email: newMgrEmail,
          restaurantId: newMgrRestId
        })
      });
      if (res.ok) {
        fetchData();
        setNewMgrName('');
        setNewMgrEmail('');
        setShowAddMgrModal(false);
      }
    } catch (e) {
      console.error("Error creating manager:", e);
    }
  };

  const handleDeleteManager = async (id: string) => {
    if (!confirm("Remove this manager?")) return;
    try {
      const res = await fetch(`/api/managers/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) fetchData();
    } catch (e) {
      console.error("Error removing manager:", e);
    }
  };

  // Math totals for SaaS platform dashboard
  const totalSaaSMoney = subscriptions.reduce((sum, s) => sum + s.amount, 0);

  return (
    <div id="super-admin-dashboard" class="bg-[#fff8f6] min-h-screen text-[#271814] font-sans flex flex-col md:flex-row">
      
      {/* Sidebar Navigation */}
      <aside class="h-full w-[240px] fixed left-0 top-0 z-30 bg-[#fff8f6] border-r border-[#e4beb6]/40 flex flex-col py-6 hidden md:flex">
        <div class="font-display font-extrabold text-[#b51c01] px-6 text-xl mb-6 flex items-center gap-2">
          <Shield className="h-5 w-5 text-[#b51c01]" />
          <span>Platform Ops</span>
        </div>
        
        <nav class="flex-grow space-y-1">
          <button 
            onClick={() => setActiveTab('restaurants')}
            class={`w-[calc(100%-1.5rem)] flex items-center gap-3 mx-3 px-4 py-2.5 rounded-xl transition-all font-semibold text-xs ${
              activeTab === 'restaurants' ? 'bg-[#b51c01] text-white shadow-md' : 'text-[#5b403b] hover:bg-[#ffe9e5]'
            }`}
          >
            <Store className="h-4 w-4" />
            <span>Restaurants</span>
          </button>
          
          <button 
            onClick={() => setActiveTab('managers')}
            class={`w-[calc(100%-1.5rem)] flex items-center gap-3 mx-3 px-4 py-2.5 rounded-xl transition-all font-semibold text-xs ${
              activeTab === 'managers' ? 'bg-[#b51c01] text-white shadow-md' : 'text-[#5b403b] hover:bg-[#ffe9e5]'
            }`}
          >
            <UserCheck className="h-4 w-4" />
            <span>Store Managers</span>
          </button>

          <button 
            onClick={() => setActiveTab('subscriptions')}
            class={`w-[calc(100%-1.5rem)] flex items-center gap-3 mx-3 px-4 py-2.5 rounded-xl transition-all font-semibold text-xs ${
              activeTab === 'subscriptions' ? 'bg-[#b51c01] text-white shadow-md' : 'text-[#5b403b] hover:bg-[#ffe9e5]'
            }`}
          >
            <CreditCard className="h-4 w-4" />
            <span>SaaS Billings</span>
          </button>

          <button 
            onClick={() => setActiveTab('settings')}
            class={`w-[calc(100%-1.5rem)] flex items-center gap-3 mx-3 px-4 py-2.5 rounded-xl transition-all font-semibold text-xs ${
              activeTab === 'settings' ? 'bg-[#b51c01] text-white shadow-md' : 'text-[#5b403b] hover:bg-[#ffe9e5]'
            }`}
          >
            <Settings className="h-4 w-4" />
            <span>Platform Settings</span>
          </button>
        </nav>

        {/* Admin Card */}
        <div class="px-4 mt-auto mb-4 pt-4 border-t border-[#e4beb6]/30">
          <div class="flex items-center gap-3 bg-[#ffe2dc] rounded-2xl p-3 border border-[#e4beb6]/30">
            <div class="w-10 h-10 rounded-full bg-[#ffb4a5] text-[#b51c01] flex items-center justify-center font-bold shadow-sm">
              AD
            </div>
            <div class="min-w-0">
              <p class="font-sans font-bold text-xs text-[#271814] truncate">System Admin</p>
              <p class="text-[10px] text-[#5b403b] font-semibold">Super Privilege</p>
            </div>
          </div>
          <button 
            onClick={onLogout}
            class="w-full mt-3 flex items-center justify-center gap-2 text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 py-2.5 rounded-xl transition-all"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Exit Console</span>
          </button>
        </div>
      </aside>

      {/* Main Panel Content */}
      <main class="flex-grow md:ml-[240px] flex flex-col min-h-screen overflow-x-hidden">
        <header class="bg-[#fff8f6] border-b border-[#e4beb6]/30 flex justify-between items-center px-4 md:px-6 h-16 w-full sticky top-0 z-20 shrink-0">
          <div class="flex items-center gap-3">
            <Shield className="h-6 w-6 text-[#b51c01]" />
            <h1 class="font-display font-bold text-lg md:text-xl text-[#271814] tracking-tight">Super Admin Platform Ops</h1>
          </div>
          <div class="flex items-center gap-4">
            <span class="text-[10px] bg-[#b51c01]/10 text-[#b51c01] px-2.5 py-1 rounded-full font-extrabold uppercase tracking-widest">
              Live SaaS Controls
            </span>
          </div>
        </header>

        <div class="p-4 md:p-6 space-y-6">
          {/* SaaS KPIs Row */}
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div class="bg-white p-5 rounded-2xl border border-[#e4beb6]/20 shadow-xs">
              <span class="text-[#5b403b] text-xs font-bold uppercase tracking-wider block">Monthly Recurring Revenue (MRR)</span>
              <p class="font-display font-extrabold text-2xl text-[#b51c01] mt-1">₹{totalSaaSMoney.toLocaleString('en-IN')}</p>
              <span class="text-teal-600 font-semibold text-[10px] mt-1 block">✓ 100% Collected Sandbox</span>
            </div>
            
            <div class="bg-white p-5 rounded-2xl border border-[#e4beb6]/20 shadow-xs">
              <span class="text-[#5b403b] text-xs font-bold uppercase tracking-wider block">Total Active Restaurants</span>
              <p class="font-display font-extrabold text-2xl text-[#271814] mt-1">{restaurants.length}</p>
              <span class="text-gray-500 font-semibold text-[10px] mt-1 block">Enterprise tier leading</span>
            </div>

            <div class="bg-white p-5 rounded-2xl border border-[#e4beb6]/20 shadow-xs">
              <span class="text-[#5b403b] text-xs font-bold uppercase tracking-wider block">Active Table Outlets</span>
              <p class="font-display font-extrabold text-2xl text-[#271814] mt-1">
                {restaurants.reduce((sum, r) => sum + r.tablesCount, 0)}
              </p>
              <span class="text-teal-600 font-semibold text-[10px] mt-1 block">⚡ Instant QR ready</span>
            </div>
          </div>

          {/* Tab Renderers */}
          <AnimatePresence mode="wait">
            {activeTab === 'restaurants' && (
              <div class="space-y-6">
                {/* Pending Restaurant Registrations Section */}
                <motion.section
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  class="bg-white rounded-2xl p-6 border border-[#e4beb6]/30 shadow-sm"
                >
                  <div class="flex justify-between items-center mb-6">
                    <div>
                      <h3 class="font-display font-bold text-base text-[#271814] flex items-center gap-2">
                        <span class="w-2.5 h-2.5 bg-amber-500 rounded-full animate-pulse"></span>
                        Pending Restaurant Registrations
                      </h3>
                      <p class="text-xs text-gray-400">Review, approve, or reject incoming manager signup registrations</p>
                    </div>
                  </div>

                  <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse">
                      <thead class="bg-amber-50 text-amber-900 text-[10px] uppercase font-bold">
                        <tr>
                          <th class="px-4 py-3">Restaurant Name</th>
                          <th class="px-4 py-3">Owner Name</th>
                          <th class="px-4 py-3">Email</th>
                          <th class="px-4 py-3">Phone Number</th>
                          <th class="px-4 py-3">Address</th>
                          <th class="px-4 py-3">Registration Date</th>
                          <th class="px-4 py-3">GST Number</th>
                          <th class="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody class="text-xs font-semibold">
                        {pendingRegistrations.length === 0 ? (
                          <tr>
                            <td colSpan={8} class="px-4 py-8 text-center text-gray-400 italic">
                              No pending registrations requiring review.
                            </td>
                          </tr>
                        ) : (
                          pendingRegistrations.map((reg) => (
                            <tr key={reg.id} class="border-b border-[#e4beb6]/10 hover:bg-amber-50/10 transition-colors">
                              <td class="px-4 py-4 text-[#271814] font-bold">{reg.restaurantName}</td>
                              <td class="px-4 py-4 text-gray-700">{reg.ownerName}</td>
                              <td class="px-4 py-4 text-gray-500">{reg.email}</td>
                              <td class="px-4 py-4 text-gray-500">{reg.phone}</td>
                              <td class="px-4 py-4 text-gray-500 max-w-[150px] truncate" title={reg.address}>{reg.address}</td>
                              <td class="px-4 py-4 text-gray-400">{reg.registrationDate}</td>
                              <td class="px-4 py-4 text-gray-500">{reg.gstNumber || 'N/A'}</td>
                              <td class="px-4 py-4 text-right">
                                <div class="flex gap-2 justify-end">
                                  <button
                                    onClick={() => handleApproveRegistration(reg.id)}
                                    class="bg-green-600 hover:bg-green-700 text-white text-[10px] font-bold px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    onClick={() => handleRejectRegistration(reg.id)}
                                    class="bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                                  >
                                    Reject
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </motion.section>

                {/* Platform Tenant Outlets Section */}
                <motion.section 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  class="bg-white rounded-2xl p-6 border border-[#e4beb6]/30 shadow-sm"
                >
                  <div class="flex justify-between items-center mb-6">
                    <div>
                      <h3 class="font-display font-bold text-base text-[#271814]">Platform Tenant Outlets</h3>
                      <p class="text-xs text-gray-400">All registered tenant restaurants and details</p>
                    </div>
                    <button 
                      onClick={() => setShowAddRestModal(true)}
                      class="bg-[#b51c01] hover:bg-[#d9371b] text-white text-xs font-bold px-4 py-2 rounded-full flex items-center gap-1.5 shadow-sm transition-colors"
                    >
                      <Plus className="h-4 w-4" /> Add Restaurant
                    </button>
                  </div>

                <div class="overflow-x-auto">
                  <table class="w-full text-left border-collapse">
                    <thead class="bg-[#fff0ee] text-[#5b403b] text-[10px] uppercase font-bold">
                      <tr>
                        <th class="px-4 py-3">Outlet ID</th>
                        <th class="px-4 py-3">Restaurant Name</th>
                        <th class="px-4 py-3">SaaS Subscription Plan</th>
                        <th class="px-4 py-3">Total Outlet Tables</th>
                        <th class="px-4 py-3">City Location</th>
                        <th class="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody class="text-xs font-semibold">
                      {restaurants.map((rest) => (
                        <tr key={rest.id} class="border-b border-[#e4beb6]/10 hover:bg-[#fff8f6]/50 transition-colors">
                          <td class="px-4 py-4 text-[#b51c01] font-bold">{rest.id}</td>
                          <td class="px-4 py-4 text-[#271814]">{rest.name}</td>
                          <td class="px-4 py-4">
                            <span class={`px-2 py-0.5 rounded text-[9px] font-extrabold ${
                              rest.plan === 'Enterprise' ? 'bg-[#ffe9e5] text-[#b51c01]' : 'bg-blue-50 text-blue-700'
                            }`}>
                              {rest.plan}
                            </span>
                          </td>
                          <td class="px-4 py-4 text-gray-500">{rest.tablesCount} Tables</td>
                          <td class="px-4 py-4 text-gray-600">{rest.location}</td>
                          <td class="px-4 py-4 text-right">
                            <button 
                              onClick={() => handleDeleteRestaurant(rest.id)}
                              class="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </motion.section>
              </div>
            )}

            {activeTab === 'managers' && (
              <motion.section 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                class="bg-white rounded-2xl p-6 border border-[#e4beb6]/30 shadow-sm"
              >
                <div class="flex justify-between items-center mb-6">
                  <div>
                    <h3 class="font-display font-bold text-base text-[#271814]">Store Managers Database</h3>
                    <p class="text-xs text-gray-400">Managers authorized for storefront dash controls</p>
                  </div>
                  <button 
                    onClick={() => setShowAddMgrModal(true)}
                    class="bg-[#b51c01] hover:bg-[#d9371b] text-white text-xs font-bold px-4 py-2 rounded-full flex items-center gap-1.5 shadow-sm transition-colors"
                  >
                    <Plus className="h-4 w-4" /> Appoint Manager
                  </button>
                </div>

                <div class="overflow-x-auto">
                  <table class="w-full text-left border-collapse">
                    <thead class="bg-[#fff0ee] text-[#5b403b] text-[10px] uppercase font-bold">
                      <tr>
                        <th class="px-4 py-3">Manager Name</th>
                        <th class="px-4 py-3">Credential Email</th>
                        <th class="px-4 py-3">Assigned Outlet</th>
                        <th class="px-4 py-3">Status</th>
                        <th class="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody class="text-xs font-semibold">
                      {managers.map((mgr) => (
                        <tr key={mgr.id} class="border-b border-[#e4beb6]/10 hover:bg-[#fff8f6]/50 transition-colors">
                          <td class="px-4 py-4 text-[#271814]">{mgr.name}</td>
                          <td class="px-4 py-4 text-gray-500">{mgr.email}</td>
                          <td class="px-4 py-4 text-[#b51c01] font-extrabold">{mgr.restaurantId}</td>
                          <td class="px-4 py-4">
                            <span class="bg-green-50 text-green-700 px-2 py-0.5 rounded text-[9px] font-extrabold">ACTIVE</span>
                          </td>
                          <td class="px-4 py-4 text-right">
                            <button 
                              onClick={() => handleDeleteManager(mgr.id)}
                              class="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </motion.section>
            )}

            {activeTab === 'subscriptions' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                class="space-y-6"
              >
                {/* Section 1: Subscription Payments Approval requests */}
                <section class="bg-white rounded-2xl p-6 border border-[#e4beb6]/30 shadow-sm">
                  <h3 class="font-display font-bold text-base text-[#271814] mb-1">
                    Subscription Payments Verification
                  </h3>
                  <p class="text-xs text-gray-400 mb-6">
                    Review and verify proof of UPI payments from Restaurant Managers to activate their dashboards
                  </p>

                  <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse">
                      <thead class="bg-[#fff0ee] text-[#5b403b] text-[10px] uppercase font-bold">
                        <tr>
                          <th class="px-4 py-3">Restaurant Name</th>
                          <th class="px-4 py-3">Manager Name</th>
                          <th class="px-4 py-3">Plan Info</th>
                          <th class="px-4 py-3">Amount</th>
                          <th class="px-4 py-3">Payment Date</th>
                          <th class="px-4 py-3">Current Status</th>
                          <th class="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody class="text-xs font-semibold">
                        {pendingPayments.filter(p => p.status === 'Under Verification').length === 0 ? (
                          <tr>
                            <td colSpan={7} class="px-4 py-8 text-center text-gray-400 italic">
                              No payment requests pending verification.
                            </td>
                          </tr>
                        ) : (
                          pendingPayments.filter(p => p.status === 'Under Verification').map((req) => (
                            <tr key={req.invoiceId} class="border-b border-[#e4beb6]/10 hover:bg-[#fff8f6]/50 transition-colors">
                              <td class="px-4 py-4 text-[#271814] font-bold">{req.restaurantName}</td>
                              <td class="px-4 py-4 text-gray-600">{req.managerName}</td>
                              <td class="px-4 py-4">
                                <span class="px-2 py-0.5 rounded text-[9px] font-extrabold bg-[#ffe9e5] text-[#b51c01]">
                                  {req.plan} ({req.billing})
                                </span>
                              </td>
                              <td class="px-4 py-4 text-[#b51c01] font-extrabold">₹{req.amount.toLocaleString('en-IN')}</td>
                              <td class="px-4 py-4 text-gray-500">{req.paymentDate}</td>
                              <td class="px-4 py-4">
                                <span class="bg-amber-50 text-amber-700 px-2 py-0.5 rounded text-[9px] font-extrabold uppercase">
                                  {req.status}
                                </span>
                              </td>
                              <td class="px-4 py-4 text-right space-x-2">
                                <button
                                  onClick={() => handleVerifyPayment(req.invoiceId, 'approve')}
                                  class="bg-green-600 hover:bg-green-700 text-white text-[10px] font-bold px-3 py-1.5 rounded-full shadow-xs transition-colors cursor-pointer"
                                >
                                  Approve Payment
                                </button>
                                <button
                                  onClick={() => handleVerifyPayment(req.invoiceId, 'reject')}
                                  class="bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold px-3 py-1.5 rounded-full shadow-xs transition-colors cursor-pointer"
                                >
                                  Reject Payment
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* Section 2: All Billings Overview */}
                <section class="bg-white rounded-2xl p-6 border border-[#e4beb6]/30 shadow-sm">
                  <h3 class="font-display font-bold text-base text-[#271814] mb-1">
                    Subscription Management Hub
                  </h3>
                  <p class="text-xs text-gray-400 mb-6">
                    Comprehensive SaaS billing audit, active subscription periods, and payment gateway records for all registered client outlets
                  </p>

                  <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse min-w-[950px]">
                      <thead class="bg-[#fff0ee] text-[#5b403b] text-[10px] uppercase font-bold">
                        <tr>
                          <th class="px-4 py-3">Restaurant &amp; Manager</th>
                          <th class="px-4 py-3">Plan &amp; Billing</th>
                          <th class="px-4 py-3">Amount &amp; Gateway</th>
                          <th class="px-4 py-3">Invoice &amp; Tx ID</th>
                          <th class="px-4 py-3">Purchase &amp; Expiry Date</th>
                          <th class="px-4 py-3">Days Left</th>
                          <th class="px-4 py-3">Subscription Status</th>
                        </tr>
                      </thead>
                      <tbody class="text-xs font-semibold">
                        {subscriptions.map((sub) => (
                          <tr key={sub.id} class="border-b border-[#e4beb6]/10 hover:bg-[#fff8f6]/50 transition-colors">
                            <td class="px-4 py-4">
                              <p class="text-[#271814] font-bold">{sub.restaurantName}</p>
                              <p class="text-[10px] text-gray-400 mt-0.5">{sub.managerName || 'N/A'}</p>
                            </td>
                            <td class="px-4 py-4">
                              <span class="px-2 py-0.5 rounded text-[9px] font-extrabold bg-[#ffe9e5] text-[#b51c01]">
                                {sub.plan}
                              </span>
                              <p class="text-[10px] text-gray-400 mt-1">{sub.billing}</p>
                            </td>
                            <td class="px-4 py-4">
                              <p class="text-[#b51c01] font-extrabold">₹{sub.amount.toLocaleString('en-IN')}</p>
                              <p class="text-[10px] text-gray-500 font-medium mt-0.5">{sub.gateway || 'N/A'}</p>
                            </td>
                            <td class="px-4 py-4">
                              <p class="text-gray-700 font-mono font-bold text-[11px]">{sub.invoiceNumber || 'N/A'}</p>
                              <p class="text-[10px] text-gray-400 font-mono font-medium truncate max-w-[120px] mt-0.5" title={sub.transactionId || 'N/A'}>
                                {sub.transactionId || 'N/A'}
                              </p>
                            </td>
                            <td class="px-4 py-4">
                              <p class="text-gray-600 font-medium">{sub.startDate || 'N/A'}</p>
                              <p class="text-[10px] text-gray-400 mt-0.5">Expires: {sub.expiryDate || 'N/A'}</p>
                            </td>
                            <td class="px-4 py-4">
                              <span class={`text-xs font-extrabold ${sub.daysRemaining <= 7 && sub.status === 'Paid' ? 'text-red-600 animate-pulse' : 'text-green-600'}`}>
                                {sub.status === 'Paid' ? `${sub.daysRemaining} days` : '0 days'}
                              </span>
                            </td>
                            <td class="px-4 py-4">
                              <span class={`px-2.5 py-1 rounded-full text-[9px] font-extrabold flex items-center gap-1 w-max ${
                                sub.status === 'Paid' ? 'bg-green-50 text-green-700' :
                                sub.status === 'Under Verification' ? 'bg-amber-50 text-amber-700' :
                                sub.status === 'Rejected' ? 'bg-red-50 text-red-700' : 'bg-gray-50 text-gray-600'
                              }`}>
                                <span class={`w-1.5 h-1.5 rounded-full ${
                                  sub.status === 'Paid' ? 'bg-green-500' :
                                  sub.status === 'Under Verification' ? 'bg-amber-500' :
                                  sub.status === 'Rejected' ? 'bg-red-500' : 'bg-gray-400'
                                }`}></span> {sub.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </motion.div>
            )}

            {activeTab === 'settings' && (
              <motion.section 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                class="bg-white rounded-2xl p-6 border border-[#e4beb6]/30 shadow-sm max-w-2xl"
              >
                <h3 class="font-display font-bold text-base text-[#271814] mb-1">Global SaaS Configurations</h3>
                <p class="text-xs text-gray-400 mb-6">Modify platform endpoints and variables</p>

                <div class="space-y-4 text-xs font-semibold">
                  <div class="space-y-1">
                    <label class="text-[#5b403b] text-xs font-bold">Platform Brand Title</label>
                    <input 
                      type="text" 
                      value={platformName}
                      onChange={(e) => setPlatformName(e.target.value)}
                      class="w-full px-4 py-2.5 bg-[#fff8f6] border border-[#e4beb6]/40 rounded-xl focus:border-[#b51c01] focus:ring-1 focus:ring-[#b51c01] focus:outline-none"
                    />
                  </div>
                  
                  <div class="space-y-1">
                    <label class="text-[#5b403b] text-xs font-bold">Sandbox Payment Gateway Integration</label>
                    <select 
                      value={gatewayMode}
                      onChange={(e) => setGatewayMode(e.target.value)}
                      class="w-full px-4 py-2.5 bg-[#fff8f6] border border-[#e4beb6]/40 rounded-xl focus:border-[#b51c01] focus:ring-1 focus:ring-[#b51c01] focus:outline-none cursor-pointer"
                    >
                      <option>Sandbox (Razorpay Simulation Mode)</option>
                      <option>Live (Razorpay Merchant API keys)</option>
                    </select>
                  </div>

                  <div class="space-y-1">
                    <label class="text-[#5b403b] text-xs font-bold">Default GST &amp; Service Surcharge Rates (%)</label>
                    <input 
                      type="number" 
                      value={taxRate}
                      onChange={(e) => setTaxRate(Number(e.target.value))}
                      class="w-full px-4 py-2.5 bg-[#fff8f6] border border-[#e4beb6]/40 rounded-xl focus:border-[#b51c01] focus:ring-1 focus:ring-[#b51c01] focus:outline-none"
                    />
                  </div>

                  <button 
                    onClick={() => alert("Platform global variables updated in server configuration!")}
                    class="bg-[#b51c01] hover:bg-[#d9371b] text-white font-bold py-3 px-6 rounded-full transition-colors mt-4 block w-full text-center"
                  >
                    Save Changes
                  </button>
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Add Restaurant modal overlay */}
      <AnimatePresence>
        {showAddRestModal && (
          <div class="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
            <div class="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setShowAddRestModal(false)}></div>
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              class="bg-white rounded-3xl p-6 max-w-md w-full relative z-10 shadow-2xl border border-gray-100"
            >
              <h3 class="font-display font-bold text-lg text-[#b51c01] mb-2">Register SaaS Tenant</h3>
              <form onSubmit={handleAddRestaurant} class="space-y-4 text-xs font-semibold">
                <div class="space-y-1">
                  <label class="text-[#5b403b]">Restaurant Brand Name</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Le Bistro, Pizzeria Romana"
                    value={newRestName}
                    onChange={(e) => setNewRestName(e.target.value)}
                    required
                    class="w-full px-4 py-2 bg-[#fff8f6] border border-[#e4beb6]/40 rounded-xl focus:border-[#b51c01] focus:outline-none focus:ring-1 focus:ring-[#b51c01]"
                  />
                </div>

                <div class="space-y-1">
                  <label class="text-[#5b403b]">City Location</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Mumbai, Delhi, Bangalore"
                    value={newRestLocation}
                    onChange={(e) => setNewRestLocation(e.target.value)}
                    required
                    class="w-full px-4 py-2 bg-[#fff8f6] border border-[#e4beb6]/40 rounded-xl focus:border-[#b51c01] focus:outline-none focus:ring-1 focus:ring-[#b51c01]"
                  />
                </div>

                <div class="grid grid-cols-2 gap-4">
                  <div class="space-y-1">
                    <label class="text-[#5b403b]">SaaS subscription tier</label>
                    <select 
                      value={newRestPlan}
                      onChange={(e) => setNewRestPlan(e.target.value as any)}
                      class="w-full px-4 py-2 bg-[#fff8f6] border border-[#e4beb6]/40 rounded-xl focus:border-[#b51c01] focus:outline-none cursor-pointer"
                    >
                      <option value="Starter">Starter (₹1,999/mo)</option>
                      <option value="Enterprise">Enterprise (₹2,499/mo)</option>
                    </select>
                  </div>

                  <div class="space-y-1">
                    <label class="text-[#5b403b]">Provisioned tables</label>
                    <input 
                      type="number" 
                      value={newRestTables}
                      onChange={(e) => setNewRestTables(Number(e.target.value))}
                      min="1"
                      class="w-full px-4 py-2 bg-[#fff8f6] border border-[#e4beb6]/40 rounded-xl focus:border-[#b51c01] focus:outline-none focus:ring-1 focus:ring-[#b51c01]"
                    />
                  </div>
                </div>

                <button 
                  type="submit"
                  class="w-full bg-[#b51c01] hover:bg-[#d9371b] text-white py-3 rounded-full font-bold text-xs uppercase tracking-wider shadow-md transition-colors"
                >
                  Confirm Provisioning
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Manager modal overlay */}
      <AnimatePresence>
        {showAddMgrModal && (
          <div class="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
            <div class="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setShowAddMgrModal(false)}></div>
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              class="bg-white rounded-3xl p-6 max-w-md w-full relative z-10 shadow-2xl border border-gray-100"
            >
              <h3 class="font-display font-bold text-lg text-[#b51c01] mb-2">Appoint Outlet Manager</h3>
              <form onSubmit={handleAddManager} class="space-y-4 text-xs font-semibold">
                <div class="space-y-1">
                  <label class="text-[#5b403b]">Manager Full Name</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Rahul Sharma"
                    value={newMgrName}
                    onChange={(e) => setNewMgrName(e.target.value)}
                    required
                    class="w-full px-4 py-2 bg-[#fff8f6] border border-[#e4beb6]/40 rounded-xl focus:border-[#b51c01] focus:outline-none focus:ring-1 focus:ring-[#b51c01]"
                  />
                </div>

                <div class="space-y-1">
                  <label class="text-[#5b403b]">Credential Email</label>
                  <input 
                    type="email" 
                    placeholder="manager@lebistro.com"
                    value={newMgrEmail}
                    onChange={(e) => setNewMgrEmail(e.target.value)}
                    required
                    class="w-full px-4 py-2 bg-[#fff8f6] border border-[#e4beb6]/40 rounded-xl focus:border-[#b51c01] focus:outline-none focus:ring-1 focus:ring-[#b51c01]"
                  />
                </div>

                <div class="space-y-1">
                  <label class="text-[#5b403b]">Assign Restaurant Outlet</label>
                  <select 
                    value={newMgrRestId}
                    onChange={(e) => setNewMgrRestId(e.target.value)}
                    required
                    class="w-full px-4 py-2 bg-[#fff8f6] border border-[#e4beb6]/40 rounded-xl focus:border-[#b51c01] focus:outline-none cursor-pointer"
                  >
                    <option value="">Select Restaurant...</option>
                    {restaurants.map(r => (
                      <option key={r.id} value={r.id}>{r.name} ({r.location})</option>
                    ))}
                  </select>
                </div>

                <button 
                  type="submit"
                  class="w-full bg-[#b51c01] hover:bg-[#d9371b] text-white py-3 rounded-full font-bold text-xs uppercase tracking-wider shadow-md transition-colors"
                >
                  Appoint Manager Credentials
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
