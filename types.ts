export type MenuCategory = 'food' | 'beverage' | 'amenity';

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  price: number;
  description: string;
  available: boolean;
  imageUrl?: string;
}

export interface OrderItem {
  id: string;
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
}

export type OrderStatus = 'received' | 'preparing' | 'ready' | 'served' | 'cancelled';

export interface Order {
  id: string;
  tableNumber: string; // e.g., "Table 3" or "Room 102"
  type: 'dining' | 'room_service' | 'amenity';
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  createdAt: string; // ISO String
  specialInstructions?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  stock: number;
  unit: string; // e.g. "pcs", "kg", "bottles", "packets"
  minStock: number;
}

export interface TableConfig {
  totalTables: number;
  prefix: 'Table' | 'Room';
}

export interface DashboardStats {
  todaySales: number;
  monthlySales: number;
  completedOrdersCount: number;
  pendingOrdersCount: number;
}
