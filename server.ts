import express from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { MenuItem, Order, InventoryItem, TableConfig } from "./src/types.js";

const app = express();
const PORT = 3000;

app.use(express.json());

// In-Memory/JSON Database State
const DB_FILE_PATH = path.join(process.cwd(), "db_store.json");

interface DBStore {
  menu: MenuItem[];
  orders: Order[];
  inventory: InventoryItem[];
  config: TableConfig;
}

const DEFAULT_MENU: MenuItem[] = [
  {
    id: "m1",
    name: "Shreeji Special Paneer Tikka",
    category: "food",
    price: 12.99,
    description: "Fresh cottage cheese cubes marinated in special tandoori spices and grilled with bell peppers.",
    available: true,
    imageUrl: "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=500&auto=format&fit=crop&q=60"
  },
  {
    id: "m2",
    name: "Dal Makhani",
    category: "food",
    price: 10.99,
    description: "Slow-cooked black lentils in creamy tomato gravy topped with fresh churned butter.",
    available: true,
    imageUrl: "https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?w=500&auto=format&fit=crop&q=60"
  },
  {
    id: "m3",
    name: "Butter Naan",
    category: "food",
    price: 2.49,
    description: "Soft, pillowy leavened flatbread freshly baked in tandoor and brushed with butter.",
    available: true,
    imageUrl: "https://images.unsplash.com/photo-1601050690597-df056fb4ce78?w=500&auto=format&fit=crop&q=60"
  },
  {
    id: "m4",
    name: "Veg Club Sandwich",
    category: "food",
    price: 6.99,
    description: "Double-decker toasted sandwich with crisp garden greens, cheddar slice, and eggless mayo.",
    available: true,
    imageUrl: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=500&auto=format&fit=crop&q=60"
  },
  {
    id: "m5",
    name: "Crispy French Fries",
    category: "food",
    price: 4.49,
    description: "Golden premium potato fries seasoned with sea salt, served with spicy dip.",
    available: true,
    imageUrl: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500&auto=format&fit=crop&q=60"
  },
  {
    id: "m6",
    name: "Masala Chai",
    category: "beverage",
    price: 1.99,
    description: "Traditional Indian tea brewed with fresh ginger, crushed cardamom, and sweet milk.",
    available: true,
    imageUrl: "https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=500&auto=format&fit=crop&q=60"
  },
  {
    id: "m7",
    name: "Mango Lassi",
    category: "beverage",
    price: 3.49,
    description: "Rich yogurt smoothie blended with ripe sweet Alphonso mangoes and cardamom hint.",
    available: true,
    imageUrl: "https://images.unsplash.com/photo-1553530666-ba11a7da3888?w=500&auto=format&fit=crop&q=60"
  },
  {
    id: "m8",
    name: "Cold Coffee with Vanilla Ice-Cream",
    category: "beverage",
    price: 4.99,
    description: "Blended espresso shot with chilled milk, topped with a premium scoop of vanilla bean cream.",
    available: true,
    imageUrl: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=500&auto=format&fit=crop&q=60"
  },
  {
    id: "m9",
    name: "Fresh Towels Set",
    category: "amenity",
    price: 0.00,
    description: "Two complementary extra-large, ultra-plush organic cotton bath towels delivered to your room.",
    available: true,
    imageUrl: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=500&auto=format&fit=crop&q=60"
  },
  {
    id: "m10",
    name: "Luxury Grooming Dental Kit",
    category: "amenity",
    price: 0.00,
    description: "Complementary charcoal toothbrush, mint gel toothpaste, grooming comb, razor, and shaving cream.",
    available: true,
    imageUrl: "https://images.unsplash.com/photo-1607613009820-a29f7bb81c04?w=500&auto=format&fit=crop&q=60"
  },
  {
    id: "m11",
    name: "Complementary Spring Water",
    category: "amenity",
    price: 0.00,
    description: "Two sealed 1-Liter bottles of natural high-altitude spring mineral water.",
    available: true,
    imageUrl: "https://images.unsplash.com/photo-1608889175123-8ec330b86f84?w=500&auto=format&fit=crop&q=60"
  },
  {
    id: "m12",
    name: "Comfort Pillow & Duvet Set",
    category: "amenity",
    price: 0.00,
    description: "One additional ergonomic down-feather pillow and a lightweight microfiber clean duvet.",
    available: true,
    imageUrl: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=500&auto=format&fit=crop&q=60"
  }
];

const DEFAULT_INVENTORY: InventoryItem[] = [
  { id: "i1", name: "Paneer (Cottage Cheese)", stock: 15, unit: "kg", minStock: 5 },
  { id: "i2", name: "Urad Dal (Black Lentils)", stock: 30, unit: "kg", minStock: 10 },
  { id: "i3", name: "Refined Wheat Flour (Maida)", stock: 50, unit: "kg", minStock: 15 },
  { id: "i4", name: "Fresh Bath Towels", stock: 80, unit: "pcs", minStock: 20 },
  { id: "i5", name: "Charcoal Toothbrush Kit", stock: 120, unit: "pcs", minStock: 30 },
  { id: "i6", name: "Complementary Water Bottles", stock: 240, unit: "bottles", minStock: 50 },
  { id: "i7", name: "Premium Coffee Beans", stock: 8, unit: "kg", minStock: 2 },
  { id: "i8", name: "Mango Pulp Cans", stock: 18, unit: "pcs", minStock: 5 }
];

const DEFAULT_CONFIG: TableConfig = {
  totalTables: 20,
  prefix: "Table"
};

let db: DBStore = {
  menu: DEFAULT_MENU,
  orders: [],
  inventory: DEFAULT_INVENTORY,
  config: DEFAULT_CONFIG
};

// Helper to save and load state
function loadDatabase() {
  try {
    if (fs.existsSync(DB_FILE_PATH)) {
      const data = fs.readFileSync(DB_FILE_PATH, "utf-8");
      const parsed = JSON.parse(data);
      db = {
        menu: parsed.menu || DEFAULT_MENU,
        orders: parsed.orders || [],
        inventory: parsed.inventory || DEFAULT_INVENTORY,
        config: parsed.config || DEFAULT_CONFIG
      };
      console.log("Database successfully loaded from file store.");
    } else {
      saveDatabase();
    }
  } catch (err) {
    console.error("Error reading db_store.json, using defaults.", err);
  }
}

function saveDatabase() {
  try {
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(db, null, 2), "utf-8");
  } catch (err) {
    console.error("Error saving to db_store.json", err);
  }
}

// Initialize database
loadDatabase();

// API Endpoints

// 1. Table Config API
app.get("/api/config", (req, res) => {
  res.json(db.config);
});

app.put("/api/config", (req, res) => {
  const { totalTables, prefix } = req.body;
  if (totalTables !== undefined && totalTables > 0) {
    db.config.totalTables = Math.min(Number(totalTables), 100); // capped at 100
  }
  if (prefix === "Table" || prefix === "Room") {
    db.config.prefix = prefix;
  }
  saveDatabase();
  res.json(db.config);
});

// 2. Menu API
app.get("/api/menu", (req, res) => {
  res.json(db.menu);
});

app.post("/api/menu", (req, res) => {
  const { name, category, price, description, available, imageUrl } = req.body;
  if (!name || !category || price === undefined) {
    return res.status(400).json({ error: "Missing required fields" });
  }
  const newItem: MenuItem = {
    id: "m_" + Date.now(),
    name,
    category,
    price: Number(price),
    description: description || "",
    available: available !== undefined ? !!available : true,
    imageUrl: imageUrl || ""
  };
  db.menu.push(newItem);
  saveDatabase();
  res.status(201).json(newItem);
});

app.put("/api/menu/:id", (req, res) => {
  const { id } = req.params;
  const { name, category, price, description, available, imageUrl } = req.body;
  const index = db.menu.findIndex(item => item.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "Menu item not found" });
  }
  db.menu[index] = {
    ...db.menu[index],
    name: name !== undefined ? name : db.menu[index].name,
    category: category !== undefined ? category : db.menu[index].category,
    price: price !== undefined ? Number(price) : db.menu[index].price,
    description: description !== undefined ? description : db.menu[index].description,
    available: available !== undefined ? !!available : db.menu[index].available,
    imageUrl: imageUrl !== undefined ? imageUrl : db.menu[index].imageUrl
  };
  saveDatabase();
  res.json(db.menu[index]);
});

app.delete("/api/menu/:id", (req, res) => {
  const { id } = req.params;
  const initialLength = db.menu.length;
  db.menu = db.menu.filter(item => item.id !== id);
  if (db.menu.length === initialLength) {
    return res.status(404).json({ error: "Menu item not found" });
  }
  saveDatabase();
  res.json({ success: true, message: "Item deleted successfully" });
});

// 3. Orders API
app.get("/api/orders", (req, res) => {
  res.json(db.orders);
});

app.post("/api/orders", (req, res) => {
  const { tableNumber, type, items, specialInstructions } = req.body;
  if (!tableNumber || !type || !items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Invalid order request details" });
  }

  const orderItems = items.map((it: any) => ({
    id: "oi_" + Math.random().toString(36).substring(2, 9),
    menuItemId: it.menuItemId,
    name: it.name,
    price: Number(it.price),
    quantity: Number(it.quantity)
  }));

  const totalAmount = orderItems.reduce((acc, item) => acc + (item.price * item.quantity), 0);

  const newOrder: Order = {
    id: "ORD-" + Math.floor(1000 + Math.random() * 9000),
    tableNumber,
    type,
    items: orderItems,
    totalAmount: Number(totalAmount.toFixed(2)),
    status: "received",
    createdAt: new Date().toISOString(),
    specialInstructions: specialInstructions || ""
  };

  db.orders.unshift(newOrder); // Add to beginning
  saveDatabase();
  res.status(201).json(newOrder);
});

app.put("/api/orders/:id/status", (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const validStatuses = ["received", "preparing", "ready", "served", "cancelled"];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: "Invalid order status code" });
  }

  const index = db.orders.findIndex(ord => ord.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "Order not found" });
  }

  db.orders[index].status = status as any;
  saveDatabase();
  res.json(db.orders[index]);
});

// 4. Inventory API
app.get("/api/inventory", (req, res) => {
  res.json(db.inventory);
});

app.put("/api/inventory/:id", (req, res) => {
  const { id } = req.params;
  const { stock, name, unit, minStock } = req.body;
  const index = db.inventory.findIndex(item => item.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "Inventory item not found" });
  }

  if (stock !== undefined) db.inventory[index].stock = Number(stock);
  if (name !== undefined) db.inventory[index].name = name;
  if (unit !== undefined) db.inventory[index].unit = unit;
  if (minStock !== undefined) db.inventory[index].minStock = Number(minStock);

  saveDatabase();
  res.json(db.inventory[index]);
});

app.post("/api/inventory", (req, res) => {
  const { name, stock, unit, minStock } = req.body;
  if (!name || stock === undefined || !unit) {
    return res.status(400).json({ error: "Missing inventory details" });
  }
  const newItem: InventoryItem = {
    id: "inv_" + Date.now(),
    name,
    stock: Number(stock),
    unit,
    minStock: minStock !== undefined ? Number(minStock) : 0
  };
  db.inventory.push(newItem);
  saveDatabase();
  res.status(201).json(newItem);
});

app.delete("/api/inventory/:id", (req, res) => {
  const { id } = req.params;
  const initialLength = db.inventory.length;
  db.inventory = db.inventory.filter(item => item.id !== id);
  if (db.inventory.length === initialLength) {
    return res.status(404).json({ error: "Inventory item not found" });
  }
  saveDatabase();
  res.json({ success: true });
});

// 5. Dashboard Stats API
app.get("/api/stats", (req, res) => {
  // Calculate today's sales and monthly sales
  const now = new Date();
  const todayStr = now.toISOString().split("T")[0];
  const thisMonthStr = now.toISOString().substring(0, 7); // YYYY-MM

  let todaySales = 0;
  let monthlySales = 0;
  let completedOrdersCount = 0;
  let pendingOrdersCount = 0;

  db.orders.forEach(order => {
    if (order.status === "cancelled") return;

    const orderDate = order.createdAt.split("T")[0];
    const orderMonth = order.createdAt.substring(0, 7);

    // Filter by type: dining and room_service usually charge, amenities are usually 0
    if (order.status === "served") {
      completedOrdersCount++;
    } else {
      pendingOrdersCount++;
    }

    if (orderDate === todayStr) {
      todaySales += order.totalAmount;
    }
    if (orderMonth === thisMonthStr) {
      monthlySales += order.totalAmount;
    }
  });

  res.json({
    todaySales: Number(todaySales.toFixed(2)),
    monthlySales: Number(monthlySales.toFixed(2)),
    completedOrdersCount,
    pendingOrdersCount
  });
});

// 6. Reset Database API
app.post("/api/reset", (req, res) => {
  db = {
    menu: JSON.parse(JSON.stringify(DEFAULT_MENU)),
    orders: [],
    inventory: JSON.parse(JSON.stringify(DEFAULT_INVENTORY)),
    config: {
      totalTables: 20,
      prefix: "Table"
    }
  };
  saveDatabase();
  console.log("Database has been reset to defaults via admin action.");
  res.json({ success: true, message: "Database has been reset to defaults." });
});

// Serve frontend build files in production or hook Vite in development
async function bootstrap() {
  const isProduction = process.env.NODE_ENV === "production";

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*all", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Shreeji Hotel back-end running on http://localhost:${PORT}`);
  });
}

bootstrap();
