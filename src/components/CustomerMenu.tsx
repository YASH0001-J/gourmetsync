import { useState } from 'react';
import { Dish, CartItem } from '../types';
import { DISH_CATALOG } from '../data';
import { Search, Bell, ShoppingBag, Plus, Minus, Star, Heart } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CustomerMenuProps {
  cart: CartItem[];
  onAddToCart: (dish: Dish, quantity: number, customization: string) => void;
  onRemoveFromCart: (dishId: string, customization: string) => void;
  onCheckout: () => void;
  tableNumber: string;
  setTableNumber: (num: string) => void;
  onCallWaiter: () => void;
  waiterStatus: string;
  dishes?: Dish[];
}

export default function CustomerMenu({
  cart,
  onAddToCart,
  onRemoveFromCart,
  onCheckout,
  tableNumber,
  setTableNumber,
  onCallWaiter,
  waiterStatus,
  dishes
}: CustomerMenuProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | 'Bestsellers' | 'Appetizers' | 'Mains' | 'Drinks' | 'Desserts'>('All');
  const [selectedDishForCustomization, setSelectedDishForCustomization] = useState<Dish | null>(null);
  const [tempCustomization, setTempCustomization] = useState('');
  const [tempQuantity, setTempQuantity] = useState(1);
  const [likedDishes, setLikedDishes] = useState<Record<string, boolean>>({});
  const [showTableConfirmModal, setShowTableConfirmModal] = useState(true);

  const catalog = dishes || DISH_CATALOG;

  // Filters
  const filteredDishes = catalog.filter(dish => {
    const matchesSearch = dish.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          dish.description.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (selectedCategory === 'All') return matchesSearch;
    if (selectedCategory === 'Bestsellers') return matchesSearch && dish.isBestseller;
    return matchesSearch && dish.category === selectedCategory;
  });

  const cartItemsCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const cartSubtotal = cart.reduce((acc, item) => acc + (item.dish.price * item.quantity), 0);

  const handleOpenCustomization = (dish: Dish) => {
    // Set default customizations based on the screenshot examples
    let defaultCustom = '';
    if (dish.name.includes('Burger')) defaultCustom = 'Medium Rare, No Onions';
    if (dish.name.includes('Salad')) defaultCustom = 'Extra Virgin Olive Oil';
    if (dish.name.includes('Sparkler')) defaultCustom = 'With Fresh Mint';
    if (dish.name.includes('Risotto')) defaultCustom = '24-month aged parmesan';
    
    setTempCustomization(defaultCustom);
    setTempQuantity(1);
    setSelectedDishForCustomization(dish);
  };

  const handleConfirmAdd = () => {
    if (selectedDishForCustomization) {
      onAddToCart(selectedDishForCustomization, tempQuantity, tempCustomization);
      setSelectedDishForCustomization(null);
    }
  };

  const getDishQuantityInCart = (dishId: string) => {
    return cart
      .filter(item => item.dish.id === dishId)
      .reduce((acc, item) => acc + item.quantity, 0);
  };

  const toggleLike = (id: string) => {
    setLikedDishes(prev => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div id="customer-menu" class="bg-[#fff8f6] min-h-screen pb-36 text-[#271814] font-sans">
      {/* Header Bar */}
      <header class="bg-[#fff8f6]/95 backdrop-blur-md border-b border-[#e4beb6] sticky top-0 z-40">
        <div class="flex justify-between items-center px-4 md:px-6 h-16 w-full max-w-7xl mx-auto">
          <div class="flex items-center gap-2">
            <span class="material-symbols-outlined text-[#b51c01] text-2xl font-bold">restaurant_menu</span>
            <div class="flex flex-col">
              <h1 class="font-display font-bold text-lg md:text-xl text-[#b51c01] tracking-tight leading-tight">Le Bistro</h1>
              <div class="flex items-center gap-1 text-[10px] text-[#5b403b] font-medium leading-none">
                <span>Main St.</span>
                <span class="opacity-40">•</span>
                <div class="flex items-center gap-0.5">
                  <span class="bg-[#d9371b]/10 text-[#b51c01] px-1 py-0.2 rounded font-bold uppercase tracking-wider text-[9px]">
                    Table
                  </span>
                  <select 
                    value={tableNumber} 
                    onChange={(e) => setTableNumber(e.target.value)}
                    class="bg-transparent border-none text-[#b51c01] font-bold p-0 text-[10px] focus:ring-0 cursor-pointer underline decoration-[#b51c01]/40"
                  >
                    {['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'].map((n) => (
                      <option key={n} value={n}>Table {n}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
          
          <div class="flex items-center gap-2">
            <button 
              onClick={onCallWaiter}
              class={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold shadow-sm transition-all duration-300 ${
                waiterStatus === 'idle' 
                  ? 'bg-[#ffe9e5] text-[#b51c01] hover:bg-[#ffe2dc]' 
                  : waiterStatus === 'calling'
                  ? 'bg-amber-100 text-amber-800 animate-pulse'
                  : 'bg-green-100 text-green-800'
              }`}
            >
              <span class="material-symbols-outlined text-sm">support_agent</span>
              <span class="hidden sm:inline">
                {waiterStatus === 'idle' && 'Call Waiter'}
                {waiterStatus === 'calling' && 'Calling...'}
                {waiterStatus === 'notified' && 'Waiter Notified'}
              </span>
              <span class="sm:hidden">
                {waiterStatus === 'idle' && 'Call'}
                {waiterStatus === 'calling' && 'Calling'}
                {waiterStatus === 'notified' && 'Notified'}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main class="max-w-7xl mx-auto px-4 md:px-6 py-6 space-y-6">
        {/* Search & Filter Area */}
        <div class="space-y-4">
          <div class="relative group">
            <div class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-[#5b403b] opacity-70" />
            </div>
            <input 
              type="text"
              placeholder="Search for your favorite dish..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              class="w-full h-12 pl-11 pr-4 bg-[#fff0ee] border border-transparent focus:border-[#e4beb6] rounded-full text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#b51c01]/20 text-[#271814] transition-all"
            />
          </div>

          {/* Category Chips Carousel */}
          <div class="flex gap-2 overflow-x-auto hide-scrollbar -mx-4 px-4 py-1">
            {(['All', 'Bestsellers', 'Appetizers', 'Mains', 'Drinks', 'Desserts'] as const).map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                class={`flex-shrink-0 px-5 py-2 rounded-full font-sans text-xs font-bold transition-all shadow-sm ${
                  selectedCategory === category 
                    ? 'bg-[#b51c01] text-white scale-105' 
                    : 'bg-[#ffe9e5] text-[#271814] hover:bg-[#ffe2dc]'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        {/* Our Specialties Section */}
        <div>
          <h2 class="font-display font-bold text-xl md:text-2xl text-[#271814] mb-4">
            {selectedCategory === 'All' ? 'Our Specialties' : selectedCategory}
          </h2>

          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredDishes.length > 0 ? (
              filteredDishes.map((dish) => {
                const qtyInCart = getDishQuantityInCart(dish.id);
                const isLiked = !!likedDishes[dish.id];

                return (
                  <article 
                    key={dish.id} 
                    class="bg-white rounded-2xl overflow-hidden border border-[#e4beb6]/30 shadow-[0_4px_12px_rgba(0,0,0,0.04)] hover:shadow-lg transition-all duration-300 flex flex-col group"
                  >
                    {/* Image Area */}
                    <div class="relative h-48 sm:h-52 overflow-hidden bg-gray-100">
                      <img 
                        src={dish.image} 
                        alt={dish.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        referrerPolicy="no-referrer"
                      />
                      
                      {/* Veg/Non-Veg Dot Badge */}
                      <div class="absolute top-3 right-3 flex gap-2">
                        <button 
                          onClick={(e) => { e.stopPropagation(); toggleLike(dish.id); }}
                          class="bg-white/90 backdrop-blur-sm p-1.5 rounded-full shadow-sm text-gray-500 hover:text-red-500 transition-colors"
                        >
                          <Heart className={`h-4 w-4 ${isLiked ? 'fill-red-500 text-red-500' : ''}`} />
                        </button>
                        <span class="bg-white/90 backdrop-blur-sm p-1.5 rounded-full shadow-sm flex items-center justify-center">
                          <span class={`w-3 h-3 rounded-full border flex items-center justify-center ${
                            dish.isVeg 
                              ? 'bg-green-600 border-green-700/35' 
                              : 'bg-red-600 border-red-700/35'
                          }`}>
                            <span class="w-1.5 h-1.5 rounded-full bg-white"></span>
                          </span>
                        </span>
                      </div>

                      {dish.isBestseller && (
                        <div class="absolute bottom-3 left-3 bg-[#b51c01] text-white font-sans text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">
                          POPULAR
                        </div>
                      )}
                    </div>

                    {/* Description Area */}
                    <div class="p-4 flex flex-col flex-grow">
                      <div class="flex justify-between items-start gap-2 mb-1">
                        <h3 class="font-sans font-bold text-sm md:text-base text-[#271814] group-hover:text-[#b51c01] transition-colors">
                          {dish.name}
                        </h3>
                        <span class="font-sans font-bold text-[#b51c01] text-sm md:text-base">
                          ₹{dish.price}
                        </span>
                      </div>

                      <p class="text-[#5b403b] text-xs leading-relaxed mb-4 flex-grow line-clamp-2">
                        {dish.description}
                      </p>

                      <div class="flex items-center justify-between mt-auto pt-2 border-t border-[#e4beb6]/20">
                        <div class="flex items-center gap-1">
                          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                          <span class="text-xs font-semibold text-[#271814]">{dish.rating.toFixed(1)}</span>
                        </div>

                        {qtyInCart > 0 ? (
                          <div class="flex items-center bg-[#fff0ee] rounded-full p-1 gap-3 border border-[#e4beb6]/30">
                            <button 
                              onClick={() => handleOpenCustomization(dish)}
                              class="w-8 h-8 rounded-full bg-[#b51c01] text-white hover:bg-[#d9371b] transition-colors flex items-center justify-center shadow-sm"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                            <span class="font-bold text-xs w-4 text-center">{qtyInCart}</span>
                            <button 
                              onClick={() => {
                                // Find any item in cart for this dish and decrement
                                const match = cart.find(item => item.dish.id === dish.id);
                                if (match) onRemoveFromCart(dish.id, match.customization);
                              }}
                              class="w-8 h-8 rounded-full bg-white text-[#5b403b] hover:bg-red-50 hover:text-[#b51c01] transition-colors flex items-center justify-center shadow-sm border border-[#e4beb6]/30"
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <button 
                            onClick={() => handleOpenCustomization(dish)}
                            class="bg-[#b51c01] text-white px-4 py-1.5 rounded-full font-sans text-xs font-bold hover:bg-[#d9371b] transition-all flex items-center gap-1 shadow-md hover:scale-102"
                          >
                            <Plus className="h-3.5 w-3.5" /> Add
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })
            ) : (
              <div class="col-span-full text-center py-12 text-[#5b403b]">
                <span class="material-symbols-outlined text-4xl mb-2 opacity-50">search_off</span>
                <p class="text-sm font-medium">No dishes found matching your search.</p>
              </div>
            )}
          </div>
        </div>

        {/* Quick Desserts Grid if showing "All" */}
        {selectedCategory === 'All' && (
          <div class="pt-6 border-t border-[#e4beb6]/20">
            <h2 class="font-display font-bold text-xl text-[#271814] mb-4">Desserts &amp; Pairings</h2>
            <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
              {catalog.filter(d => d.category === 'Desserts').map(dish => {
                const qty = getDishQuantityInCart(dish.id);
                return (
                  <div key={dish.id} class="bg-white rounded-xl p-3 border border-[#e4beb6]/20 shadow-sm flex flex-col">
                    <div class="h-28 rounded-lg overflow-hidden mb-2 bg-gray-100">
                      <img src={dish.image} alt={dish.name} class="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                    <h4 class="font-semibold text-xs text-[#271814] mb-1 leading-tight line-clamp-1">{dish.name}</h4>
                    <span class="text-[#b51c01] font-bold text-xs">₹{dish.price}</span>
                    <button 
                      onClick={() => handleOpenCustomization(dish)}
                      class="mt-2 w-full py-1.5 bg-[#ffe9e5] text-[#b51c01] font-bold text-[10px] uppercase hover:bg-[#b51c01] hover:text-white rounded transition-all duration-300"
                    >
                      {qty > 0 ? `In Basket (${qty})` : 'Add To Order'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* Floating View Basket Sticky Bar */}
      <AnimatePresence>
        {cartItemsCount > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: 50, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 50, x: '-50%' }}
            className="fixed bottom-20 md:bottom-8 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-[500px] z-50"
          >
            <div 
              onClick={onCheckout}
              class="bg-[#b51c01] hover:bg-[#d9371b] text-white rounded-2xl p-4 shadow-[0_8px_24px_rgba(181,28,1,0.24)] flex items-center justify-between cursor-pointer active:scale-98 transition-all duration-200"
            >
              <div class="flex items-center gap-3">
                <div class="bg-white/20 w-10 h-10 rounded-full flex items-center justify-center relative">
                  <ShoppingBag className="h-5 w-5" />
                  <span class="absolute -top-1 -right-1 bg-white text-[#b51c01] text-[10px] font-extrabold w-4.5 h-4.5 rounded-full flex items-center justify-center shadow-sm">
                    {cartItemsCount}
                  </span>
                </div>
                <div class="flex flex-col">
                  <span class="font-sans text-[10px] opacity-80 uppercase font-extrabold tracking-wider">View Basket</span>
                  <span class="font-bold text-sm">
                    {cartItemsCount} Item{cartItemsCount > 1 ? 's' : ''} Added
                  </span>
                </div>
              </div>
              
              <div class="text-right">
                <span class="font-display font-extrabold text-xl">₹{cartSubtotal}</span>
                <span class="block text-[10px] opacity-70">Plus taxes &amp; service</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Action Button (Quick Help Call Waiter) on Mobile */}
      <button 
        onClick={onCallWaiter}
        className={`fixed bottom-40 right-6 w-14 h-14 rounded-full flex items-center justify-center shadow-xl z-40 md:hidden transition-all duration-300 ${
          waiterStatus === 'idle' 
            ? 'bg-[#1b1c1c] text-[#ffdad3]' 
            : waiterStatus === 'calling'
            ? 'bg-amber-500 text-white animate-bounce'
            : 'bg-green-600 text-white'
        }`}
      >
        <span class="material-symbols-outlined text-[24px]">support_agent</span>
      </button>

      {/* Customizable Item Modal */}
      <AnimatePresence>
        {selectedDishForCustomization && (
          <div class="fixed inset-0 z-50 overflow-y-auto">
            <div class="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
              <div class="fixed inset-0 transition-opacity" aria-hidden="true" onClick={() => setSelectedDishForCustomization(null)}>
                <div class="absolute inset-0 bg-[#3e2c28]/60 backdrop-blur-xs"></div>
              </div>

              {/* Modal Content */}
              <span class="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
              <motion.div 
                initial={{ opacity: 0, scale: 0.95, y: 50 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 50 }}
                className="relative z-10 inline-block align-bottom bg-white rounded-3xl text-left overflow-hidden shadow-2xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full w-full"
              >
                {/* Image */}
                <div class="h-48 overflow-hidden bg-gray-100 relative">
                  <img src={selectedDishForCustomization.image} alt={selectedDishForCustomization.name} class="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  <div class="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent"></div>
                  <div class="absolute bottom-4 left-4 text-white">
                    <span class="text-[10px] font-bold bg-[#b51c01] text-white px-2.5 py-1 rounded-full uppercase tracking-wider">
                      {selectedDishForCustomization.category}
                    </span>
                    <h3 class="font-display font-bold text-lg mt-1">{selectedDishForCustomization.name}</h3>
                  </div>
                  <button 
                    onClick={() => setSelectedDishForCustomization(null)}
                    class="absolute top-4 right-4 w-8 h-8 rounded-full bg-black/40 text-white flex items-center justify-center hover:bg-black/60"
                  >
                    <span class="material-symbols-outlined text-sm">close</span>
                  </button>
                </div>

                <div class="p-6 space-y-4">
                  {/* Description */}
                  <p class="text-xs text-[#5b403b] leading-relaxed">
                    {selectedDishForCustomization.description}
                  </p>

                  {/* Customizable field */}
                  <div class="space-y-1.5">
                    <label class="block text-xs font-bold uppercase tracking-wider text-[#271814]">
                      Special Instructions
                    </label>
                    <input 
                      type="text" 
                      placeholder="e.g. Medium Rare, No Onions, Extra sauce..."
                      value={tempCustomization}
                      onChange={(e) => setTempCustomization(e.target.value)}
                      class="w-full px-4 py-2 bg-[#fff8f6] border border-[#e4beb6]/40 focus:border-[#b51c01] rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#b51c01]"
                    />
                    <span class="text-[10px] text-[#5b403b] block">Let our chefs know how you'd like your dish prepared.</span>
                  </div>

                  {/* Pricing and Quantity */}
                  <div class="flex items-center justify-between pt-4 border-t border-[#e4beb6]/20">
                    <div>
                      <span class="text-[10px] font-bold text-[#5b403b] uppercase">Subtotal</span>
                      <p class="font-display font-bold text-xl text-[#b51c01]">
                        ₹{selectedDishForCustomization.price * tempQuantity}
                      </p>
                    </div>

                    <div class="flex items-center gap-4 bg-[#fff0ee] rounded-full p-1 border border-[#e4beb6]/30">
                      <button 
                        onClick={() => setTempQuantity(prev => Math.max(1, prev - 1))}
                        class="w-8 h-8 rounded-full bg-white text-[#271814] flex items-center justify-center border border-[#e4beb6]/30 shadow-sm"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span class="font-bold text-sm w-4 text-center">{tempQuantity}</span>
                      <button 
                        onClick={() => setTempQuantity(prev => prev + 1)}
                        class="w-8 h-8 rounded-full bg-[#b51c01] text-white flex items-center justify-center shadow-sm"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Add button */}
                  <div class="pt-2">
                    <button 
                      onClick={handleConfirmAdd}
                      class="w-full bg-[#b51c01] text-white py-3 rounded-full font-bold hover:bg-[#d9371b] transition-all flex items-center justify-center gap-2 shadow-lg"
                    >
                      <ShoppingBag className="h-4 w-4" /> Add to Order
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Table Selection Pop-up Modal */}
      <AnimatePresence>
        {showTableConfirmModal && (
          <div className="fixed inset-0 z-[60] overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen p-4 text-center">
              <div className="fixed inset-0 transition-opacity" aria-hidden="true">
                <div className="absolute inset-0 bg-[#3e2c28]/70 backdrop-blur-md"></div>
              </div>

              <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="relative z-10 inline-block bg-white rounded-3xl p-6 md:p-8 text-center overflow-hidden shadow-2xl transform transition-all sm:max-w-md sm:w-full w-full border border-[#e4beb6]/30"
              >
                <div className="mx-auto w-16 h-16 rounded-full bg-[#ffe9e5] text-[#b51c01] flex items-center justify-center mb-4 shadow-sm animate-bounce">
                  <span className="material-symbols-outlined text-3xl">table_restaurant</span>
                </div>

                <h3 className="font-display font-extrabold text-xl text-[#b51c01] tracking-tight">Confirm Your Table</h3>
                <p className="text-xs text-[#5b403b] mt-2 mb-6 leading-relaxed">
                  Welcome to <strong>Le Bistro</strong>! Please select or confirm your table number below to start browsing the gourmet menu and placing orders.
                </p>

                {/* Table Grid Selection */}
                <div className="grid grid-cols-3 gap-3 mb-6">
                  {['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'].map((n) => {
                    const isSelected = tableNumber === n || tableNumber === `T${n}` || `T${tableNumber}` === n;
                    return (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setTableNumber(n)}
                        className={`py-3.5 rounded-2xl font-bold text-sm transition-all duration-300 flex flex-col items-center justify-center gap-1 border cursor-pointer ${
                          isSelected 
                            ? 'bg-[#b51c01] text-white border-[#b51c01] scale-105 shadow-md shadow-[#b51c01]/20 font-extrabold' 
                            : 'bg-[#fff8f6] text-[#271814] border-[#e4beb6]/40 hover:bg-[#ffe9e5] hover:border-[#e4beb6]'
                        }`}
                      >
                        <span className="text-[10px] opacity-70 uppercase tracking-wider">Table</span>
                        <span className="text-lg leading-none">{n}</span>
                      </button>
                    );
                  })}
                </div>

                <button
                  onClick={() => setShowTableConfirmModal(false)}
                  className="w-full bg-[#b51c01] text-white py-3.5 rounded-full font-bold hover:bg-[#d9371b] transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-xl cursor-pointer text-sm"
                >
                  <span className="material-symbols-outlined text-base">restaurant</span>
                  <span>Confirm &amp; Explore Menu</span>
                </button>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
