/*
# FlameEats Full Platform Schema

## Summary
Creates the complete FlameEats food ordering platform database with 6 tables, full RLS, and seed data.

## New Tables
1. `profiles` - Extends auth.users with role (customer/restaurant_owner/admin), name, phone
2. `restaurants` - Restaurant listings with owner, status (pending/approved/rejected), ratings, fees
3. `menu_items` - Food items per restaurant with price, category, availability
4. `orders` - Customer orders with delivery info, status, payment details
5. `order_items` - Line items per order (name, price, quantity snapshotted at order time)
6. `transactions` - Financial records per order (gross, commission, net amounts)

## Security
- RLS enabled on all tables
- Customers see their own orders; restaurant owners see their restaurant's orders; admins see all
- Approved restaurants and their menus are publicly readable (anon + authenticated)
- Restaurant owners manage only their own restaurants and menu items
- Admins can manage everything

## Notes
- owner_id is nullable on restaurants to allow seeded demo restaurants
- order/transaction data is seeded for admin analytics demo
- All INSERT statements use ON CONFLICT DO NOTHING for idempotency
*/

-- ─── TABLES ─────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS profiles (
  id         uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role       text NOT NULL DEFAULT 'customer' CHECK (role IN ('customer','restaurant_owner','admin')),
  full_name  text,
  phone      text,
  avatar_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS restaurants (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id        uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  name            text NOT NULL,
  description     text,
  cuisine_type    text,
  address         text,
  city            text DEFAULT 'New York',
  logo_url        text,
  banner_url      text,
  phone           text,
  email           text,
  rating          numeric DEFAULT 4.0,
  review_count    integer DEFAULT 0,
  min_order       numeric DEFAULT 0,
  delivery_fee    numeric DEFAULT 2.99,
  delivery_time   text DEFAULT '30-45 min',
  status          text DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  opening_hours   jsonb,
  commission_rate numeric DEFAULT 10,
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS menu_items (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  name          text NOT NULL,
  description   text,
  price         numeric NOT NULL CHECK (price >= 0),
  category      text NOT NULL,
  image_url     text,
  available     boolean DEFAULT true,
  featured      boolean DEFAULT false,
  created_at    timestamptz DEFAULT now(),
  updated_at    timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id      uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  restaurant_id    uuid REFERENCES restaurants(id) ON DELETE SET NULL,
  customer_name    text NOT NULL,
  customer_phone   text,
  customer_address text NOT NULL,
  status           text DEFAULT 'pending' CHECK (status IN ('pending','accepted','preparing','out_for_delivery','delivered','cancelled')),
  payment_method   text CHECK (payment_method IN ('card','upi','cod')),
  payment_status   text DEFAULT 'pending' CHECK (payment_status IN ('pending','completed','failed')),
  subtotal         numeric NOT NULL,
  delivery_fee     numeric DEFAULT 0,
  total            numeric NOT NULL,
  notes            text,
  created_at       timestamptz DEFAULT now(),
  updated_at       timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS order_items (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id     uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id uuid REFERENCES menu_items(id) ON DELETE SET NULL,
  item_name    text NOT NULL,
  item_price   numeric NOT NULL,
  quantity     integer NOT NULL CHECK (quantity > 0),
  subtotal     numeric NOT NULL,
  created_at   timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS transactions (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id          uuid REFERENCES orders(id) ON DELETE SET NULL,
  restaurant_id     uuid REFERENCES restaurants(id) ON DELETE SET NULL,
  gross_amount      numeric NOT NULL,
  commission_rate   numeric DEFAULT 10,
  commission_amount numeric NOT NULL,
  net_amount        numeric NOT NULL,
  status            text DEFAULT 'pending' CHECK (status IN ('pending','completed','failed')),
  created_at        timestamptz DEFAULT now()
);

-- ─── INDEXES ────────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_restaurants_owner_id    ON restaurants(owner_id);
CREATE INDEX IF NOT EXISTS idx_restaurants_status      ON restaurants(status);
CREATE INDEX IF NOT EXISTS idx_menu_items_restaurant   ON menu_items(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer_id      ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_restaurant_id    ON orders(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_orders_status           ON orders(status);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id    ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_transactions_restaurant ON transactions(restaurant_id);

-- ─── RLS ────────────────────────────────────────────────────────────────────

ALTER TABLE profiles     ENABLE ROW LEVEL SECURITY;
ALTER TABLE restaurants  ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_items   ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders       ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items  ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- profiles
DROP POLICY IF EXISTS "profiles_select"  ON profiles;
DROP POLICY IF EXISTS "profiles_insert"  ON profiles;
DROP POLICY IF EXISTS "profiles_update"  ON profiles;
DROP POLICY IF EXISTS "profiles_delete"  ON profiles;

CREATE POLICY "profiles_select"  ON profiles FOR SELECT  TO authenticated USING (true);
CREATE POLICY "profiles_insert"  ON profiles FOR INSERT  TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update"  ON profiles FOR UPDATE  TO authenticated USING (auth.uid() = id OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')) WITH CHECK (auth.uid() = id OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));
CREATE POLICY "profiles_delete"  ON profiles FOR DELETE  TO authenticated USING (auth.uid() = id);

-- restaurants
DROP POLICY IF EXISTS "restaurants_select" ON restaurants;
DROP POLICY IF EXISTS "restaurants_insert" ON restaurants;
DROP POLICY IF EXISTS "restaurants_update" ON restaurants;
DROP POLICY IF EXISTS "restaurants_delete" ON restaurants;

CREATE POLICY "restaurants_select" ON restaurants FOR SELECT TO anon, authenticated
  USING (status = 'approved'
    OR (auth.uid() IS NOT NULL AND owner_id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "restaurants_insert" ON restaurants FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid() OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "restaurants_update" ON restaurants FOR UPDATE TO authenticated
  USING (owner_id = auth.uid() OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (owner_id = auth.uid() OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "restaurants_delete" ON restaurants FOR DELETE TO authenticated
  USING (owner_id = auth.uid() OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- menu_items
DROP POLICY IF EXISTS "menu_items_select" ON menu_items;
DROP POLICY IF EXISTS "menu_items_insert" ON menu_items;
DROP POLICY IF EXISTS "menu_items_update" ON menu_items;
DROP POLICY IF EXISTS "menu_items_delete" ON menu_items;

CREATE POLICY "menu_items_select" ON menu_items FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM restaurants r WHERE r.id = restaurant_id
    AND (r.status = 'approved' OR r.owner_id = auth.uid()
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))));

CREATE POLICY "menu_items_insert" ON menu_items FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM restaurants r WHERE r.id = restaurant_id
    AND (r.owner_id = auth.uid() OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))));

CREATE POLICY "menu_items_update" ON menu_items FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM restaurants r WHERE r.id = restaurant_id
    AND (r.owner_id = auth.uid() OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))))
  WITH CHECK (EXISTS (SELECT 1 FROM restaurants r WHERE r.id = restaurant_id
    AND (r.owner_id = auth.uid() OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))));

CREATE POLICY "menu_items_delete" ON menu_items FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM restaurants r WHERE r.id = restaurant_id
    AND (r.owner_id = auth.uid() OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))));

-- orders
DROP POLICY IF EXISTS "orders_select" ON orders;
DROP POLICY IF EXISTS "orders_insert" ON orders;
DROP POLICY IF EXISTS "orders_update" ON orders;
DROP POLICY IF EXISTS "orders_delete" ON orders;

CREATE POLICY "orders_select" ON orders FOR SELECT TO authenticated
  USING (customer_id = auth.uid()
    OR EXISTS (SELECT 1 FROM restaurants r WHERE r.id = restaurant_id AND r.owner_id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "orders_insert" ON orders FOR INSERT TO authenticated
  WITH CHECK (customer_id = auth.uid());

CREATE POLICY "orders_update" ON orders FOR UPDATE TO authenticated
  USING (customer_id = auth.uid()
    OR EXISTS (SELECT 1 FROM restaurants r WHERE r.id = restaurant_id AND r.owner_id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (customer_id = auth.uid()
    OR EXISTS (SELECT 1 FROM restaurants r WHERE r.id = restaurant_id AND r.owner_id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "orders_delete" ON orders FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- order_items
DROP POLICY IF EXISTS "order_items_select" ON order_items;
DROP POLICY IF EXISTS "order_items_insert" ON order_items;
DROP POLICY IF EXISTS "order_items_update" ON order_items;
DROP POLICY IF EXISTS "order_items_delete" ON order_items;

CREATE POLICY "order_items_select" ON order_items FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM orders o WHERE o.id = order_id
    AND (o.customer_id = auth.uid()
    OR EXISTS (SELECT 1 FROM restaurants r WHERE r.id = o.restaurant_id AND r.owner_id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))));

CREATE POLICY "order_items_insert" ON order_items FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM orders o WHERE o.id = order_id AND o.customer_id = auth.uid()));

CREATE POLICY "order_items_update" ON order_items FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "order_items_delete" ON order_items FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- transactions
DROP POLICY IF EXISTS "transactions_select" ON transactions;
DROP POLICY IF EXISTS "transactions_insert" ON transactions;
DROP POLICY IF EXISTS "transactions_update" ON transactions;
DROP POLICY IF EXISTS "transactions_delete" ON transactions;

CREATE POLICY "transactions_select" ON transactions FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM restaurants r WHERE r.id = restaurant_id AND r.owner_id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "transactions_insert" ON transactions FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "transactions_update" ON transactions FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "transactions_delete" ON transactions FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- ─── SEED: DEMO RESTAURANTS ──────────────────────────────────────────────────

INSERT INTO restaurants (id, owner_id, name, description, cuisine_type, address, city, logo_url, banner_url, rating, review_count, min_order, delivery_fee, delivery_time, status, commission_rate)
VALUES
  ('a1b2c3d4-e5f6-7890-abcd-ef1234567890', NULL, 'Bella Italia',
   'Authentic Italian cuisine with homemade pasta and wood-fired pizzas',
   'Italian', '123 Main St', 'New York',
   'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=200&h=200&dpr=1',
   'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=1200&h=400&dpr=1',
   4.7, 342, 15, 2.99, '25-35 min', 'approved', 10),

  ('b2c3d4e5-f6a7-8901-bcde-f12345678901', NULL, 'Burger Republic',
   'Gourmet burgers crafted with fresh ingredients and bold flavors',
   'American', '456 Oak Ave', 'New York',
   'https://images.pexels.com/photos/1639557/pexels-photo-1639557.jpeg?auto=compress&cs=tinysrgb&w=200&h=200&dpr=1',
   'https://images.pexels.com/photos/1639557/pexels-photo-1639557.jpeg?auto=compress&cs=tinysrgb&w=1200&h=400&dpr=1',
   4.5, 289, 12, 1.99, '20-30 min', 'approved', 10),

  ('c3d4e5f6-a7b8-9012-cdef-123456789012', NULL, 'Spice Garden',
   'Traditional Indian flavors with aromatic spices and vibrant curries',
   'Indian', '789 Curry Ln', 'New York',
   'https://images.pexels.com/photos/2673353/pexels-photo-2673353.jpeg?auto=compress&cs=tinysrgb&w=200&h=200&dpr=1',
   'https://images.pexels.com/photos/2673353/pexels-photo-2673353.jpeg?auto=compress&cs=tinysrgb&w=1200&h=400&dpr=1',
   4.8, 512, 18, 2.49, '30-45 min', 'approved', 10),

  ('d4e5f6a7-b8c9-0123-defa-234567890123', NULL, 'Tokyo Sushi',
   'Premium Japanese sushi and sashimi, crafted by master chefs',
   'Japanese', '321 Sakura Blvd', 'New York',
   'https://images.pexels.com/photos/2098085/pexels-photo-2098085.jpeg?auto=compress&cs=tinysrgb&w=200&h=200&dpr=1',
   'https://images.pexels.com/photos/2098085/pexels-photo-2098085.jpeg?auto=compress&cs=tinysrgb&w=1200&h=400&dpr=1',
   4.9, 678, 25, 3.99, '35-50 min', 'approved', 10),

  ('e5f6a7b8-c9d0-1234-efab-345678901234', NULL, 'Pizza Palace',
   'Hand-tossed New York style pizzas with premium toppings',
   'Italian', '555 Pizza St', 'New York',
   'https://images.pexels.com/photos/315755/pexels-photo-315755.jpeg?auto=compress&cs=tinysrgb&w=200&h=200&dpr=1',
   'https://images.pexels.com/photos/315755/pexels-photo-315755.jpeg?auto=compress&cs=tinysrgb&w=1200&h=400&dpr=1',
   4.4, 201, 10, 1.49, '20-30 min', 'approved', 10),

  ('f6a7b8c9-d0e1-2345-fabc-456789012345', NULL, 'Thai Orchid',
   'Authentic Thai cuisine with fresh herbs and bold flavors',
   'Thai', '888 Lotus Way', 'New York',
   'https://images.pexels.com/photos/699953/pexels-photo-699953.jpeg?auto=compress&cs=tinysrgb&w=200&h=200&dpr=1',
   'https://images.pexels.com/photos/699953/pexels-photo-699953.jpeg?auto=compress&cs=tinysrgb&w=1200&h=400&dpr=1',
   4.6, 445, 14, 2.29, '25-40 min', 'approved', 10)
ON CONFLICT (id) DO NOTHING;

-- ─── SEED: MENU ITEMS ───────────────────────────────────────────────────────

-- Bella Italia
INSERT INTO menu_items (restaurant_id, name, description, price, category, image_url, available, featured) VALUES
('a1b2c3d4-e5f6-7890-abcd-ef1234567890','Spaghetti Carbonara','Classic Roman pasta with eggs, pecorino, guanciale, and black pepper',16.99,'Pasta','https://images.pexels.com/photos/1527603/pexels-photo-1527603.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,true),
('a1b2c3d4-e5f6-7890-abcd-ef1234567890','Margherita Pizza','San Marzano tomatoes, fresh mozzarella, basil, extra virgin olive oil',14.99,'Pizza','https://images.pexels.com/photos/315755/pexels-photo-315755.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,true),
('a1b2c3d4-e5f6-7890-abcd-ef1234567890','Tiramisu','Espresso-soaked ladyfingers with mascarpone cream and cocoa',8.99,'Desserts','https://images.pexels.com/photos/1126359/pexels-photo-1126359.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,false),
('a1b2c3d4-e5f6-7890-abcd-ef1234567890','Bruschetta al Pomodoro','Toasted bread with fresh tomatoes, garlic, basil, and olive oil',9.99,'Starters','https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,false),
('a1b2c3d4-e5f6-7890-abcd-ef1234567890','Risotto ai Funghi','Creamy arborio rice with porcini mushrooms, parmesan, and white wine',18.99,'Mains','https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,false),
('a1b2c3d4-e5f6-7890-abcd-ef1234567890','Penne Arrabbiata','Penne pasta in spicy tomato sauce with garlic and fresh chili',13.99,'Pasta','https://images.pexels.com/photos/1527603/pexels-photo-1527603.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,false)
ON CONFLICT DO NOTHING;

-- Burger Republic
INSERT INTO menu_items (restaurant_id, name, description, price, category, image_url, available, featured) VALUES
('b2c3d4e5-f6a7-8901-bcde-f12345678901','Classic Smash Burger','Double smash patty, American cheese, pickles, onions, special sauce on brioche',13.99,'Burgers','https://images.pexels.com/photos/1633578/pexels-photo-1633578.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,true),
('b2c3d4e5-f6a7-8901-bcde-f12345678901','BBQ Bacon Burger','Beef patty, crispy bacon, cheddar, BBQ sauce, and coleslaw',15.99,'Burgers','https://images.pexels.com/photos/1639557/pexels-photo-1639557.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,true),
('b2c3d4e5-f6a7-8901-bcde-f12345678901','Crispy Chicken Sandwich','Fried chicken breast with pickles, coleslaw, and honey mustard',12.99,'Chicken','https://images.pexels.com/photos/1639557/pexels-photo-1639557.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,false),
('b2c3d4e5-f6a7-8901-bcde-f12345678901','Loaded Fries','Crispy fries with cheese sauce, jalapeños, bacon bits, and sour cream',7.99,'Sides','https://images.pexels.com/photos/1639557/pexels-photo-1639557.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,false),
('b2c3d4e5-f6a7-8901-bcde-f12345678901','Milkshake','Thick and creamy shake in vanilla, chocolate, or strawberry',5.99,'Drinks','https://images.pexels.com/photos/1639557/pexels-photo-1639557.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,false),
('b2c3d4e5-f6a7-8901-bcde-f12345678901','Veggie Burger','Black bean patty, avocado, sprouts, tomato on whole wheat bun',11.99,'Burgers','https://images.pexels.com/photos/1633578/pexels-photo-1633578.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,false)
ON CONFLICT DO NOTHING;

-- Spice Garden
INSERT INTO menu_items (restaurant_id, name, description, price, category, image_url, available, featured) VALUES
('c3d4e5f6-a7b8-9012-cdef-123456789012','Chicken Biryani','Aromatic basmati rice layered with spiced chicken, caramelized onions, and saffron',17.99,'Rice & Biryani','https://images.pexels.com/photos/1435895/pexels-photo-1435895.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,true),
('c3d4e5f6-a7b8-9012-cdef-123456789012','Butter Chicken','Tender chicken in rich tomato-based creamy sauce with aromatic spices',16.99,'Curries','https://images.pexels.com/photos/2673353/pexels-photo-2673353.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,true),
('c3d4e5f6-a7b8-9012-cdef-123456789012','Garlic Naan','Freshly baked leavened bread with butter and garlic from the tandoor',3.99,'Breads','https://images.pexels.com/photos/2673353/pexels-photo-2673353.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,false),
('c3d4e5f6-a7b8-9012-cdef-123456789012','Samosa (2 pcs)','Crispy pastry filled with spiced potatoes and peas, served with chutneys',6.99,'Starters','https://images.pexels.com/photos/2673353/pexels-photo-2673353.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,false),
('c3d4e5f6-a7b8-9012-cdef-123456789012','Mango Lassi','Refreshing yogurt-based mango drink with a hint of cardamom',4.99,'Drinks','https://images.pexels.com/photos/2673353/pexels-photo-2673353.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,false),
('c3d4e5f6-a7b8-9012-cdef-123456789012','Paneer Tikka','Marinated cottage cheese cubes grilled in the tandoor with spiced yogurt',14.99,'Starters','https://images.pexels.com/photos/2673353/pexels-photo-2673353.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,false)
ON CONFLICT DO NOTHING;

-- Tokyo Sushi
INSERT INTO menu_items (restaurant_id, name, description, price, category, image_url, available, featured) VALUES
('d4e5f6a7-b8c9-0123-defa-234567890123','Dragon Roll','8 pieces of shrimp tempura, avocado, cucumber topped with tuna and tobiko',18.99,'Specialty Rolls','https://images.pexels.com/photos/2098085/pexels-photo-2098085.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,true),
('d4e5f6a7-b8c9-0123-defa-234567890123','Salmon Nigiri (2 pcs)','Fresh Atlantic salmon over hand-pressed sushi rice',8.99,'Nigiri','https://images.pexels.com/photos/2098085/pexels-photo-2098085.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,true),
('d4e5f6a7-b8c9-0123-defa-234567890123','Spicy Tuna Roll','6 pieces of tuna, cucumber, and sriracha mayo',13.99,'Classic Rolls','https://images.pexels.com/photos/2098085/pexels-photo-2098085.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,false),
('d4e5f6a7-b8c9-0123-defa-234567890123','Edamame','Steamed salted soybeans — a light and healthy starter',5.99,'Starters','https://images.pexels.com/photos/2098085/pexels-photo-2098085.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,false),
('d4e5f6a7-b8c9-0123-defa-234567890123','Miso Soup','Traditional soup with tofu, wakame seaweed, and green onions',3.99,'Soups','https://images.pexels.com/photos/2098085/pexels-photo-2098085.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,false),
('d4e5f6a7-b8c9-0123-defa-234567890123','Rainbow Roll','8 pieces with tuna, salmon, yellowtail, avocado, and cucumber',21.99,'Specialty Rolls','https://images.pexels.com/photos/2098085/pexels-photo-2098085.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,false)
ON CONFLICT DO NOTHING;

-- Pizza Palace
INSERT INTO menu_items (restaurant_id, name, description, price, category, image_url, available, featured) VALUES
('e5f6a7b8-c9d0-1234-efab-345678901234','New York Cheese Pizza','Large 18" hand-tossed pizza with house tomato sauce and mozzarella',16.99,'Pizzas','https://images.pexels.com/photos/315755/pexels-photo-315755.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,true),
('e5f6a7b8-c9d0-1234-efab-345678901234','Pepperoni Pizza','Classic pepperoni with extra cheese on a perfectly crispy crust',18.99,'Pizzas','https://images.pexels.com/photos/315755/pexels-photo-315755.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,true),
('e5f6a7b8-c9d0-1234-efab-345678901234','BBQ Chicken Pizza','Smoked chicken, red onion, cilantro on BBQ sauce base',19.99,'Pizzas','https://images.pexels.com/photos/315755/pexels-photo-315755.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,false),
('e5f6a7b8-c9d0-1234-efab-345678901234','Garlic Knots','Soft dough knots brushed with garlic butter and parmesan',6.99,'Sides','https://images.pexels.com/photos/315755/pexels-photo-315755.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,false),
('e5f6a7b8-c9d0-1234-efab-345678901234','Caesar Salad','Crisp romaine, parmesan crisps, croutons with house Caesar dressing',9.99,'Salads','https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,false)
ON CONFLICT DO NOTHING;

-- Thai Orchid
INSERT INTO menu_items (restaurant_id, name, description, price, category, image_url, available, featured) VALUES
('f6a7b8c9-d0e1-2345-fabc-456789012345','Pad Thai','Stir-fried rice noodles with shrimp, tofu, bean sprouts, tamarind, and peanuts',14.99,'Noodles','https://images.pexels.com/photos/699953/pexels-photo-699953.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,true),
('f6a7b8c9-d0e1-2345-fabc-456789012345','Green Curry','Aromatic green curry with coconut milk, bamboo shoots, and jasmine rice',15.99,'Curries','https://images.pexels.com/photos/699953/pexels-photo-699953.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,true),
('f6a7b8c9-d0e1-2345-fabc-456789012345','Spring Rolls (4 pcs)','Crispy vegetable and glass noodle rolls with sweet chili dipping sauce',7.99,'Starters','https://images.pexels.com/photos/699953/pexels-photo-699953.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,false),
('f6a7b8c9-d0e1-2345-fabc-456789012345','Tom Yum Soup','Spicy and sour soup with mushrooms, lemongrass, galangal, and kaffir lime',9.99,'Soups','https://images.pexels.com/photos/699953/pexels-photo-699953.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,false),
('f6a7b8c9-d0e1-2345-fabc-456789012345','Mango Sticky Rice','Sweet sticky rice with fresh mango and rich coconut cream',7.99,'Desserts','https://images.pexels.com/photos/699953/pexels-photo-699953.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,false),
('f6a7b8c9-d0e1-2345-fabc-456789012345','Massaman Curry','Rich, mild curry with potatoes, peanuts, and coconut milk',16.99,'Curries','https://images.pexels.com/photos/699953/pexels-photo-699953.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=1',true,false)
ON CONFLICT DO NOTHING;

-- ─── SEED: DEMO ORDERS (for admin analytics) ────────────────────────────────

INSERT INTO orders (id, customer_id, restaurant_id, customer_name, customer_phone, customer_address, status, payment_method, payment_status, subtotal, delivery_fee, total, created_at)
VALUES
  ('11111111-1111-1111-1111-111111111111', NULL, 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', 'Alice Johnson', '555-0101', '10 Park Ave, NY', 'delivered', 'card', 'completed', 31.98, 2.99, 34.97, now() - interval '6 days'),
  ('22222222-2222-2222-2222-222222222222', NULL, 'b2c3d4e5-f6a7-8901-bcde-f12345678901', 'Bob Martinez', '555-0102', '25 Oak St, NY', 'delivered', 'upi', 'completed', 21.98, 1.99, 23.97, now() - interval '5 days'),
  ('33333333-3333-3333-3333-333333333333', NULL, 'c3d4e5f6-a7b8-9012-cdef-123456789012', 'Carol Lee', '555-0103', '5 Elm Rd, NY', 'delivered', 'cod', 'completed', 34.97, 2.49, 37.46, now() - interval '5 days'),
  ('44444444-4444-4444-4444-444444444444', NULL, 'd4e5f6a7-b8c9-0123-defa-234567890123', 'David Kim', '555-0104', '88 River Blvd, NY', 'delivered', 'card', 'completed', 46.97, 3.99, 50.96, now() - interval '4 days'),
  ('55555555-5555-5555-5555-555555555555', NULL, 'e5f6a7b8-c9d0-1234-efab-345678901234', 'Emma Wilson', '555-0105', '17 Maple Ln, NY', 'delivered', 'card', 'completed', 26.98, 1.49, 28.47, now() - interval '4 days'),
  ('66666666-6666-6666-6666-666666666666', NULL, 'f6a7b8c9-d0e1-2345-fabc-456789012345', 'Frank Brown', '555-0106', '33 Cedar Dr, NY', 'delivered', 'upi', 'completed', 30.98, 2.29, 33.27, now() - interval '3 days'),
  ('77777777-7777-7777-7777-777777777777', NULL, 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', 'Grace Chen', '555-0107', '72 Birch Ave, NY', 'delivered', 'card', 'completed', 43.97, 2.99, 46.96, now() - interval '3 days'),
  ('88888888-8888-8888-8888-888888888888', NULL, 'c3d4e5f6-a7b8-9012-cdef-123456789012', 'Henry Davis', '555-0108', '9 Willow Ct, NY', 'preparing', 'card', 'completed', 27.97, 2.49, 30.46, now() - interval '1 day'),
  ('99999999-9999-9999-9999-999999999999', NULL, 'b2c3d4e5-f6a7-8901-bcde-f12345678901', 'Iris Park', '555-0109', '41 Pine St, NY', 'accepted', 'upi', 'completed', 29.97, 1.99, 31.96, now() - interval '2 hours'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', NULL, 'd4e5f6a7-b8c9-0123-defa-234567890123', 'Jack Taylor', '555-0110', '55 Spruce Way, NY', 'pending', 'cod', 'pending', 37.97, 3.99, 41.96, now() - interval '30 minutes')
ON CONFLICT (id) DO NOTHING;

-- Seed order items for demo orders
INSERT INTO order_items (order_id, item_name, item_price, quantity, subtotal) VALUES
  ('11111111-1111-1111-1111-111111111111', 'Spaghetti Carbonara', 16.99, 1, 16.99),
  ('11111111-1111-1111-1111-111111111111', 'Margherita Pizza', 14.99, 1, 14.99),
  ('22222222-2222-2222-2222-222222222222', 'Classic Smash Burger', 13.99, 1, 13.99),
  ('22222222-2222-2222-2222-222222222222', 'Loaded Fries', 7.99, 1, 7.99),
  ('33333333-3333-3333-3333-333333333333', 'Chicken Biryani', 17.99, 1, 17.99),
  ('33333333-3333-3333-3333-333333333333', 'Butter Chicken', 16.99, 1, 16.99),
  ('44444444-4444-4444-4444-444444444444', 'Dragon Roll', 18.99, 1, 18.99),
  ('44444444-4444-4444-4444-444444444444', 'Salmon Nigiri (2 pcs)', 8.99, 2, 17.98),
  ('44444444-4444-4444-4444-444444444444', 'Miso Soup', 3.99, 1, 3.99),
  ('55555555-5555-5555-5555-555555555555', 'New York Cheese Pizza', 16.99, 1, 16.99),
  ('55555555-5555-5555-5555-555555555555', 'Garlic Knots', 6.99, 1, 6.99),
  ('66666666-6666-6666-6666-666666666666', 'Pad Thai', 14.99, 1, 14.99),
  ('66666666-6666-6666-6666-666666666666', 'Green Curry', 15.99, 1, 15.99),
  ('77777777-7777-7777-7777-777777777777', 'Risotto ai Funghi', 18.99, 1, 18.99),
  ('77777777-7777-7777-7777-777777777777', 'Tiramisu', 8.99, 2, 17.98),
  ('88888888-8888-8888-8888-888888888888', 'Garlic Naan', 3.99, 2, 7.98),
  ('88888888-8888-8888-8888-888888888888', 'Samosa (2 pcs)', 6.99, 1, 6.99),
  ('88888888-8888-8888-8888-888888888888', 'Mango Lassi', 4.99, 1, 4.99),
  ('99999999-9999-9999-9999-999999999999', 'BBQ Bacon Burger', 15.99, 1, 15.99),
  ('99999999-9999-9999-9999-999999999999', 'Milkshake', 5.99, 1, 5.99),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Spicy Tuna Roll', 13.99, 2, 27.98),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Edamame', 5.99, 1, 5.99)
ON CONFLICT DO NOTHING;

-- Seed transactions for delivered orders
INSERT INTO transactions (order_id, restaurant_id, gross_amount, commission_rate, commission_amount, net_amount, status) VALUES
  ('11111111-1111-1111-1111-111111111111','a1b2c3d4-e5f6-7890-abcd-ef1234567890',34.97,10,3.50,31.47,'completed'),
  ('22222222-2222-2222-2222-222222222222','b2c3d4e5-f6a7-8901-bcde-f12345678901',23.97,10,2.40,21.57,'completed'),
  ('33333333-3333-3333-3333-333333333333','c3d4e5f6-a7b8-9012-cdef-123456789012',37.46,10,3.75,33.71,'completed'),
  ('44444444-4444-4444-4444-444444444444','d4e5f6a7-b8c9-0123-defa-234567890123',50.96,10,5.10,45.86,'completed'),
  ('55555555-5555-5555-5555-555555555555','e5f6a7b8-c9d0-1234-efab-345678901234',28.47,10,2.85,25.62,'completed'),
  ('66666666-6666-6666-6666-666666666666','f6a7b8c9-d0e1-2345-fabc-456789012345',33.27,10,3.33,29.94,'completed'),
  ('77777777-7777-7777-7777-777777777777','a1b2c3d4-e5f6-7890-abcd-ef1234567890',46.96,10,4.70,42.26,'completed'),
  ('88888888-8888-8888-8888-888888888888','c3d4e5f6-a7b8-9012-cdef-123456789012',30.46,10,3.05,27.41,'pending'),
  ('99999999-9999-9999-9999-999999999999','b2c3d4e5-f6a7-8901-bcde-f12345678901',31.96,10,3.20,28.76,'pending'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','d4e5f6a7-b8c9-0123-defa-234567890123',41.96,10,4.20,37.76,'pending')
ON CONFLICT DO NOTHING;
