import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'agriconnect.db');
export const sqlite = new DatabaseSync(dbPath);

sqlite.exec('PRAGMA journal_mode = WAL;');
sqlite.exec('PRAGMA foreign_keys = ON;');

export function initDatabase() {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      role TEXT NOT NULL CHECK (role IN ('farmer', 'buyer', 'logistics_partner', 'trading_centre', 'admin')),
      full_name TEXT NOT NULL,
      mobile TEXT NOT NULL,
      email TEXT DEFAULT '',
      preferred_language TEXT NOT NULL DEFAULT 'en',
      location TEXT NOT NULL DEFAULT '',
      verified INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE UNIQUE INDEX IF NOT EXISTS idx_users_mobile_role ON users(mobile, role);

    CREATE TABLE IF NOT EXISTS farmer_profiles (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      village TEXT NOT NULL DEFAULT '',
      district TEXT NOT NULL DEFAULT '',
      state TEXT NOT NULL DEFAULT 'Karnataka',
      farm_size_acres REAL NOT NULL DEFAULT 3.5,
      crops_grown TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS buyer_profiles (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      business_name TEXT NOT NULL DEFAULT '',
      buyer_type TEXT NOT NULL DEFAULT 'Wholesale Trader',
      city TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS logistics_partners (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      company_name TEXT NOT NULL DEFAULT '',
      base_hub TEXT NOT NULL DEFAULT 'Shivamogga',
      vehicle_type TEXT NOT NULL DEFAULT 'Refrigerated Van',
      capacity_kg INTEGER NOT NULL DEFAULT 2500,
      per_km_rate REAL NOT NULL DEFAULT 22,
      is_available INTEGER NOT NULL DEFAULT 1,
      rating REAL NOT NULL DEFAULT 4.8
    );

    CREATE TABLE IF NOT EXISTS crop_listings (
      id TEXT PRIMARY KEY,
      farmer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      farmer_name TEXT NOT NULL,
      crop_name TEXT NOT NULL,
      category TEXT NOT NULL,
      quantity REAL NOT NULL CHECK (quantity > 0),
      unit TEXT NOT NULL,
      grade TEXT NOT NULL DEFAULT 'Grade A',
      harvest_date TEXT NOT NULL,
      expected_price REAL NOT NULL CHECK (expected_price > 0),
      min_price REAL NOT NULL CHECK (min_price > 0),
      location TEXT NOT NULL,
      description TEXT NOT NULL,
      image_url TEXT NOT NULL,
      is_perishable INTEGER NOT NULL DEFAULT 0,
      highest_bid REAL NOT NULL DEFAULT 0,
      bid_count INTEGER NOT NULL DEFAULT 0,
      auction_ends_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'bidding', 'sold', 'closed', 'removed')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_listings_status ON crop_listings(status);
    CREATE INDEX IF NOT EXISTS idx_listings_farmer ON crop_listings(farmer_id);

    CREATE TABLE IF NOT EXISTS product_images (
      id TEXT PRIMARY KEY,
      listing_id TEXT NOT NULL REFERENCES crop_listings(id) ON DELETE CASCADE,
      image_url TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS bids (
      id TEXT PRIMARY KEY,
      listing_id TEXT NOT NULL REFERENCES crop_listings(id) ON DELETE CASCADE,
      farmer_id TEXT NOT NULL REFERENCES users(id),
      buyer_id TEXT NOT NULL REFERENCES users(id),
      buyer_name TEXT NOT NULL,
      buyer_location TEXT NOT NULL,
      amount REAL NOT NULL CHECK (amount > 0),
      quantity REAL NOT NULL CHECK (quantity > 0),
      note TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'outbid')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_bids_listing ON bids(listing_id);
    CREATE INDEX IF NOT EXISTS idx_bids_buyer ON bids(buyer_id);

    CREATE TABLE IF NOT EXISTS early_orders (
      id TEXT PRIMARY KEY,
      listing_id TEXT NOT NULL REFERENCES crop_listings(id) ON DELETE CASCADE,
      crop_name TEXT NOT NULL,
      farmer_id TEXT NOT NULL REFERENCES users(id),
      farmer_name TEXT NOT NULL,
      buyer_id TEXT NOT NULL REFERENCES users(id),
      buyer_name TEXT NOT NULL,
      quantity REAL NOT NULL CHECK (quantity > 0),
      unit TEXT NOT NULL,
      locked_price REAL NOT NULL CHECK (locked_price > 0),
      total_value REAL NOT NULL CHECK (total_value > 0),
      advance_amount REAL NOT NULL CHECK (advance_amount >= 0),
      harvest_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending_farmer' CHECK (status IN ('pending_farmer', 'confirmed', 'rejected_refunded', 'harvest_failed_refunded', 'completed')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_early_orders_listing ON early_orders(listing_id);

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      listing_id TEXT NOT NULL REFERENCES crop_listings(id),
      bid_id TEXT,
      early_order_id TEXT,
      farmer_id TEXT NOT NULL REFERENCES users(id),
      farmer_name TEXT NOT NULL,
      buyer_id TEXT NOT NULL REFERENCES users(id),
      buyer_name TEXT NOT NULL,
      crop_name TEXT NOT NULL,
      quantity REAL NOT NULL,
      unit TEXT NOT NULL,
      agreed_price REAL NOT NULL,
      total_value REAL NOT NULL,
      payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid_sandbox', 'refunded')),
      status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'in_transit', 'completed', 'cancelled')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS wallets (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      balance REAL NOT NULL DEFAULT 25000 CHECK (balance >= 0),
      low_balance_threshold REAL NOT NULL DEFAULT 5000,
      is_demo INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS wallet_transactions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      tx_type TEXT NOT NULL CHECK (tx_type IN ('sandbox_topup', 'advance_hold', 'purchase_debit', 'advance_refund')),
      amount REAL NOT NULL CHECK (amount > 0),
      description TEXT NOT NULL,
      receipt_code TEXT NOT NULL,
      reference_id TEXT NOT NULL DEFAULT '',
      is_demo INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS rewards (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      points INTEGER NOT NULL DEFAULT 100 CHECK (points >= 0),
      tier TEXT NOT NULL DEFAULT 'Seedling',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS reward_transactions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      points_delta INTEGER NOT NULL,
      action_type TEXT NOT NULL,
      description TEXT NOT NULL,
      reference_id TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      category TEXT NOT NULL,
      reference_id TEXT NOT NULL DEFAULT '',
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);

    CREATE TABLE IF NOT EXISTS shipments (
      id TEXT PRIMARY KEY,
      transaction_id TEXT REFERENCES transactions(id),
      listing_id TEXT NOT NULL,
      crop_name TEXT NOT NULL,
      farmer_id TEXT NOT NULL,
      buyer_id TEXT NOT NULL,
      partner_id TEXT,
      pickup_location TEXT NOT NULL,
      dropoff_location TEXT NOT NULL,
      weight_kg REAL NOT NULL,
      vehicle_type TEXT NOT NULL DEFAULT 'Refrigerated Van',
      estimated_distance_km REAL NOT NULL DEFAULT 120,
      estimated_cost REAL NOT NULL DEFAULT 2400,
      status TEXT NOT NULL DEFAULT 'searching',
      is_cold_chain INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS market_prices (
      id TEXT PRIMARY KEY,
      crop_name TEXT NOT NULL,
      market_hub TEXT NOT NULL,
      price_per_kg REAL NOT NULL,
      transport_cost_per_kg REAL NOT NULL,
      week_label TEXT NOT NULL,
      is_simulated INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS invoices (
      id TEXT PRIMARY KEY,
      invoice_number TEXT NOT NULL UNIQUE,
      transaction_id TEXT REFERENCES transactions(id) ON DELETE CASCADE,
      early_order_id TEXT REFERENCES early_orders(id) ON DELETE CASCADE,
      farmer_id TEXT NOT NULL REFERENCES users(id),
      farmer_name TEXT NOT NULL,
      farmer_location TEXT NOT NULL DEFAULT '',
      buyer_id TEXT NOT NULL REFERENCES users(id),
      buyer_name TEXT NOT NULL,
      buyer_location TEXT NOT NULL DEFAULT '',
      crop_name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Produce',
      grade TEXT NOT NULL DEFAULT 'Grade A',
      hsn_code TEXT NOT NULL DEFAULT '070200',
      quantity REAL NOT NULL,
      unit TEXT NOT NULL,
      unit_price REAL NOT NULL,
      subtotal REAL NOT NULL,
      platform_fee REAL NOT NULL DEFAULT 0,
      gst_rate REAL NOT NULL DEFAULT 0,
      tax_amount REAL NOT NULL DEFAULT 0,
      advance_paid REAL NOT NULL DEFAULT 0,
      net_payable REAL NOT NULL,
      farmer_net_payout REAL NOT NULL,
      middleman_savings REAL NOT NULL DEFAULT 0,
      settlement_status TEXT NOT NULL DEFAULT 'pending' CHECK (settlement_status IN ('pending', 'advance_paid', 'paid_sandbox', 'refunded')),
      receipt_code TEXT NOT NULL DEFAULT '',
      verification_hash TEXT NOT NULL,
      issued_at TEXT NOT NULL DEFAULT (datetime('now')),
      paid_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_invoices_farmer ON invoices(farmer_id);
    CREATE INDEX IF NOT EXISTS idx_invoices_buyer ON invoices(buyer_id);
  `);

  seedInitialData();
}

function seedInitialData() {
  const existingUserCount = (sqlite.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c;
  if (existingUserCount > 0) return;

  const insertUser = sqlite.prepare(`
    INSERT INTO users (id, role, full_name, mobile, email, preferred_language, location, verified, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, 'active')
  `);

  const demoUsers = [
    ['usr_farmer_ramesh', 'farmer', 'Ramesh Gowda', '9845011111', 'ramesh@agriconnect.demo', 'kn', 'Shivamogga, Karnataka'],
    ['usr_farmer_lakshmi', 'farmer', 'Lakshmi Devi', '9845011112', 'lakshmi@agriconnect.demo', 'kn', 'Mandya, Karnataka'],
    ['usr_buyer_freshmart', 'buyer', 'FreshMart Agro Traders', '9845022221', 'freshmart@agriconnect.demo', 'en', 'Bengaluru APMC, Karnataka'],
    ['usr_buyer_deccan', 'buyer', 'Deccan Spice & Produce', '9845022222', 'deccan@agriconnect.demo', 'en', 'Davanagere, Karnataka'],
    ['usr_buyer_kaveri', 'buyer', 'Kaveri Wholesale Co.', '9845022223', 'kaveri@agriconnect.demo', 'kn', 'Mysuru, Karnataka'],
    ['usr_logistics_arjun', 'logistics_partner', 'Arjun Cold-Chain Logistics', '9845033331', 'arjun@agriconnect.demo', 'en', 'Shivamogga Hub, Karnataka'],
    ['usr_centre_shivamogga', 'trading_centre', 'Shivamogga Regulated APMC Centre', '9845044441', 'apmc@agriconnect.demo', 'kn', 'Shivamogga APMC Yard'],
    ['usr_admin_main', 'admin', 'AgriConnect Platform Admin', '9845055551', 'surabhimg3@gmail.com', 'en', 'Bengaluru HQ'],
  ];

  for (const u of demoUsers) {
    insertUser.run(...u);
  }

  sqlite.prepare(`
    INSERT INTO farmer_profiles (user_id, village, district, state, farm_size_acres, crops_grown)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run('usr_farmer_ramesh', 'Sagara Road', 'Shivamogga', 'Karnataka', 5.5, 'Tomatoes, Areca, Ginger');

  sqlite.prepare(`
    INSERT INTO farmer_profiles (user_id, village, district, state, farm_size_acres, crops_grown)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run('usr_farmer_lakshmi', 'Maddur', 'Mandya', 'Karnataka', 4.0, 'Finger Millet (Ragi), Turmeric');

  sqlite.prepare(`
    INSERT INTO buyer_profiles (user_id, business_name, buyer_type, city)
    VALUES (?, ?, ?, ?)
  `).run('usr_buyer_freshmart', 'FreshMart Agro Traders', 'Retail & Cold-Chain Aggregator', 'Bengaluru');

  sqlite.prepare(`
    INSERT INTO buyer_profiles (user_id, business_name, buyer_type, city)
    VALUES (?, ?, ?, ?)
  `).run('usr_buyer_deccan', 'Deccan Spice & Produce', 'Regional Bulk Buyer', 'Davanagere');

  sqlite.prepare(`
    INSERT INTO logistics_partners (user_id, company_name, base_hub, vehicle_type, capacity_kg, per_km_rate, is_available, rating)
    VALUES (?, ?, ?, ?, ?, ?, 1, 4.9)
  `).run('usr_logistics_arjun', 'Arjun Cold-Chain Logistics', 'Shivamogga', 'Refrigerated Van', 2500, 24);

  // Wallets for buyers (and other demo users)
  const insertWallet = sqlite.prepare(`INSERT INTO wallets (user_id, balance, low_balance_threshold, is_demo) VALUES (?, ?, 5000, 1)`);
  const insertWalletTx = sqlite.prepare(`INSERT INTO wallet_transactions (id, user_id, tx_type, amount, description, receipt_code, reference_id, is_demo) VALUES (?, ?, 'sandbox_topup', ?, ?, ?, 'INIT', 1)`);
  for (const uid of ['usr_buyer_freshmart', 'usr_buyer_deccan', 'usr_buyer_kaveri', 'usr_farmer_ramesh', 'usr_centre_shivamogga']) {
    insertWallet.run(uid, 45000);
    insertWalletTx.run(`wtx_init_${uid}`, uid, 45000, 'Initial Demo Sandbox Wallet Credit (No Real Money)', `RCP-${uid.slice(-4).toUpperCase()}-001`);
  }

  // Rewards for farmers
  const insertReward = sqlite.prepare(`INSERT INTO rewards (user_id, points, tier) VALUES (?, ?, ?)`);
  const insertRewardTx = sqlite.prepare(`INSERT INTO reward_transactions (id, user_id, points_delta, action_type, description, reference_id) VALUES (?, ?, ?, ?, ?, ?)`);
  insertReward.run('usr_farmer_ramesh', 250, 'Seedling');
  insertRewardTx.run('rtx_init_1', 'usr_farmer_ramesh', 100, 'registration', 'Welcome farmer registration bonus', 'usr_farmer_ramesh');
  insertRewardTx.run('rtx_init_2', 'usr_farmer_ramesh', 50, 'profile_complete', 'Completed farm location & crops profile', 'usr_farmer_ramesh');
  insertRewardTx.run('rtx_init_3', 'usr_farmer_ramesh', 100, 'listing_bonus', 'Published initial direct farm listings', 'lst_tomato_shivamogga');

  insertReward.run('usr_farmer_lakshmi', 150, 'Seedling');
  insertRewardTx.run('rtx_init_4', 'usr_farmer_lakshmi', 100, 'registration', 'Welcome farmer registration bonus', 'usr_farmer_lakshmi');
  insertRewardTx.run('rtx_init_5', 'usr_farmer_lakshmi', 50, 'listing_bonus', 'Published Organic Ragi harvest lot', 'lst_ragi_mandya');

  // Seed crop listings with realistic future harvest dates & auction deadlines
  const futureDate = (days: number) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
  const auctionDeadline = (hours: number) => new Date(Date.now() + hours * 3600000).toISOString();

  const insertListing = sqlite.prepare(`
    INSERT INTO crop_listings (
      id, farmer_id, farmer_name, crop_name, category, quantity, unit, grade,
      harvest_date, expected_price, min_price, location, description, image_url,
      is_perishable, highest_bid, bid_count, auction_ends_at, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertListing.run(
    'lst_tomato_shivamogga',
    'usr_farmer_ramesh',
    'Ramesh Gowda',
    'Shivamogga Nati Tomatoes',
    'Vegetables',
    200,
    'kg',
    'Grade A+',
    futureDate(4),
    24,
    18,
    'Shivamogga, Karnataka',
    'Firm vine-ripened Nati tomatoes ideal for cold-chain transport. Perishable crop open for both live bidding and 20% advance early-order pre-booking.',
    '/src/assets/images/crop_tomato_vegetables_1796042010021.jpg',
    1,
    22,
    2,
    auctionDeadline(36),
    'bidding',
  );

  insertListing.run(
    'lst_ragi_mandya',
    'usr_farmer_lakshmi',
    'Lakshmi Devi',
    'Organic Finger Millet (Ragi)',
    'Grains & Millets',
    4500,
    'kg',
    'Grade A',
    futureDate(0),
    42,
    36,
    'Mandya, Karnataka',
    'Sun-dried Indaf-8 variety finger millet, 11.2% moisture, cleaned and packed in 50kg breathable jute sacks.',
    '/src/assets/images/crop_ragi_millets_1796042008695.jpg',
    0,
    40,
    1,
    auctionDeadline(48),
    'bidding',
  );

  insertListing.run(
    'lst_turmeric_erode',
    'usr_farmer_lakshmi',
    'Lakshmi Devi',
    'Cured Golden Turmeric Fingers',
    'Spices',
    1800,
    'kg',
    'Grade A+',
    futureDate(0),
    128,
    115,
    'Chamarajanagar, Karnataka',
    'High-curcumin cured turmeric fingers dried on raised hygienic beds. Zero artificial polish.',
    '/src/assets/images/crop_turmeric_spice_1796042009337.jpg',
    0,
    0,
    0,
    auctionDeadline(72),
    'available',
  );

  insertListing.run(
    'lst_coffee_chikmagalur',
    'usr_farmer_ramesh',
    'Ramesh Gowda',
    'Shade-Grown Arabica Parchment',
    'Coffee & Plantation',
    900,
    'kg',
    'Grade A+',
    futureDate(5),
    295,
    265,
    'Chikmagalur, Karnataka',
    'Washed Arabica A-grade parchment coffee grown at 1,150m elevation under silver oak canopy.',
    '/src/assets/images/crop_arabica_coffee_1796042009667.jpg',
    1,
    0,
    0,
    auctionDeadline(60),
    'available',
  );

  // Initial bids
  const insertBid = sqlite.prepare(`
    INSERT INTO bids (id, listing_id, farmer_id, buyer_id, buyer_name, buyer_location, amount, quantity, note, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertBid.run('bid_init_1', 'lst_tomato_shivamogga', 'usr_farmer_ramesh', 'usr_buyer_deccan', 'Deccan Spice & Produce', 'Davanagere', 20, 200, 'Crate pickup ready', 'outbid');
  insertBid.run('bid_init_2', 'lst_tomato_shivamogga', 'usr_farmer_ramesh', 'usr_buyer_freshmart', 'FreshMart Agro Traders', 'Bengaluru APMC', 22, 200, 'Refrigerated van pickup included', 'pending');
  insertBid.run('bid_init_3', 'lst_ragi_mandya', 'usr_farmer_lakshmi', 'usr_buyer_kaveri', 'Kaveri Wholesale Co.', 'Mysuru', 40, 2500, '50kg jute bag loading at farm gate', 'pending');

  // Initial Early Order on perishable Shivamogga Tomatoes
  sqlite.prepare(`
    INSERT INTO early_orders (
      id, listing_id, crop_name, farmer_id, farmer_name, buyer_id, buyer_name,
      quantity, unit, locked_price, total_value, advance_amount, harvest_date, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'eo_init_1',
    'lst_tomato_shivamogga',
    'Shivamogga Nati Tomatoes',
    'usr_farmer_ramesh',
    'Ramesh Gowda',
    'usr_buyer_kaveri',
    'Kaveri Wholesale Co.',
    80,
    'kg',
    22,
    1760,
    352,
    futureDate(4),
    'confirmed',
  );

  // Simulated market prices for AI & Market Intelligence
  const insertPrice = sqlite.prepare(`
    INSERT INTO market_prices (id, crop_name, market_hub, price_per_kg, transport_cost_per_kg, week_label, is_simulated)
    VALUES (?, ?, ?, ?, ?, ?, 1)
  `);
  const marketRows: [string, string, string, number, number, string][] = [
    ['mp_1', 'Tomatoes', 'Shivamogga', 18, 0.5, 'Current (Sim)'],
    ['mp_2', 'Tomatoes', 'Davanagere', 21, 1.5, 'Current (Sim)'],
    ['mp_3', 'Tomatoes', 'Bengaluru', 24, 3.0, 'Current (Sim)'],
    ['mp_4', 'Finger Millet (Ragi)', 'Mandya', 38, 0.5, 'Current (Sim)'],
    ['mp_5', 'Finger Millet (Ragi)', 'Bengaluru', 43, 2.0, 'Current (Sim)'],
    ['mp_6', 'Turmeric', 'Chamarajanagar', 118, 1.0, 'Current (Sim)'],
    ['mp_7', 'Turmeric', 'Erode Hub', 132, 4.5, 'Current (Sim)'],
  ];
  for (const row of marketRows) insertPrice.run(...row);

  // Initial notification for farmer
  sqlite.prepare(`
    INSERT INTO notifications (id, user_id, title, body, category, reference_id, is_read)
    VALUES (?, ?, ?, ?, ?, ?, 0)
  `).run(
    'ntf_init_1',
    'usr_farmer_ramesh',
    'Live Bid Received: ₹22/kg',
    'FreshMart Agro Traders placed ₹22/kg on Shivamogga Nati Tomatoes.',
    'bid',
    'lst_tomato_shivamogga',
  );
}
