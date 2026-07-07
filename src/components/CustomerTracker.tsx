import { useState, useEffect } from 'react';
import { Order, OrderStatus } from '../types';
import { Sparkles, Star, ChevronRight, Lock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CustomerTrackerProps {
  order: Order | null;
  onGoToMenu: (category?: any) => void;
  onCallWaiter: () => void;
  waiterStatus: string;
  onCancelOrder?: (orderId: string) => void;
}

export default function CustomerTracker({
  order,
  onGoToMenu,
  onCallWaiter,
  waiterStatus,
  onCancelOrder
}: CustomerTrackerProps) {
  const [rating, setRating] = useState(0);
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);
  const [comments, setComments] = useState('');
  const [countdown, setCountdown] = useState(10); // 10 minutes default countdown

  // Simulating countdown decrement slowly
  useEffect(() => {
    if (order && order.status === 'preparing') {
      const timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            return 1;
          }
          return prev - 1;
        });
      }, 60000); // Decr every minute
      return () => clearInterval(timer);
    }
  }, [order]);

  if (!order) {
    return (
      <div class="bg-[#fff8f6] min-h-screen py-16 px-4 flex flex-col items-center justify-center text-center text-[#271814]">
        <div class="bg-white p-8 rounded-3xl border border-[#e4beb6]/40 max-w-md w-full shadow-md">
          <span class="material-symbols-outlined text-[#b51c01] text-6xl mb-4 animate-bounce">receipt_long</span>
          <h2 class="font-display font-bold text-xl mb-2">No Active Order</h2>
          <p class="text-xs text-[#5b403b] mb-6">
            You haven't placed an order yet. Scan the table QR or browse our delicious specialties!
          </p>
          <button 
            onClick={() => onGoToMenu()}
            class="w-full bg-[#b51c01] text-white py-3 rounded-full font-bold hover:bg-[#d9371b] transition-all shadow-md"
          >
            Browse Menu
          </button>
        </div>
      </div>
    );
  }

  // Determine active steps
  const steps: { label: string; icon: string; status: OrderStatus }[] = [
    { label: 'Received', icon: 'check_circle', status: 'received' },
    { label: 'Preparing', icon: 'skillet', status: 'preparing' },
    { label: 'Ready', icon: 'restaurant', status: 'ready' },
    { label: 'Served', icon: 'room_service', status: 'served' }
  ];

  const getStatusIndex = (status: OrderStatus) => {
    if (status === 'received') return 0;
    if (status === 'preparing') return 1;
    if (status === 'ready') return 2;
    if (status === 'served') return 3;
    return 0;
  };

  const activeIndex = getStatusIndex(order.status);

  const handleSubmitFeedback = () => {
    if (rating > 0) {
      setFeedbackSubmitted(true);
    }
  };

  return (
    <div id="customer-tracker" class="bg-[#fff8f6] min-h-screen pb-32 text-[#271814] font-sans">
      {/* Header */}
      <header class="bg-[#fff8f6] border-b border-[#e4beb6]/30 sticky top-0 z-40">
        <div class="flex justify-between items-center px-4 md:px-6 h-16 w-full max-w-7xl mx-auto">
          <div class="flex items-center gap-1">
            <span class="material-symbols-outlined text-[#b51c01] text-2xl font-bold">restaurant_menu</span>
            <h1 class="font-display font-extrabold text-xl text-[#b51c01] tracking-tight">GourmetSync</h1>
          </div>
          <button class="hover:bg-[#fff0ee] p-2 rounded-full relative">
            <span class="material-symbols-outlined text-[#5b403b]">notifications</span>
            <span class="absolute top-1 right-1 w-2 h-2 bg-[#b51c01] rounded-full animate-ping"></span>
          </button>
        </div>
      </header>

      <main class="max-w-7xl mx-auto px-4 md:px-6 py-6 space-y-6">
        {/* Live Status Tracker Section */}
        <section class="bg-white rounded-2xl shadow-[0_4px_12px_rgba(0,0,0,0.04)] p-6 border border-[#e4beb6]/20">
          <div class="flex flex-col items-center mb-6 text-center">
            <span class="text-[10px] font-bold text-[#5b403b] uppercase tracking-widest mb-1">Live Status</span>
            <h2 class="font-display font-extrabold text-xl md:text-2xl text-[#271814]">
              {order.status === 'received' && 'Order Received'}
              {order.status === 'preparing' && 'Preparing your meal'}
              {order.status === 'ready' && 'Your order is ready!'}
              {order.status === 'served' && 'Your meal is served'}
            </h2>
          </div>

          {/* Progress Bar Line */}
          <div class="relative flex justify-between items-start w-full px-2 sm:px-6 mb-4">
            {/* Background Line */}
            <div class="absolute top-5 left-8 right-8 h-1 bg-[#fadcd6] -z-10 rounded-full"></div>
            {/* Colored Active Line */}
            <div 
              class="absolute top-5 left-8 h-1 bg-[#b51c01] transition-all duration-1000 -z-10 rounded-full" 
              style={{ width: `${(activeIndex / 3) * 100}%` }}
            ></div>

            {/* Steps Rendering */}
            {steps.map((step, index) => {
              const isCompleted = index < activeIndex;
              const isActive = index === activeIndex;
              const isPending = index > activeIndex;

              return (
                <div key={index} class="flex flex-col items-center gap-2 flex-1">
                  <div class="relative flex items-center justify-center">
                    {/* Active Pulse rings */}
                    {isActive && (
                      <div class="absolute w-12 h-12 rounded-full bg-[#b51c01]/10 animate-ping"></div>
                    )}
                    {isActive && (
                      <div class="absolute w-10 h-10 rounded-full border border-[#b51c01]/40 animate-pulse"></div>
                    )}
                    
                    <div 
                      class={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-500 z-10 ${
                        isCompleted 
                          ? 'bg-[#b51c01] text-white shadow-sm' 
                          : isActive 
                          ? 'bg-[#b51c01] text-white scale-110 shadow-md ring-4 ring-[#ffe9e5]' 
                          : 'bg-[#ffe9e5] text-[#5b403b] border border-[#e4beb6]/20'
                      }`}
                    >
                      <span class="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: isCompleted || isActive ? "'FILL' 1" : "'FILL' 0" }}>
                        {step.icon}
                      </span>
                    </div>
                  </div>
                  <span 
                    class={`text-[10px] font-bold uppercase tracking-wider text-center ${
                      isActive 
                        ? 'text-[#b51c01] font-extrabold' 
                        : isCompleted 
                        ? 'text-[#271814]' 
                        : 'text-[#5b403b] opacity-60'
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>

          <div class="text-center mt-6">
            <p class="text-xs text-[#5b403b] mb-4">
              {order.status === 'received' && "We have received your order. The chef is reviewing it now."}
              {order.status === 'preparing' && (
                <span>Estimated wait: <span class="font-bold text-[#b51c01] text-sm">8-{countdown} minutes</span></span>
              )}
              {order.status === 'ready' && "Your fresh order is hot and ready. The waiter is bringing it to your table!"}
              {order.status === 'served' && "Bon Appétit! We hope you love your dining experience."}
            </p>

            {(order.status === 'received' || order.status === 'preparing') && onCancelOrder && (
              <button
                onClick={() => {
                  if (confirm("Are you sure you want to cancel this order? This will free up your table and clear the order.")) {
                    onCancelOrder(order.id);
                  }
                }}
                class="px-5 py-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-full text-xs font-bold transition-all shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span class="material-symbols-outlined text-[14px]">cancel</span>
                <span>Cancel Order</span>
              </button>
            )}
          </div>
        </section>

        {/* Order Details Grid */}
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Itemized Invoice Receipt Panel */}
          <div class="lg:col-span-2 space-y-6">
            <section class="bg-white rounded-2xl p-6 border border-[#e4beb6]/30 shadow-sm">
              <div class="flex justify-between items-center mb-6 border-b border-[#e4beb6]/30 pb-4">
                <div>
                  <h3 class="font-display font-bold text-base text-[#271814]">Order #{order.orderNumber}</h3>
                  <p class="text-xs text-[#5b403b]">
                    Table {order.tableNumber} • {order.time}
                  </p>
                </div>
                <span class="px-4 py-1.5 bg-[#b51c01] text-white rounded-full text-[10px] font-extrabold tracking-widest shadow-sm">
                  PAID
                </span>
              </div>

              {/* Order Items */}
              <div class="space-y-4">
                {order.items.map((item, idx) => (
                  <div key={idx} class="flex justify-between items-center py-1 group">
                    <div class="flex gap-4 items-center">
                      <div class="w-12 h-12 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                        <img 
                          src={item.dish.image} 
                          alt={item.dish.name} 
                          class="w-full h-full object-cover" 
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <div>
                        <h4 class="font-sans font-bold text-sm text-[#271814]">{item.dish.name}</h4>
                        <p class="text-xs text-[#5b403b] italic">
                          {item.customization || 'No custom preferences'}
                        </p>
                      </div>
                    </div>
                    <div class="text-right flex-shrink-0 ml-4">
                      <p class="text-xs text-[#5b403b] font-medium">x{item.quantity}</p>
                      <p class="text-xs font-bold text-[#b51c01]">₹{(item.dish.price * item.quantity).toFixed(0)}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Calculations footer */}
              <div class="mt-8 pt-4 border-t-2 border-dashed border-[#e4beb6] space-y-2">
                <div class="flex justify-between text-xs text-[#5b403b]">
                  <span>Subtotal</span>
                  <span class="font-medium">₹{order.subtotal.toFixed(0)}</span>
                </div>
                <div class="flex justify-between text-xs text-[#5b403b]">
                  <span>Tax &amp; Service (16%)</span>
                  <span class="font-medium">₹{order.taxAndService.toFixed(0)}</span>
                </div>
                <div class="flex justify-between font-display font-bold text-base text-[#271814] pt-2 border-t border-[#e4beb6]/20">
                  <span>Total Paid</span>
                  <span class="text-[#b51c01] text-lg font-extrabold">₹{order.total.toFixed(0)}</span>
                </div>
              </div>
            </section>
          </div>

          {/* Sidebar controls */}
          <div class="space-y-6">
            {/* Call Waiter Card */}
            <section class="bg-[#b51c01] text-white rounded-2xl p-6 shadow-lg flex flex-col items-center text-center relative overflow-hidden group">
              <div class="absolute -right-8 -top-8 w-24 h-24 bg-white/5 rounded-full blur-xl group-hover:scale-150 transition-transform duration-500"></div>
              <span class="material-symbols-outlined text-[48px] mb-2 text-[#ffdad3]">person_alert</span>
              <h3 class="font-display font-bold text-lg mb-1">Need Help?</h3>
              <p class="text-xs text-[#ffdad3] opacity-90 mb-5 max-w-[240px]">
                Our team is ready to assist you. Tap below to notify your table server.
              </p>
              
              <button 
                onClick={onCallWaiter}
                class={`w-full py-3 rounded-full font-bold text-xs uppercase tracking-wider transition-all shadow-md active:scale-95 ${
                  waiterStatus === 'idle' 
                    ? 'bg-white text-[#b51c01] hover:bg-[#fff8f6]' 
                    : waiterStatus === 'calling'
                    ? 'bg-amber-400 text-amber-950 font-extrabold'
                    : 'bg-green-600 text-white font-extrabold'
                }`}
              >
                {waiterStatus === 'idle' && 'Call Waiter'}
                {waiterStatus === 'calling' && 'Calling server...'}
                {waiterStatus === 'notified' && 'Server Notified!'}
              </button>
            </section>

            {/* Quick Tip Section */}
            <section class="bg-[#ffe9e5] border border-[#e4beb6]/40 text-[#271814] rounded-2xl p-6 shadow-sm">
              <div class="flex items-center gap-2 mb-2 text-[#b51c01]">
                <span class="material-symbols-outlined font-bold text-lg">lightbulb</span>
                <h3 class="font-sans font-bold text-sm">Quick Tip</h3>
              </div>
              <p class="text-xs text-[#5b403b] leading-relaxed mb-4">
                While you wait, check out our Chef's Special dessert menu for a 10% discount on today's pairings.
              </p>
              <button 
                onClick={() => onGoToMenu('Desserts')}
                class="flex items-center gap-1 text-[10px] uppercase font-bold text-[#b51c01] hover:opacity-85 group"
              >
                View Dessert Menu 
                <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </button>
            </section>

            {/* Feedback Teaser Section */}
            <section class="relative bg-[#fff0ee] border border-[#e4beb6]/20 rounded-2xl p-6 shadow-sm overflow-hidden">
              {order.status !== 'served' && (
                <div class="absolute inset-0 bg-[#3e2c28]/5 backdrop-blur-[1px] flex items-center justify-center z-10">
                  <div class="bg-white/90 backdrop-blur-md px-4 py-2 rounded-full border border-[#e4beb6]/40 flex items-center gap-2 shadow-sm">
                    <Lock className="h-3.5 w-3.5 text-[#5b403b]" />
                    <span class="text-[10px] font-bold text-[#5b403b] uppercase">Locked until served</span>
                  </div>
                </div>
              )}

              <div class={`transition-opacity duration-300 ${order.status !== 'served' ? 'opacity-40' : 'opacity-100'}`}>
                <h4 class="font-display font-bold text-sm text-[#271814] mb-1">Feedback</h4>
                <p class="text-xs text-[#5b403b] mb-4">Rate your dining experience with us!</p>
                
                {feedbackSubmitted ? (
                  <div class="bg-green-50 text-green-800 p-3 rounded-xl border border-green-200 text-center">
                    <Star className="h-5 w-5 text-green-600 fill-green-600 mx-auto mb-1 animate-bounce" />
                    <span class="text-xs font-bold block">Thank you!</span>
                    <p class="text-[10px] opacity-90 mt-0.5">Your feedback has been submitted to management.</p>
                  </div>
                ) : (
                  <div class="space-y-3">
                    <div class="flex items-center justify-center gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          onClick={() => setRating(star)}
                          disabled={order.status !== 'served'}
                          class="p-1 text-gray-300 hover:text-amber-400 focus:outline-none transition-colors"
                        >
                          <Star 
                            className={`h-6 w-6 ${
                              star <= rating 
                                ? 'fill-amber-400 text-amber-400 scale-110' 
                                : 'text-gray-300'
                            } transition-transform`} 
                          />
                        </button>
                      ))}
                    </div>

                    {rating > 0 && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        className="space-y-2 pt-2"
                      >
                        <textarea
                          placeholder="Tell us what you liked or how we can improve..."
                          value={comments}
                          onChange={(e) => setComments(e.target.value)}
                          className="w-full text-xs p-3 bg-white border border-[#e4beb6]/40 focus:border-[#b51c01] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#b51c01] min-h-[60px]"
                        />
                        <button
                          onClick={handleSubmitFeedback}
                          class="w-full bg-[#b51c01] text-white py-2 rounded-xl text-xs font-bold hover:bg-[#d9371b] transition-all"
                        >
                          Submit Review
                        </button>
                      </motion.div>
                    )}
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
