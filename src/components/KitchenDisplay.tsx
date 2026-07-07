import { useState, useEffect } from 'react';
import { Order, OrderStatus } from '../types';
import { Search, Bell, Clock, CheckCircle, Play, Check, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface KitchenDisplayProps {
  orders: Order[];
  onUpdateOrderStatus: (orderId: string, newStatus: OrderStatus) => void;
  onSelectRole: (role: string) => void;
  onCancelOrder?: (orderId: string) => void;
}

export default function KitchenDisplay({
  orders,
  onUpdateOrderStatus,
  onSelectRole,
  onCancelOrder
}: KitchenDisplayProps) {
  const [selectedFilter, setSelectedFilter] = useState<'All' | 'Starters' | 'Mains' | 'Desserts'>('All');
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  // Calculations
  const activeOrdersCount = orders.filter(o => o.status !== 'served').length;
  
  // Filtering orders by selected category
  const filteredOrders = orders.filter(order => {
    if (selectedFilter === 'All') return true;
    
    // Check if order contains at least one item matching the category
    return order.items.some(item => {
      if (selectedFilter === 'Starters') return item.dish.category === 'Appetizers';
      if (selectedFilter === 'Mains') return item.dish.category === 'Mains';
      if (selectedFilter === 'Desserts') return item.dish.category === 'Desserts';
      return false;
    });
  });

  // Handle item level checkbox toggling
  const handleToggleItemCheck = (orderId: string, idx: number) => {
    const key = `${orderId}-${idx}`;
    setCheckedItems(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Helper to determine order time color and urgency tag
  const getUrgencyDetails = (order: Order) => {
    const createdTime = order.createdAt ? new Date(order.createdAt).getTime() : Date.now();
    const minutesAgo = Math.floor((Date.now() - createdTime) / 60000);
    
    if (order.status === 'ready') return { borderClass: 'border-green-600', headerBg: 'bg-green-600 text-white', text: 'READY', clockColor: 'text-white' };
    
    if (minutesAgo >= 20) {
      return { borderClass: 'border-[#b51c01]', headerBg: 'bg-[#b51c01] text-white', text: `${minutesAgo}m ago`, clockColor: 'text-white animate-pulse' };
    } else if (minutesAgo >= 10) {
      return { borderClass: 'border-amber-500', headerBg: 'bg-amber-500 text-white', text: `${minutesAgo}m ago`, clockColor: 'text-white' };
    } else {
      return { borderClass: 'border-[#e4beb6]/50', headerBg: 'bg-[#fadcd6] text-[#271814]', text: `${minutesAgo}m ago`, clockColor: 'text-[#5b403b]' };
    }
  };

  return (
    <div id="kitchen-display" class="bg-[#fff8f6] min-h-screen text-[#271814] font-sans flex flex-col md:flex-row">
      
      {/* Sidebar - fixed left on desktop, matches screenshot */}
      <aside class="h-full w-[240px] fixed left-0 top-0 z-30 bg-[#fff8f6] border-r border-[#e4beb6]/40 flex-col py-6 hidden md:flex">
        <div class="font-display font-extrabold text-[#b51c01] px-6 text-xl mb-6">
          GourmetSync
        </div>
        
        <div class="px-4 mb-6">
          <div class="flex items-center gap-3 bg-[#ffe2dc] rounded-2xl p-3 border border-[#e4beb6]/30">
            <div class="w-10 h-10 rounded-full bg-[#b51c01] text-white flex items-center justify-center font-bold shadow-sm">
              <span class="material-symbols-outlined text-xl">person</span>
            </div>
            <div>
              <p class="font-sans font-bold text-xs text-[#271814]">Le Bistro KDS</p>
              <p class="text-[10px] text-[#5b403b] font-semibold">Kitchen Station</p>
            </div>
          </div>
        </div>

        <nav class="space-y-1">
          <button 
            onClick={() => onSelectRole('manager')}
            class="w-[calc(100%-1.5rem)] flex items-center gap-3 text-[#5b403b] hover:bg-[#ffe9e5] mx-3 px-4 py-2.5 rounded-xl transition-all font-semibold text-xs"
          >
            <span class="material-symbols-outlined text-lg">dashboard</span>
            <span>Dashboard</span>
          </button>
          
          <button 
            class="w-[calc(100%-1.5rem)] flex items-center gap-3 bg-[#b51c01] text-white mx-3 px-4 py-2.5 rounded-xl transition-all font-semibold text-xs shadow-md"
          >
            <span class="material-symbols-outlined text-lg">cable_car</span>
            <span>Live Orders</span>
          </button>

          <button 
            onClick={() => onSelectRole('customer-menu')}
            class="w-[calc(100%-1.5rem)] flex items-center gap-3 text-[#5b403b] hover:bg-[#ffe9e5] mx-3 px-4 py-2.5 rounded-xl transition-all font-semibold text-xs"
          >
            <span class="material-symbols-outlined text-lg">edit_note</span>
            <span>Guest Menu</span>
          </button>

          <button 
            class="w-[calc(100%-1.5rem)] flex items-center gap-3 text-[#5b403b] hover:bg-[#ffe9e5]/30 mx-3 px-4 py-2.5 rounded-xl opacity-40 cursor-not-allowed font-semibold text-xs"
          >
            <span class="material-symbols-outlined text-lg">inventory_2</span>
            <span>Inventory</span>
          </button>

          <button 
            class="w-[calc(100%-1.5rem)] flex items-center gap-3 text-[#5b403b] hover:bg-[#ffe9e5]/30 mx-3 px-4 py-2.5 rounded-xl opacity-40 cursor-not-allowed font-semibold text-xs"
          >
            <span class="material-symbols-outlined text-lg">grid_view</span>
            <span>Tables Layout</span>
          </button>
        </nav>

        <div class="mt-auto px-6 pt-4 border-t border-[#e4beb6]/30 text-[10px] text-[#5b403b]">
          <p>© 2024 GourmetSync SaaS</p>
        </div>
      </aside>

      {/* Main Content Pane */}
      <main class="flex-1 md:ml-[240px] flex flex-col min-h-screen overflow-x-hidden">
        {/* Top App Bar */}
        <header class="bg-[#fff8f6] border-b border-[#e4beb6]/30 flex justify-between items-center px-4 md:px-6 h-16 w-full sticky top-0 z-20 shrink-0">
          <div class="flex items-center gap-3">
            <span class="material-symbols-outlined text-[#b51c01] text-2xl font-bold">restaurant_menu</span>
            <h1 class="font-display font-bold text-lg md:text-xl text-[#271814] tracking-tight">Live Kitchen View</h1>
          </div>

          <div class="flex items-center gap-4">
            <div class="flex gap-1.5 items-center bg-[#fff0ee] px-4 py-1.5 rounded-full border border-[#e4beb6]/30 shadow-xs">
              <span class="w-2.5 h-2.5 bg-green-500 rounded-full animate-pulse"></span>
              <span class="text-[10px] font-bold text-[#5b403b] uppercase tracking-wider">System Online</span>
            </div>
            <button class="hover:bg-[#fff0ee] p-2 rounded-full relative">
              <span class="material-symbols-outlined text-[#5b403b]">notifications</span>
              <span class="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-[#b51c01] rounded-full"></span>
            </button>
          </div>
        </header>

        {/* Filters & Status Panel */}
        <div class="p-4 md:p-6 space-y-6 flex-grow">
          <div class="flex flex-wrap items-center justify-between gap-4 border-b border-[#e4beb6]/10 pb-4">
            {/* Category selection */}
            <div class="flex gap-2 overflow-x-auto hide-scrollbar py-1">
              {(['All', 'Starters', 'Mains', 'Desserts'] as const).map(filter => (
                <button
                  key={filter}
                  onClick={() => setSelectedFilter(filter)}
                  class={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all shadow-sm ${
                    selectedFilter === filter 
                      ? 'bg-[#b51c01] text-white scale-102' 
                      : 'bg-[#fadcd6] text-[#271814] hover:bg-[#e4beb6]/50'
                  }`}
                >
                  {filter} {filter === 'All' ? `(${filteredOrders.length})` : ''}
                </button>
              ))}
            </div>

            {/* Prep metrics */}
            <div class="flex items-center gap-4">
              <div class="text-right">
                <p class="text-[10px] font-bold text-[#5b403b] uppercase tracking-wider">Avg. Prep Time</p>
                <p class="font-display font-extrabold text-base md:text-lg text-[#b51c01]">18m 24s</p>
              </div>
              <div class="h-8 w-px bg-[#e4beb6]/40"></div>
              <div class="text-right">
                <p class="text-[10px] font-bold text-[#5b403b] uppercase tracking-wider">Active Orders</p>
                <p class="font-display font-extrabold text-base md:text-lg text-[#271814]">{activeOrdersCount}</p>
              </div>
            </div>
          </div>

          {/* Orders Cards Grid */}
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-6">
            <AnimatePresence mode="popLayout">
              {filteredOrders.length > 0 ? (
                filteredOrders.map(order => {
                  const urgency = getUrgencyDetails(order);
                  const isReady = order.status === 'ready';
                  const isServed = order.status === 'served';

                  return (
                    <motion.article 
                      key={order.id}
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: isReady ? 0.75 : 1, scale: 1 }}
                      exit={{ opacity: 0, y: -20, transition: { duration: 0.3 } }}
                      className={`bg-white rounded-2xl border-2 flex flex-col shadow-md overflow-hidden transition-all hover:shadow-lg duration-300 ${urgency.borderClass}`}
                    >
                      {/* Card Header */}
                      <div class={`p-4 flex justify-between items-center ${urgency.headerBg}`}>
                        <div>
                          <span class="text-[10px] font-bold uppercase tracking-wider opacity-90">ORDER #{order.orderNumber}</span>
                          <h2 class="font-display font-bold text-base md:text-lg leading-tight">
                            {order.type === 'Takeaway' ? 'Takeaway' : `Table ${order.tableNumber}`}
                          </h2>
                        </div>
                        <div class="text-right flex flex-col items-end">
                          <div class="flex items-center gap-1">
                            <span class="material-symbols-outlined text-sm font-semibold">schedule</span>
                            <span class="font-bold text-xs">{urgency.text}</span>
                          </div>
                          {order.expedited && (
                            <span class="text-[9px] bg-[#b51c01]/30 text-white font-extrabold px-2 py-0.5 rounded-full mt-1 uppercase tracking-wide ring-1 ring-white/20 animate-pulse">
                              Expedited
                            </span>
                          )}
                          {!order.expedited && (
                            <span class="text-[9px] bg-black/10 px-2 py-0.5 rounded-full mt-1 text-xs">
                              {order.type}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Items List */}
                      <div class="flex-1 p-4 space-y-4">
                        <ul class="space-y-3">
                          {order.items.map((item, idx) => {
                            const isItemChecked = !!checkedItems[`${order.id}-${idx}`];
                            const isRightCategory = selectedFilter === 'All' || 
                              (selectedFilter === 'Starters' && item.dish.category === 'Appetizers') ||
                              (selectedFilter === 'Mains' && item.dish.category === 'Mains') ||
                              (selectedFilter === 'Desserts' && item.dish.category === 'Desserts');

                            return (
                              <li 
                                key={idx} 
                                onClick={() => handleToggleItemCheck(order.id, idx)}
                                class={`flex items-start gap-3 cursor-pointer transition-all ${
                                  isItemChecked ? 'opacity-35 line-through' : ''
                                } ${isRightCategory ? 'opacity-100' : 'opacity-20'}`}
                              >
                                <div class="mt-0.5">
                                  <div class={`w-5 h-5 rounded flex items-center justify-center border transition-all ${
                                    isItemChecked 
                                      ? 'bg-[#b51c01] border-[#b51c01] text-white' 
                                      : 'border-[#e4beb6] text-transparent hover:border-[#b51c01]'
                                  }`}>
                                    <Check className="h-3 w-3" />
                                  </div>
                                </div>
                                <div class="flex-1 min-w-0">
                                  <div class="flex justify-between items-start gap-1">
                                    <p class="font-sans font-bold text-xs md:text-sm text-[#271814] break-words">
                                      {item.quantity}x {item.dish.name}
                                    </p>
                                    <span class={`text-[9px] font-bold px-1.5 py-0.2 rounded-sm ${
                                      item.dish.category === 'Appetizers' ? 'bg-[#fff0ee] text-[#b51c01]' : 
                                      item.dish.category === 'Mains' ? 'bg-blue-50 text-blue-700' : 'bg-purple-50 text-purple-700'
                                    }`}>
                                      {item.dish.category === 'Appetizers' ? 'Starters' : item.dish.category}
                                    </span>
                                  </div>
                                  {item.customization && (
                                    <p class="text-[10px] text-[#5b403b] italic break-words mt-0.5">
                                      {item.customization}
                                    </p>
                                  )}
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      </div>

                      {/* Card Actions Footer */}
                      <div class="p-3 grid grid-cols-2 gap-2 border-t border-[#e4beb6]/20 bg-[#fff0ee]/40">
                        {order.status === 'received' ? (
                          <>
                            <button 
                              onClick={() => onCancelOrder?.(order.id)}
                              class="col-span-1 border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 py-2 rounded-lg font-bold text-[10px] uppercase tracking-wider transition-all flex items-center justify-center gap-1 shadow-xs"
                            >
                              <span class="material-symbols-outlined text-[14px]">cancel</span>
                              <span>Cancel</span>
                            </button>
                            <button 
                              onClick={() => onUpdateOrderStatus(order.id, 'preparing')}
                              class="col-span-1 bg-[#b51c01] text-white py-2 rounded-lg font-bold text-[10px] uppercase tracking-wider hover:bg-[#d9371b] transition-colors shadow-xs"
                            >
                              Accept &amp; Cook
                            </button>
                          </>
                        ) : order.status === 'preparing' ? (
                          <>
                            <button 
                              onClick={() => onCancelOrder?.(order.id)}
                              class="col-span-1 border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 py-2 rounded-lg font-bold text-[10px] uppercase tracking-wider transition-all flex items-center justify-center gap-1 shadow-xs"
                            >
                              <span class="material-symbols-outlined text-[14px]">cancel</span>
                              <span>Cancel</span>
                            </button>
                            <button 
                              onClick={() => onUpdateOrderStatus(order.id, 'ready')}
                              class="col-span-1 bg-[#b51c01] text-white py-2 rounded-lg font-bold text-[10px] uppercase tracking-wider hover:brightness-110 transition-all shadow-xs"
                            >
                              Mark Ready
                            </button>
                          </>
                        ) : (
                          <>
                            <button 
                              onClick={() => onCancelOrder?.(order.id)}
                              class="col-span-1 border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 py-2 rounded-lg font-bold text-[10px] uppercase tracking-wider transition-all flex items-center justify-center gap-1 shadow-xs"
                            >
                              <span class="material-symbols-outlined text-[14px]">delete</span>
                              <span>Delete</span>
                            </button>
                            <button 
                              onClick={() => onUpdateOrderStatus(order.id, 'served')}
                              class="col-span-1 bg-[#1b1c1c] text-white py-2 rounded-lg font-bold text-[10px] uppercase tracking-wider hover:bg-[#271814] transition-all shadow-xs"
                            >
                              Mark Served
                            </button>
                          </>
                        )}
                      </div>
                    </motion.article>
                  );
                })
              ) : (
                <div class="col-span-full text-center py-24 text-[#5b403b]">
                  <span class="material-symbols-outlined text-5xl mb-2 opacity-50">skillet</span>
                  <p class="text-sm font-medium">All clear! No active orders in this kitchen station.</p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>
    </div>
  );

  function handleToggleAll(orderId: string) {
    const targetOrder = orders.find(o => o.id === orderId);
    if (!targetOrder) return;
    
    const newChecks = { ...checkedItems };
    targetOrder.items.forEach((_, idx) => {
      newChecks[`${orderId}-${idx}`] = true;
    });
    setCheckedItems(newChecks);
  }
}
