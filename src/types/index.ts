export type UserRole = 'customer' | 'restaurant_owner' | 'admin';

export interface Profile {
  id: string;
  role: UserRole;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Restaurant {
  id: string;
  owner_id: string | null;
  name: string;
  description: string | null;
  cuisine_type: string | null;
  address: string | null;
  city: string | null;
  logo_url: string | null;
  banner_url: string | null;
  phone: string | null;
  email: string | null;
  rating: number;
  review_count: number;
  min_order: number;
  delivery_fee: number;
  delivery_time: string;
  status: 'pending' | 'approved' | 'rejected';
  opening_hours: Record<string, string> | null;
  commission_rate: number;
  created_at: string;
  updated_at: string;
}

export interface MenuItem {
  id: string;
  restaurant_id: string;
  name: string;
  description: string | null;
  price: number;
  category: string;
  image_url: string | null;
  available: boolean;
  featured: boolean;
  created_at: string;
  updated_at: string;
}

export type OrderStatus = 'pending' | 'accepted' | 'preparing' | 'out_for_delivery' | 'delivered' | 'cancelled';
export type PaymentMethod = 'card' | 'upi' | 'cod';
export type PaymentStatus = 'pending' | 'completed' | 'failed';

export interface Order {
  id: string;
  customer_id: string | null;
  restaurant_id: string | null;
  customer_name: string;
  customer_phone: string | null;
  customer_address: string;
  status: OrderStatus;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  subtotal: number;
  delivery_fee: number;
  total: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
  restaurants?: Restaurant;
  order_items?: OrderItem[];
}

export interface OrderItem {
  id: string;
  order_id: string;
  menu_item_id: string | null;
  item_name: string;
  item_price: number;
  quantity: number;
  subtotal: number;
  created_at: string;
}

export interface Transaction {
  id: string;
  order_id: string | null;
  restaurant_id: string | null;
  gross_amount: number;
  commission_rate: number;
  commission_amount: number;
  net_amount: number;
  status: 'pending' | 'completed' | 'failed';
  created_at: string;
}

export interface CartItem {
  menuItem: MenuItem;
  quantity: number;
}
