export interface Dish {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  rating: number;
  category: 'Appetizers' | 'Mains' | 'Drinks' | 'Desserts' | 'Bestsellers';
  isVeg: boolean;
  isBestseller?: boolean;
  customization?: string;
}

export interface CartItem {
  dish: Dish;
  quantity: number;
  customization: string;
}

export type OrderStatus = 'received' | 'preparing' | 'ready' | 'served' | 'cancelled';

export interface Order {
  id: string;
  orderNumber: string;
  tableNumber: string;
  time: string;
  status: OrderStatus;
  items: CartItem[];
  subtotal: number;
  taxAndService: number;
  total: number;
  urgency?: 'none' | 'yellow' | 'red';
  type: 'Dine-in' | 'Takeaway';
  expedited?: boolean;
  createdAt: Date; // For sorting and urgency checking
}

export interface Table {
  id: string;
  name: string;
  status: 'occupied' | 'occupied-alert' | 'available' | 'blocked' | 'occupied-call';
  capacity: number;
  currentOrderId?: string;
}

export interface LiveActivity {
  id: string;
  orderId: string;
  table: string;
  itemsCount: number;
  total: number;
  status: OrderStatus;
  timeString: string;
}
