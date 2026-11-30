import 'dotenv/config';
import http from 'node:http';
import path from 'node:path';
import crypto from 'node:crypto';
import express from 'express';
import type { Response } from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import {
  GoogleGenAI,
  Type,
  type Content,
  type FunctionDeclaration,
  type Part,
} from '@google/genai';
import { initDatabase, sqlite } from './server/db.ts';
import {
  buildTransactionReport,
  ensureInvoicesBackfilled,
  generateInvoiceForEarlyOrder,
  generateInvoiceForTransaction,
  queryScopedInvoices,
  renderInvoiceHtml,
  renderTransactionReportCsv,
  renderTransactionReportHtml,
  syncInvoicePaymentStatus,
  syncInvoiceRefundStatus,
} from './server/invoices.ts';
import {
  rateLimit,
  requireAuth,
  requireRole,
  signSessionToken,
  verifySessionToken,
  type AuthedRequest,
  type Role,
} from './server/auth.ts';

initDatabase();
ensureInvoicesBackfilled();

const SUPPORTED_LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  kn: 'Kannada (ಕನ್ನಡ)',
  hi: 'Hindi (हिन्दी)',
  ta: 'Tamil (தமிழ்)',
  te: 'Telugu (తెలుగు)',
  mr: 'Marathi (मराठी)',
  ml: 'Malayalam (മലയാളം)',
  gu: 'Gujarati (ગુજરાતી)',
  bn: 'Bengali (বাংলা)',
  pa: 'Punjabi (ਪੰਜਾਬੀ)',
  or: 'Odia (ଓଡ଼ିଆ)',
  ur: 'Urdu (اردو)',
  as: 'Assamese (অসমীয়া)',
  kok: 'Konkani (कोंकणी)',
  ks: 'Kashmiri (कॉशुर)',
  mni: 'Manipuri (মৈতৈলোন্)',
  ne: 'Nepali (नेपाली)',
  sa: 'Sanskrit (संस्कृतम्)',
  sd: 'Sindhi (सिन्धी)',
  mai: 'Maithili (मैथिली)',
  doi: 'Dogri (डोगरी)',
  brx: 'Bodo (बड़ो)',
  sat: 'Santali (ᱥᱟᱱᱛᱟᱲᱤ)',
};

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '6mb' }));
app.use('/api', rateLimit(180, 60_000));

// Create HTTP server + Native WebSocket Server on the same port (3000)
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

interface WsClientMeta {
  ws: WebSocket;
  userId?: string;
  role?: Role;
}

const wsClients = new Set<WsClientMeta>();

wss.on('connection', (ws) => {
  const client: WsClientMeta = { ws };
  wsClients.add(client);

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(String(raw));
      if (msg?.type === 'auth' && typeof msg.token === 'string') {
        const decoded = verifySessionToken(msg.token);
        if (decoded) {
          client.userId = decoded.sub;
          client.role = decoded.role;
          ws.send(JSON.stringify({ type: 'auth:ok', userId: decoded.sub, role: decoded.role }));
        }
      }
    } catch {
      // Ignore malformed client WS messages
    }
  });

  ws.on('close', () => {
    wsClients.delete(client);
  });
});

function broadcastEvent(event: string, payload: unknown, targetUserIds?: string[]) {
  const frame = JSON.stringify({ type: event, payload, timestamp: new Date().toISOString() });
  for (const client of wsClients) {
    if (client.ws.readyState !== WebSocket.OPEN) continue;
    if (targetUserIds && targetUserIds.length > 0) {
      if (client.userId && targetUserIds.includes(client.userId)) {
        client.ws.send(frame);
      }
    } else {
      client.ws.send(frame);
    }
  }
}

function createNotification(params: {
  userId: string;
  title: string;
  body: string;
  category: string;
  referenceId?: string;
}) {
  const id = `ntf_${crypto.randomBytes(6).toString('hex')}`;
  sqlite
    .prepare(
      'INSERT INTO notifications (id, user_id, title, body, category, reference_id, is_read) VALUES (?, ?, ?, ?, ?, ?, 0)',
    )
    .run(id, params.userId, params.title, params.body, params.category, params.referenceId || '');

  const row = sqlite.prepare('SELECT * FROM notifications WHERE id = ?').get(id);
  broadcastEvent('notification:new', row, [params.userId]);
  return row;
}

function computeTier(points: number): string {
  if (points >= 700) return 'Gold Grower';
  if (points >= 300) return 'Harvester';
  return 'Seedling';
}

function awardRewardPoints(userId: string, delta: number, actionType: string, description: string, referenceId = '') {
  const row = sqlite.prepare('SELECT points FROM rewards WHERE user_id = ?').get(userId) as
    | { points: number }
    | undefined;
  const current = row ? row.points : 0;
  const nextPoints = Math.max(0, current + delta);
  const tier = computeTier(nextPoints);

  if (row) {
    sqlite
      .prepare('UPDATE rewards SET points = ?, tier = ?, updated_at = datetime(\'now\') WHERE user_id = ?')
      .run(nextPoints, tier, userId);
  } else {
    sqlite
      .prepare('INSERT INTO rewards (user_id, points, tier) VALUES (?, ?, ?)')
      .run(userId, nextPoints, tier);
  }

  const rtxId = `rtx_${crypto.randomBytes(6).toString('hex')}`;
  sqlite
    .prepare(
      'INSERT INTO reward_transactions (id, user_id, points_delta, action_type, description, reference_id) VALUES (?, ?, ?, ?, ?, ?)',
    )
    .run(rtxId, userId, delta, actionType, description, referenceId);

  broadcastEvent('rewards:updated', { userId, points: nextPoints, tier }, [userId]);
  return { points: nextPoints, tier };
}

// --- Health & Demo Account Directory ---
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'AgriConnect AI',
    realtime: 'WebSocket (/ws)',
    database: 'SQLite (Relational Schema)',
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
});

app.get('/api/demo-accounts', (_req, res) => {
  const rows = sqlite
    .prepare('SELECT id, role, full_name, mobile, preferred_language, location FROM users ORDER BY role')
    .all();
  res.json({ demoOtp: '123456', accounts: rows });
});

// --- Phase 1: Auth & Profile Routes ---
app.post('/api/auth/request-otp', (req, res) => {
  const { mobile, role } = req.body ?? {};
  if (typeof mobile !== 'string' || !/^\d{10}$/.test(mobile.trim())) {
    res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    return;
  }
  const validRoles: Role[] = ['farmer', 'buyer', 'logistics_partner', 'trading_centre', 'admin'];
  if (!validRoles.includes(role)) {
    res.status(400).json({ error: 'Invalid user role selected.' });
    return;
  }
  res.json({
    sent: true,
    isSimulatedOtp: true,
    demoOtpHint: '123456',
    message: 'Simulated Demo OTP 123456 is ready for hackathon testing.',
  });
});

app.post('/api/auth/verify-otp', (req, res) => {
  const { mobile, otp, role, fullName, location, preferredLanguage } = req.body ?? {};
  const cleanMobile = typeof mobile === 'string' ? mobile.trim() : '';
  const validRoles: Role[] = ['farmer', 'buyer', 'logistics_partner', 'trading_centre', 'admin'];

  if (!/^\d{10}$/.test(cleanMobile)) {
    res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    return;
  }
  if (otp !== '123456') {
    res.status(401).json({ error: 'Invalid Demo OTP. Use 123456 for demonstration login.' });
    return;
  }
  if (!validRoles.includes(role)) {
    res.status(400).json({ error: 'Invalid role selected.' });
    return;
  }

  let user = sqlite
    .prepare('SELECT * FROM users WHERE mobile = ? AND role = ?')
    .get(cleanMobile, role) as
    | {
        id: string;
        role: Role;
        full_name: string;
        mobile: string;
        email: string;
        preferred_language: string;
        location: string;
        verified: number;
        status: string;
      }
    | undefined;

  const lang =
    typeof preferredLanguage === 'string' && SUPPORTED_LANGUAGE_NAMES[preferredLanguage]
      ? preferredLanguage
      : 'en';

  if (!user) {
    const id = `usr_${role}_${crypto.randomBytes(4).toString('hex')}`;
    const displayName =
      typeof fullName === 'string' && fullName.trim().length >= 2
        ? fullName.trim()
        : `${role.replace('_', ' ')} (${cleanMobile.slice(-4)})`;
    const loc =
      typeof location === 'string' && location.trim().length >= 2
        ? location.trim()
        : 'Shivamogga, Karnataka';

    sqlite
      .prepare(
        `INSERT INTO users (id, role, full_name, mobile, email, preferred_language, location, verified, status)
         VALUES (?, ?, ?, ?, '', ?, ?, 1, 'active')`,
      )
      .run(id, role, displayName, cleanMobile, lang, loc);

    if (role === 'farmer') {
      sqlite
        .prepare('INSERT INTO farmer_profiles (user_id, village, district, state) VALUES (?, ?, ?, ?)')
        .run(id, loc.split(',')[0]?.trim() || loc, 'Shivamogga', 'Karnataka');
      awardRewardPoints(id, 100, 'registration', 'Free farmer registration welcome bonus', id);
    } else if (role === 'buyer' || role === 'trading_centre') {
      sqlite
        .prepare('INSERT INTO buyer_profiles (user_id, business_name, city) VALUES (?, ?, ?)')
        .run(id, displayName, loc);
      sqlite
        .prepare('INSERT INTO wallets (user_id, balance, low_balance_threshold, is_demo) VALUES (?, 25000, 5000, 1)')
        .run(id);
      sqlite
        .prepare(
          `INSERT INTO wallet_transactions (id, user_id, tx_type, amount, description, receipt_code, reference_id, is_demo)
           VALUES (?, ?, 'sandbox_topup', 25000, 'Initial Demo Sandbox Balance (No Real Money)', ?, ?, 1)`,
        )
        .run(`wtx_${crypto.randomBytes(5).toString('hex')}`, id, `RCP-${id.slice(-4).toUpperCase()}-01`, id);
    } else if (role === 'logistics_partner') {
      sqlite
        .prepare('INSERT INTO logistics_partners (user_id, company_name, base_hub) VALUES (?, ?, ?)')
        .run(id, displayName, loc);
    }

    user = sqlite.prepare('SELECT * FROM users WHERE id = ?').get(id) as typeof user;
  } else if (
    typeof preferredLanguage === 'string' &&
    SUPPORTED_LANGUAGE_NAMES[preferredLanguage]
  ) {
    sqlite.prepare('UPDATE users SET preferred_language = ? WHERE id = ?').run(preferredLanguage, user.id);
    user.preferred_language = preferredLanguage;
  }

  if (!user) {
    res.status(500).json({ error: 'Unable to provision account.' });
    return;
  }

  const token = signSessionToken({
    sub: user.id,
    role: user.role,
    name: user.full_name,
    lang: user.preferred_language,
  });

  res.json({
    token,
    isDemoAuth: true,
    user: {
      id: user.id,
      role: user.role,
      fullName: user.full_name,
      mobile: user.mobile,
      email: user.email,
      preferredLanguage: user.preferred_language,
      location: user.location,
      verified: Boolean(user.verified),
      status: user.status,
    },
  });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res: Response) => {
  res.json({ user: req.user });
});

app.put('/api/profile', requireAuth, (req: AuthedRequest, res: Response) => {
  const { fullName, location, preferredLanguage } = req.body ?? {};
  const uid = req.user!.id;

  const nextName =
    typeof fullName === 'string' && fullName.trim().length >= 2
      ? fullName.trim()
      : req.user!.fullName;
  const nextLoc =
    typeof location === 'string' && location.trim().length >= 2
      ? location.trim()
      : req.user!.location;
  const nextLang =
    typeof preferredLanguage === 'string' && SUPPORTED_LANGUAGE_NAMES[preferredLanguage]
      ? preferredLanguage
      : req.user!.language;

  sqlite
    .prepare('UPDATE users SET full_name = ?, location = ?, preferred_language = ? WHERE id = ?')
    .run(nextName, nextLoc, nextLang, uid);

  res.json({
    user: {
      ...req.user,
      fullName: nextName,
      location: nextLoc,
      preferredLanguage: nextLang,
    },
  });
});

// --- Phase 2: Crop Listings & Live WebSocket Bidding ---
app.get('/api/listings', requireAuth, (req: AuthedRequest, res: Response) => {
  const rows = sqlite
    .prepare('SELECT * FROM crop_listings WHERE status != \'removed\' ORDER BY created_at DESC')
    .all();
  res.json({ listings: rows });
});

app.post(
  '/api/listings',
  requireAuth,
  requireRole(['farmer', 'admin']),
  (req: AuthedRequest, res: Response) => {
    const {
      cropName,
      category,
      quantity,
      unit,
      grade,
      harvestDate,
      expectedPrice,
      minPrice,
      location,
      description,
      imageUrl,
      isPerishable,
      auctionHours,
    } = req.body ?? {};

    if (typeof cropName !== 'string' || cropName.trim().length < 2) {
      res.status(400).json({ error: 'Crop name must be at least 2 characters.' });
      return;
    }
    const qty = Number(quantity);
    const expP = Number(expectedPrice);
    const minP = Number(minPrice || expectedPrice);
    if (!Number.isFinite(qty) || qty <= 0) {
      res.status(400).json({ error: 'Quantity must be positive.' });
      return;
    }
    if (!Number.isFinite(expP) || expP <= 0 || !Number.isFinite(minP) || minP <= 0) {
      res.status(400).json({ error: 'Expected and minimum prices must be positive.' });
      return;
    }
    if (minP > expP) {
      res.status(400).json({ error: 'Minimum price cannot exceed expected price.' });
      return;
    }

    const id = `lst_${crypto.randomBytes(6).toString('hex')}`;
    const safeImage =
      typeof imageUrl === 'string' &&
      /^(\/src\/assets\/images\/[a-zA-Z0-9_.-]+|data:image\/jpeg;base64,[A-Za-z0-9+/=]+)$/.test(imageUrl)
        ? imageUrl
        : '/src/assets/images/crop_tomato_vegetables_1796042010021.jpg';

    const hours = Math.min(168, Math.max(6, Number(auctionHours) || 48));
    const auctionEndsAt = new Date(Date.now() + hours * 3600000).toISOString();
    const hDate =
      typeof harvestDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(harvestDate)
        ? harvestDate
        : new Date(Date.now() + (isPerishable ? 4 : 0) * 86400000).toISOString().slice(0, 10);

    sqlite
      .prepare(
        `INSERT INTO crop_listings (
          id, farmer_id, farmer_name, crop_name, category, quantity, unit, grade,
          harvest_date, expected_price, min_price, location, description, image_url,
          is_perishable, highest_bid, bid_count, auction_ends_at, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, 'available')`,
      )
      .run(
        id,
        req.user!.id,
        req.user!.fullName,
        cropName.trim(),
        typeof category === 'string' ? category : 'Vegetables',
        qty,
        typeof unit === 'string' ? unit : 'kg',
        typeof grade === 'string' ? grade : 'Grade A',
        hDate,
        expP,
        minP,
        typeof location === 'string' && location.trim() ? location.trim() : req.user!.location,
        typeof description === 'string' && description.trim().length >= 4
          ? description.trim()
          : 'Fresh farm-direct harvest lot.',
        safeImage,
        isPerishable ? 1 : 0,
        auctionEndsAt,
      );

    awardRewardPoints(
      req.user!.id,
      50,
      'listing_created',
      `Listed ${qty} ${unit || 'kg'} of ${cropName.trim()}`,
      id,
    );

    const created = sqlite.prepare('SELECT * FROM crop_listings WHERE id = ?').get(id);
    broadcastEvent('listing:created', created);
    res.status(201).json({ listing: created, pointsAwarded: 50 });
  },
);

app.get('/api/bids', requireAuth, (req: AuthedRequest, res: Response) => {
  const { listingId } = req.query;
  const rows = listingId
    ? sqlite.prepare('SELECT * FROM bids WHERE listing_id = ? ORDER BY amount DESC, created_at DESC').all(String(listingId))
    : sqlite.prepare('SELECT * FROM bids ORDER BY created_at DESC').all();
  res.json({ bids: rows });
});

app.post(
  '/api/listings/:id/bids',
  requireAuth,
  requireRole(['buyer', 'trading_centre', 'admin']),
  (req: AuthedRequest, res: Response) => {
    const listingId = req.params.id;
    const listing = sqlite.prepare('SELECT * FROM crop_listings WHERE id = ?').get(listingId) as
      | {
          id: string;
          farmer_id: string;
          crop_name: string;
          quantity: number;
          unit: string;
          min_price: number;
          highest_bid: number;
          bid_count: number;
          status: string;
        }
      | undefined;

    if (!listing) {
      res.status(404).json({ error: 'Crop listing not found.' });
      return;
    }
    if (!['available', 'bidding'].includes(listing.status)) {
      res.status(400).json({ error: 'This listing is closed and no longer accepts bids.' });
      return;
    }

    const amount = Number(req.body?.amount);
    const quantity = Number(req.body?.quantity || listing.quantity);
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 250) : '';

    if (!Number.isFinite(amount) || amount < listing.min_price) {
      res.status(400).json({
        error: `Bid must be at least the farmer minimum price of ₹${listing.min_price}/${listing.unit}.`,
      });
      return;
    }
    if (amount <= listing.highest_bid) {
      res.status(400).json({
        error: `Your bid must exceed the current highest bid of ₹${listing.highest_bid}/${listing.unit}.`,
      });
      return;
    }
    if (!Number.isFinite(quantity) || quantity <= 0 || quantity > listing.quantity) {
      res.status(400).json({ error: `Quantity must be between 1 and ${listing.quantity} ${listing.unit}.` });
      return;
    }

    // Mark previously pending bids below this amount as outbid & notify those buyers
    const previousPending = sqlite
      .prepare('SELECT id, buyer_id FROM bids WHERE listing_id = ? AND status = \'pending\'')
      .all(listingId) as { id: string; buyer_id: string }[];

    sqlite
      .prepare('UPDATE bids SET status = \'outbid\' WHERE listing_id = ? AND status = \'pending\'')
      .run(listingId);

    const bidId = `bid_${crypto.randomBytes(6).toString('hex')}`;
    sqlite
      .prepare(
        `INSERT INTO bids (id, listing_id, farmer_id, buyer_id, buyer_name, buyer_location, amount, quantity, note, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      )
      .run(
        bidId,
        listing.id,
        listing.farmer_id,
        req.user!.id,
        req.user!.fullName,
        req.user!.location || 'Karnataka',
        amount,
        quantity,
        note,
      );

    sqlite
      .prepare('UPDATE crop_listings SET highest_bid = ?, bid_count = bid_count + 1, status = \'bidding\' WHERE id = ?')
      .run(amount, listing.id);

    const newBid = sqlite.prepare('SELECT * FROM bids WHERE id = ?').get(bidId);
    const updatedListing = sqlite.prepare('SELECT * FROM crop_listings WHERE id = ?').get(listing.id);

    createNotification({
      userId: listing.farmer_id,
      title: `New Bid: ₹${amount}/${listing.unit} on ${listing.crop_name}`,
      body: `${req.user!.fullName} bid ₹${amount}/${listing.unit} for ${quantity} ${listing.unit}.`,
      category: 'bid',
      referenceId: listing.id,
    });

    for (const prev of previousPending) {
      if (prev.buyer_id !== req.user!.id) {
        createNotification({
          userId: prev.buyer_id,
          title: `Outbid on ${listing.crop_name}`,
          body: `A higher bid of ₹${amount}/${listing.unit} was placed on ${listing.crop_name}.`,
          category: 'outbid',
          referenceId: listing.id,
        });
      }
    }

    broadcastEvent('bid:created', { bid: newBid, listing: updatedListing });
    res.status(201).json({ bid: newBid, listing: updatedListing });
  },
);

app.post(
  '/api/bids/:id/accept',
  requireAuth,
  requireRole(['farmer', 'admin']),
  (req: AuthedRequest, res: Response) => {
    const bidId = req.params.id;
    const bid = sqlite.prepare('SELECT * FROM bids WHERE id = ?').get(bidId) as
      | {
          id: string;
          listing_id: string;
          farmer_id: string;
          buyer_id: string;
          buyer_name: string;
          amount: number;
          quantity: number;
          status: string;
        }
      | undefined;

    if (!bid) {
      res.status(404).json({ error: 'Bid not found.' });
      return;
    }
    if (bid.farmer_id !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Only the listing farmer can accept this bid.' });
      return;
    }
    if (bid.status !== 'pending') {
      res.status(400).json({ error: 'Only pending bids can be accepted.' });
      return;
    }

    const listing = sqlite.prepare('SELECT * FROM crop_listings WHERE id = ?').get(bid.listing_id) as
      | {
          id: string;
          farmer_id: string;
          farmer_name: string;
          crop_name: string;
          unit: string;
          location: string;
          is_perishable: number;
          status: string;
        }
      | undefined;

    if (!listing || !['available', 'bidding'].includes(listing.status)) {
      res.status(400).json({ error: 'Listing is already sold or closed.' });
      return;
    }

    sqlite.prepare('UPDATE bids SET status = \'accepted\' WHERE id = ?').run(bidId);
    sqlite
      .prepare('UPDATE bids SET status = \'rejected\' WHERE listing_id = ? AND id != ? AND status = \'pending\'')
      .run(listing.id, bidId);
    sqlite.prepare('UPDATE crop_listings SET status = \'sold\' WHERE id = ?').run(listing.id);

    const txId = `txn_${crypto.randomBytes(6).toString('hex')}`;
    const totalValue = Math.round(bid.amount * bid.quantity);
    sqlite
      .prepare(
        `INSERT INTO transactions (
          id, listing_id, bid_id, farmer_id, farmer_name, buyer_id, buyer_name,
          crop_name, quantity, unit, agreed_price, total_value, payment_status, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'confirmed')`,
      )
      .run(
        txId,
        listing.id,
        bid.id,
        listing.farmer_id,
        listing.farmer_name,
        bid.buyer_id,
        bid.buyer_name,
        listing.crop_name,
        bid.quantity,
        listing.unit,
        bid.amount,
        totalValue,
      );

    // Create initial Logistics shipment request
    const shipId = `shp_${crypto.randomBytes(5).toString('hex')}`;
    sqlite
      .prepare(
        `INSERT INTO shipments (
          id, transaction_id, listing_id, crop_name, farmer_id, buyer_id,
          pickup_location, dropoff_location, weight_kg, vehicle_type, estimated_distance_km, estimated_cost, status, is_cold_chain
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Buyer Delivery Hub', ?, ?, 110, 2200, 'searching', ?)`,
      )
      .run(
        shipId,
        txId,
        listing.id,
        listing.crop_name,
        listing.farmer_id,
        bid.buyer_id,
        listing.location,
        bid.quantity,
        listing.is_perishable ? 'Refrigerated Van' : 'Mini Truck',
        listing.is_perishable ? 1 : 0,
      );

    awardRewardPoints(
      listing.farmer_id,
      100,
      'sale_completed',
      `Accepted winning bid for ${listing.crop_name}`,
      txId,
    );

    createNotification({
      userId: bid.buyer_id,
      title: `Bid Accepted: ${listing.crop_name}`,
      body: `${listing.farmer_name} accepted your bid of ₹${bid.amount}/${listing.unit} (Total ₹${totalValue.toLocaleString('en-IN')}).`,
      category: 'accepted',
      referenceId: txId,
    });

    const updatedListing = sqlite.prepare('SELECT * FROM crop_listings WHERE id = ?').get(listing.id);
    const tx = sqlite.prepare('SELECT * FROM transactions WHERE id = ?').get(txId);
    const invoice = generateInvoiceForTransaction(txId);
    broadcastEvent('bid:accepted', { listing: updatedListing, transaction: tx, invoice });
    broadcastEvent('invoice:generated', { invoice });
    res.json({ transaction: tx, invoice, listing: updatedListing, pointsAwarded: 100 });
  },
);

app.post(
  '/api/bids/:id/reject',
  requireAuth,
  requireRole(['farmer', 'admin']),
  (req: AuthedRequest, res: Response) => {
    const bid = sqlite.prepare('SELECT * FROM bids WHERE id = ?').get(req.params.id) as
      | { id: string; farmer_id: string; buyer_id: string; listing_id: string; status: string }
      | undefined;
    if (!bid) {
      res.status(404).json({ error: 'Bid not found.' });
      return;
    }
    if (bid.farmer_id !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized.' });
      return;
    }
    sqlite.prepare('UPDATE bids SET status = \'rejected\' WHERE id = ?').run(bid.id);
    createNotification({
      userId: bid.buyer_id,
      title: 'Bid Declined',
      body: 'The farmer declined your pending bid.',
      category: 'bid',
      referenceId: bid.listing_id,
    });
    broadcastEvent('bid:rejected', { bidId: bid.id, listingId: bid.listing_id });
    res.json({ ok: true });
  },
);

// --- Phase 3: Perishable Early Orders (20% Advance Hold + Confirmation + Refund) ---
app.get('/api/early-orders', requireAuth, (req: AuthedRequest, res: Response) => {
  const rows = sqlite.prepare('SELECT * FROM early_orders ORDER BY created_at DESC').all();
  res.json({ earlyOrders: rows });
});

app.post(
  '/api/early-orders',
  requireAuth,
  requireRole(['buyer', 'trading_centre', 'admin']),
  (req: AuthedRequest, res: Response) => {
    const { listingId, quantity } = req.body ?? {};
    const listing = sqlite.prepare('SELECT * FROM crop_listings WHERE id = ?').get(listingId) as
      | {
          id: string;
          farmer_id: string;
          farmer_name: string;
          crop_name: string;
          quantity: number;
          unit: string;
          min_price: number;
          highest_bid: number;
          harvest_date: string;
          is_perishable: number;
          status: string;
        }
      | undefined;

    if (!listing) {
      res.status(404).json({ error: 'Listing not found.' });
      return;
    }
    if (!listing.is_perishable) {
      res.status(400).json({ error: 'Early orders are enabled only for perishable crops with upcoming harvest.' });
      return;
    }
    if (!['available', 'bidding'].includes(listing.status)) {
      res.status(400).json({ error: 'This listing is no longer open for early orders.' });
      return;
    }

    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0 || qty > listing.quantity) {
      res.status(400).json({ error: `Early-order quantity must be between 1 and ${listing.quantity} ${listing.unit}.` });
      return;
    }

    const lockedPrice = Math.max(listing.min_price, listing.highest_bid);
    const totalValue = Math.round(lockedPrice * qty);
    const advanceAmount = Math.round(totalValue * 0.2);

    const wallet = sqlite.prepare('SELECT balance FROM wallets WHERE user_id = ?').get(req.user!.id) as
      | { balance: number }
      | undefined;
    if (!wallet || wallet.balance < advanceAmount) {
      res.status(400).json({
        error: `Insufficient sandbox wallet balance for 20% advance (₹${advanceAmount.toLocaleString('en-IN')}). Please top up your sandbox wallet.`,
      });
      return;
    }

    const eoId = `eo_${crypto.randomBytes(6).toString('hex')}`;
    const wtxId = `wtx_${crypto.randomBytes(6).toString('hex')}`;
    const receipt = `ADV-${eoId.slice(-5).toUpperCase()}`;

    sqlite
      .prepare('UPDATE wallets SET balance = balance - ?, updated_at = datetime(\'now\') WHERE user_id = ?')
      .run(advanceAmount, req.user!.id);

    sqlite
      .prepare(
        `INSERT INTO wallet_transactions (id, user_id, tx_type, amount, description, receipt_code, reference_id, is_demo)
         VALUES (?, ?, 'advance_hold', ?, ?, ?, ?, 1)`,
      )
      .run(wtxId, req.user!.id, advanceAmount, `20% Early-Order Advance Hold: ${listing.crop_name}`, receipt, eoId);

    sqlite
      .prepare(
        `INSERT INTO early_orders (
          id, listing_id, crop_name, farmer_id, farmer_name, buyer_id, buyer_name,
          quantity, unit, locked_price, total_value, advance_amount, harvest_date, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_farmer')`,
      )
      .run(
        eoId,
        listing.id,
        listing.crop_name,
        listing.farmer_id,
        listing.farmer_name,
        req.user!.id,
        req.user!.fullName,
        qty,
        listing.unit,
        lockedPrice,
        totalValue,
        advanceAmount,
        listing.harvest_date,
      );

    createNotification({
      userId: listing.farmer_id,
      title: `New Perishable Early Order: ${listing.crop_name}`,
      body: `${req.user!.fullName} pre-booked ${qty} ${listing.unit} at ₹${lockedPrice}/${listing.unit} (20% advance held).`,
      category: 'early_order',
      referenceId: eoId,
    });

    const created = sqlite.prepare('SELECT * FROM early_orders WHERE id = ?').get(eoId);
    broadcastEvent('early_order:updated', created);
    res.status(201).json({ earlyOrder: created, advanceHeld: advanceAmount, receiptCode: receipt });
  },
);

app.post(
  '/api/early-orders/:id/confirm',
  requireAuth,
  requireRole(['farmer', 'admin']),
  (req: AuthedRequest, res: Response) => {
    const eo = sqlite.prepare('SELECT * FROM early_orders WHERE id = ?').get(req.params.id) as
      | { id: string; farmer_id: string; buyer_id: string; crop_name: string; quantity: number; unit: string; status: string }
      | undefined;

    if (!eo) {
      res.status(404).json({ error: 'Early order not found.' });
      return;
    }
    if (eo.farmer_id !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Only the listing farmer can confirm this early order.' });
      return;
    }
    if (eo.status !== 'pending_farmer') {
      res.status(400).json({ error: 'Early order has already been processed.' });
      return;
    }

    sqlite.prepare('UPDATE early_orders SET status = \'confirmed\' WHERE id = ?').run(eo.id);
    awardRewardPoints(
      eo.farmer_id,
      30,
      'early_order_confirmed',
      `Confirmed perishable early order for ${eo.crop_name}`,
      eo.id,
    );

    createNotification({
      userId: eo.buyer_id,
      title: `Early Order Confirmed: ${eo.crop_name}`,
      body: `Farmer confirmed your early order for ${eo.quantity} ${eo.unit}. Cold-chain dispatch queued.`,
      category: 'early_order',
      referenceId: eo.id,
    });

    const updated = sqlite.prepare('SELECT * FROM early_orders WHERE id = ?').get(eo.id);
    const invoice = generateInvoiceForEarlyOrder(eo.id);
    broadcastEvent('early_order:updated', updated);
    if (invoice) broadcastEvent('invoice:generated', { invoice });
    res.json({ earlyOrder: updated, invoice, pointsAwarded: 30 });
  },
);

app.post(
  '/api/early-orders/:id/cancel',
  requireAuth,
  (req: AuthedRequest, res: Response) => {
    const reason = req.body?.reason === 'harvest_failed' ? 'harvest_failed_refunded' : 'rejected_refunded';
    const eo = sqlite.prepare('SELECT * FROM early_orders WHERE id = ?').get(req.params.id) as
      | {
          id: string;
          farmer_id: string;
          buyer_id: string;
          crop_name: string;
          advance_amount: number;
          status: string;
        }
      | undefined;

    if (!eo) {
      res.status(404).json({ error: 'Early order not found.' });
      return;
    }
    if (eo.farmer_id !== req.user!.id && eo.buyer_id !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized to cancel this early order.' });
      return;
    }
    if (['rejected_refunded', 'harvest_failed_refunded', 'completed'].includes(eo.status)) {
      res.status(400).json({ error: 'This early order is already finalized or refunded.' });
      return;
    }

    sqlite.prepare('UPDATE early_orders SET status = ? WHERE id = ?').run(reason, eo.id);
    sqlite
      .prepare('UPDATE wallets SET balance = balance + ?, updated_at = datetime(\'now\') WHERE user_id = ?')
      .run(eo.advance_amount, eo.buyer_id);

    const wtxId = `wtx_${crypto.randomBytes(6).toString('hex')}`;
    sqlite
      .prepare(
        `INSERT INTO wallet_transactions (id, user_id, tx_type, amount, description, receipt_code, reference_id, is_demo)
         VALUES (?, ?, 'advance_refund', ?, ?, ?, ?, 1)`,
      )
      .run(
        wtxId,
        eo.buyer_id,
        eo.advance_amount,
        `20% Early-Order Advance Refunded (${reason.replace('_', ' ')}): ${eo.crop_name}`,
        `RFD-${eo.id.slice(-5).toUpperCase()}`,
        eo.id,
      );

    createNotification({
      userId: eo.buyer_id,
      title: `Early Order Advance Refunded: ₹${eo.advance_amount}`,
      body: `₹${eo.advance_amount.toLocaleString('en-IN')} returned to your sandbox wallet for ${eo.crop_name}.`,
      category: 'wallet',
      referenceId: eo.id,
    });

    syncInvoiceRefundStatus(eo.id);
    const updated = sqlite.prepare('SELECT * FROM early_orders WHERE id = ?').get(eo.id);
    broadcastEvent('early_order:updated', updated);
    broadcastEvent('invoice:generated', { earlyOrderId: eo.id });
    res.json({ earlyOrder: updated, refundedAmount: eo.advance_amount });
  },
);

// --- Trading Centre & Logistics Early-Order Aggregation Feeds ---
app.get('/api/trading-centre/overview', requireAuth, (req: AuthedRequest, res: Response) => {
  const aggregatedEarlyOrders = sqlite
    .prepare(
      `SELECT crop_name, unit, COUNT(*) as order_count, SUM(quantity) as total_booked_qty,
              MIN(harvest_date) as earliest_harvest, SUM(total_value) as total_value
       FROM early_orders
       WHERE status IN ('pending_farmer', 'confirmed')
       GROUP BY crop_name, unit`,
    )
    .all();

  const priceBoard = sqlite.prepare('SELECT * FROM market_prices').all();
  res.json({ aggregatedEarlyOrders, priceBoard });
});

app.get('/api/logistics/cold-chain-loads', requireAuth, (_req: AuthedRequest, res: Response) => {
  const coldChainEarlyOrders = sqlite
    .prepare(
      `SELECT * FROM early_orders WHERE status = 'confirmed' ORDER BY harvest_date ASC`,
    )
    .all();
  const openShipments = sqlite
    .prepare('SELECT * FROM shipments ORDER BY created_at DESC')
    .all();
  res.json({ coldChainEarlyOrders, openShipments });
});

// --- Transactions & Sandbox Wallet ---
app.get('/api/transactions', requireAuth, (req: AuthedRequest, res: Response) => {
  const rows =
    req.user!.role === 'admin' || req.user!.role === 'trading_centre'
      ? sqlite.prepare('SELECT * FROM transactions ORDER BY created_at DESC').all()
      : sqlite
          .prepare('SELECT * FROM transactions WHERE farmer_id = ? OR buyer_id = ? ORDER BY created_at DESC')
          .all(req.user!.id, req.user!.id);
  res.json({ transactions: rows });
});

app.get('/api/invoices', requireAuth, (req: AuthedRequest, res: Response) => {
  const invoices = queryScopedInvoices(req.user!.id, req.user!.role, {
    status: typeof req.query.status === 'string' ? req.query.status : undefined,
    crop: typeof req.query.crop === 'string' ? req.query.crop : undefined,
    search: typeof req.query.search === 'string' ? req.query.search : undefined,
    from: typeof req.query.from === 'string' ? req.query.from : undefined,
    to: typeof req.query.to === 'string' ? req.query.to : undefined,
  });
  res.json({ invoices });
});

app.get('/api/invoices/:id', requireAuth, (req: AuthedRequest, res: Response) => {
  const inv = sqlite.prepare('SELECT * FROM invoices WHERE id = ?').get(req.params.id) as
    | { id: string; farmer_id: string; buyer_id: string }
    | undefined;
  if (!inv) {
    res.status(404).json({ error: 'Invoice not found.' });
    return;
  }
  const isAllowed =
    req.user!.role === 'admin' ||
    req.user!.role === 'trading_centre' ||
    inv.farmer_id === req.user!.id ||
    inv.buyer_id === req.user!.id;
  if (!isAllowed) {
    res.status(403).json({ error: 'Unauthorized to view this invoice.' });
    return;
  }
  res.json({ invoice: inv });
});

app.get('/api/invoices/:id/html', requireAuth, (req: AuthedRequest, res: Response) => {
  const inv = sqlite.prepare('SELECT * FROM invoices WHERE id = ?').get(req.params.id) as
    | Parameters<typeof renderInvoiceHtml>[0]
    | undefined;
  if (!inv) {
    res.status(404).json({ error: 'Invoice not found.' });
    return;
  }
  const isAllowed =
    req.user!.role === 'admin' ||
    req.user!.role === 'trading_centre' ||
    inv.farmer_id === req.user!.id ||
    inv.buyer_id === req.user!.id;
  if (!isAllowed) {
    res.status(403).json({ error: 'Unauthorized to download this invoice.' });
    return;
  }
  const html = renderInvoiceHtml(inv);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  if (req.query.download === '1') {
    res.setHeader('Content-Disposition', `attachment; filename="${inv.invoice_number}.html"`);
  }
  res.send(html);
});

app.post('/api/invoices/generate/:txId', requireAuth, (req: AuthedRequest, res: Response) => {
  const tx = sqlite.prepare('SELECT id, farmer_id, buyer_id FROM transactions WHERE id = ?').get(req.params.txId) as
    | { id: string; farmer_id: string; buyer_id: string }
    | undefined;
  if (!tx) {
    res.status(404).json({ error: 'Transaction not found.' });
    return;
  }
  const isAllowed =
    req.user!.role === 'admin' ||
    req.user!.role === 'trading_centre' ||
    tx.farmer_id === req.user!.id ||
    tx.buyer_id === req.user!.id;
  if (!isAllowed) {
    res.status(403).json({ error: 'Unauthorized to generate invoice for this transaction.' });
    return;
  }
  const invoice = generateInvoiceForTransaction(tx.id);
  broadcastEvent('invoice:generated', { invoice });
  res.json({ invoice });
});

app.get('/api/reports/transactions', requireAuth, (req: AuthedRequest, res: Response) => {
  const report = buildTransactionReport(req.user!.id, req.user!.role, req.user!.fullName, {
    status: typeof req.query.status === 'string' ? req.query.status : undefined,
    crop: typeof req.query.crop === 'string' ? req.query.crop : undefined,
    search: typeof req.query.search === 'string' ? req.query.search : undefined,
    from: typeof req.query.from === 'string' ? req.query.from : undefined,
    to: typeof req.query.to === 'string' ? req.query.to : undefined,
  });

  const format = typeof req.query.format === 'string' ? req.query.format.toLowerCase() : 'json';
  const dateTag = new Date().toISOString().slice(0, 10);

  if (format === 'csv') {
    const csv = renderTransactionReportCsv(report.invoices);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="agriconnect-transactions-${dateTag}.csv"`,
    );
    res.send(csv);
    return;
  }

  if (format === 'html') {
    const html = renderTransactionReportHtml(report);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="agriconnect-statement-${dateTag}.html"`,
    );
    res.send(html);
    return;
  }

  res.json({ report });
});

app.get('/api/wallet', requireAuth, (req: AuthedRequest, res: Response) => {
  let wallet = sqlite.prepare('SELECT * FROM wallets WHERE user_id = ?').get(req.user!.id);
  if (!wallet) {
    sqlite
      .prepare('INSERT INTO wallets (user_id, balance, low_balance_threshold, is_demo) VALUES (?, 25000, 5000, 1)')
      .run(req.user!.id);
    wallet = sqlite.prepare('SELECT * FROM wallets WHERE user_id = ?').get(req.user!.id);
  }
  const history = sqlite
    .prepare('SELECT * FROM wallet_transactions WHERE user_id = ? ORDER BY created_at DESC')
    .all(req.user!.id);
  res.json({ wallet, history });
});

app.post('/api/wallet/topup', requireAuth, (req: AuthedRequest, res: Response) => {
  const amount = Number(req.body?.amount);
  const method = typeof req.body?.method === 'string' ? req.body.method : 'Sandbox UPI';
  if (!Number.isFinite(amount) || amount < 100 || amount > 50000) {
    res.status(400).json({ error: 'Sandbox wallet top-up must be between ₹100 and ₹50,000.' });
    return;
  }

  sqlite
    .prepare('INSERT OR IGNORE INTO wallets (user_id, balance, low_balance_threshold, is_demo) VALUES (?, 0, 5000, 1)')
    .run(req.user!.id);
  sqlite
    .prepare('UPDATE wallets SET balance = balance + ?, updated_at = datetime(\'now\') WHERE user_id = ?')
    .run(Math.round(amount), req.user!.id);

  const wtxId = `wtx_${crypto.randomBytes(6).toString('hex')}`;
  const receiptCode = `SBX-${Date.now().toString().slice(-6)}`;
  sqlite
    .prepare(
      `INSERT INTO wallet_transactions (id, user_id, tx_type, amount, description, receipt_code, reference_id, is_demo)
       VALUES (?, ?, 'sandbox_topup', ?, ?, ?, 'SANDBOX_GW', 1)`,
    )
    .run(wtxId, req.user!.id, Math.round(amount), `Added via ${method} (Simulated Sandbox Gateway)`, receiptCode);

  const wallet = sqlite.prepare('SELECT * FROM wallets WHERE user_id = ?').get(req.user!.id);
  const history = sqlite
    .prepare('SELECT * FROM wallet_transactions WHERE user_id = ? ORDER BY created_at DESC')
    .all(req.user!.id);
  res.json({ wallet, history, receiptCode });
});

app.post('/api/wallet/pay', requireAuth, (req: AuthedRequest, res: Response) => {
  const { transactionId } = req.body ?? {};
  const tx = sqlite.prepare('SELECT * FROM transactions WHERE id = ?').get(transactionId) as
    | { id: string; buyer_id: string; farmer_id: string; crop_name: string; total_value: number; payment_status: string }
    | undefined;
  if (!tx) {
    res.status(404).json({ error: 'Transaction not found.' });
    return;
  }
  if (tx.buyer_id !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Only the buyer can settle this transaction.' });
    return;
  }
  if (tx.payment_status === 'paid_sandbox') {
    res.status(400).json({ error: 'Transaction is already paid.' });
    return;
  }

  const wallet = sqlite.prepare('SELECT balance FROM wallets WHERE user_id = ?').get(tx.buyer_id) as
    | { balance: number }
    | undefined;
  if (!wallet || wallet.balance < tx.total_value) {
    res.status(400).json({ error: 'Insufficient sandbox wallet balance. Please add funds first.' });
    return;
  }

  sqlite
    .prepare('UPDATE wallets SET balance = balance - ?, updated_at = datetime(\'now\') WHERE user_id = ?')
    .run(tx.total_value, tx.buyer_id);
  sqlite.prepare('UPDATE transactions SET payment_status = \'paid_sandbox\' WHERE id = ?').run(tx.id);

  const wtxId = `wtx_${crypto.randomBytes(6).toString('hex')}`;
  const receiptCode = `PAY-${tx.id.slice(-5).toUpperCase()}`;
  sqlite
    .prepare(
      `INSERT INTO wallet_transactions (id, user_id, tx_type, amount, description, receipt_code, reference_id, is_demo)
       VALUES (?, ?, 'purchase_debit', ?, ?, ?, ?, 1)`,
    )
    .run(wtxId, tx.buyer_id, tx.total_value, `Sandbox Escrow Payment: ${tx.crop_name}`, receiptCode, tx.id);

  createNotification({
    userId: tx.farmer_id,
    title: `Sandbox Payment Settled: ₹${tx.total_value.toLocaleString('en-IN')}`,
    body: `Buyer settled payment for ${tx.crop_name} (Receipt ${receiptCode}).`,
    category: 'payment',
    referenceId: tx.id,
  });

  const invoice = syncInvoicePaymentStatus(tx.id, receiptCode);
  broadcastEvent('invoice:generated', { invoice });

  res.json({ ok: true, receiptCode, invoice });
});

// --- Rewards & Notifications ---
app.get('/api/rewards', requireAuth, (req: AuthedRequest, res: Response) => {
  let rewards = sqlite.prepare('SELECT * FROM rewards WHERE user_id = ?').get(req.user!.id);
  if (!rewards) {
    sqlite.prepare('INSERT INTO rewards (user_id, points, tier) VALUES (?, 100, \'Seedling\')').run(req.user!.id);
    rewards = sqlite.prepare('SELECT * FROM rewards WHERE user_id = ?').get(req.user!.id);
  }
  const history = sqlite
    .prepare('SELECT * FROM reward_transactions WHERE user_id = ? ORDER BY created_at DESC')
    .all(req.user!.id);
  res.json({ rewards, history });
});

app.post('/api/rewards/redeem', requireAuth, (req: AuthedRequest, res: Response) => {
  const { itemTitle, pointsCost } = req.body ?? {};
  const cost = Number(pointsCost);
  if (typeof itemTitle !== 'string' || !Number.isFinite(cost) || cost <= 0) {
    res.status(400).json({ error: 'Invalid reward redemption request.' });
    return;
  }
  const row = sqlite.prepare('SELECT points FROM rewards WHERE user_id = ?').get(req.user!.id) as
    | { points: number }
    | undefined;
  if (!row || row.points < cost) {
    res.status(400).json({ error: 'Insufficient reward points for this item.' });
    return;
  }
  const updated = awardRewardPoints(
    req.user!.id,
    -Math.round(cost),
    'redeemed',
    `Redeemed loyalty credit: ${itemTitle.trim()}`,
    `rdm_${Date.now()}`,
  );
  res.json({ rewards: updated });
});

app.get('/api/notifications', requireAuth, (req: AuthedRequest, res: Response) => {
  const rows = sqlite
    .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 40')
    .all(req.user!.id);
  res.json({ notifications: rows });
});

app.post('/api/notifications/read-all', requireAuth, (req: AuthedRequest, res: Response) => {
  sqlite.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.user!.id);
  res.json({ ok: true });
});

// --- Server-side Multilingual Gemini Tool-Calling Voice & Agricultural Assistant ---
const AGRI_TOOL_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: 'get_active_bids',
    description:
      'Fetch live crop listings and active bids for the signed-in user or matching a crop name.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        cropName: {
          type: Type.STRING,
          description: 'Optional crop keyword such as tomato, ragi, turmeric, or coffee.',
        },
      },
    },
  },
  {
    name: 'get_market_prices',
    description:
      'Fetch regional simulated APMC market prices, transport cost per kg, and net realization per hub.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        cropName: {
          type: Type.STRING,
          description: 'Optional crop name to filter market prices.',
        },
      },
    },
  },
  {
    name: 'forecast_price',
    description:
      'Compute a 4-week simulated linear trend price forecast (INR/kg) for a given crop.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        cropName: {
          type: Type.STRING,
          description: 'Crop name to forecast (e.g. Tomatoes, Finger Millet, Turmeric, Coffee).',
        },
      },
      required: ['cropName'],
    },
  },
  {
    name: 'estimate_transport_cost',
    description:
      'Estimate freight cost and recommend vehicle type (Refrigerated Van vs Mini Truck) based on weight, distance, and perishability.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        weightKg: {
          type: Type.NUMBER,
          description: 'Load weight in kilograms.',
        },
        distanceKm: {
          type: Type.NUMBER,
          description: 'Estimated route distance in kilometers.',
        },
        isPerishable: {
          type: Type.BOOLEAN,
          description: 'True if crop is perishable and needs cold-chain transport.',
        },
      },
      required: ['weightKg', 'distanceKm'],
    },
  },
  {
    name: 'get_rewards_and_early_orders',
    description:
      'Get the signed-in user reward points, tier, wallet balance, and active perishable early orders.',
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: 'track_shipments',
    description: 'Track active shipments and cold-chain logistics status for the current user.',
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: 'recommend_buyers',
    description:
      'List active buyers and recent high bidders on the platform to help farmers discover buyers.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        cropName: {
          type: Type.STRING,
          description: 'Optional crop keyword.',
        },
      },
    },
  },
];

function executeAgriTool(
  name: string,
  args: Record<string, unknown>,
  userId: string,
  userRole: Role,
): { result: unknown; label: string; routeHint?: string } {
  const cropFilter = typeof args?.cropName === 'string' ? args.cropName.trim().toLowerCase() : '';

  if (name === 'get_active_bids') {
    const listings = sqlite
      .prepare(
        `SELECT id, crop_name, farmer_id, farmer_name, quantity, unit, min_price, expected_price,
                highest_bid, bid_count, location, is_perishable, harvest_date, status
         FROM crop_listings WHERE status != 'removed' ORDER BY created_at DESC LIMIT 12`,
      )
      .all() as Array<Record<string, unknown>>;

    const filteredListings = cropFilter
      ? listings.filter((l) => String(l.crop_name).toLowerCase().includes(cropFilter))
      : listings;

    const myBids = sqlite
      .prepare(
        `SELECT b.id, b.listing_id, b.buyer_name, b.amount, b.quantity, b.status, c.crop_name, c.unit
         FROM bids b JOIN crop_listings c ON c.id = b.listing_id
         WHERE b.farmer_id = ? OR b.buyer_id = ?
         ORDER BY b.created_at DESC LIMIT 10`,
      )
      .all(userId, userId);

    return {
      label: 'Active Bids & Listings',
      routeHint: userRole === 'farmer' ? '/my-crops' : '/marketplace',
      result: { listings: filteredListings, userBids: myBids },
    };
  }

  if (name === 'get_market_prices') {
    const rows = sqlite
      .prepare('SELECT crop_name, market_hub, price_per_kg, transport_cost_per_kg, week_label FROM market_prices')
      .all() as Array<{
      crop_name: string;
      market_hub: string;
      price_per_kg: number;
      transport_cost_per_kg: number;
      week_label: string;
    }>;

    const matched = cropFilter
      ? rows.filter((r) => {
          const c = r.crop_name.toLowerCase();
          const tomatoMatch =
            /tomato|ಟೊಮೇಟೊ|टमाटर|टोमॅटो|தக்காளி|టమోటా|തക്കാളി|ટામેટ|টমেটো|ਟਮਾਟਰ|ଟମାଟୋ|ٹماٹر|বিলাহী|गोलभेडा|रक्तफल|ٽماٽ|बांलाय|ᱴᱚᱢᱟᱴᱚ/.test(
              cropFilter,
            ) && c.includes('tomato');
          const ragiMatch =
            /ragi|ರಾಗಿ|रागी|கேழ்வரகு|రాగి|नाचणी|തിന|રાગી|রাগি|ਰਾਗੀ/.test(cropFilter) &&
            c.includes('ragi');
          const turmericMatch =
            /turmeric|ಅರಿಶಿನ|हल्दी|हळद|மஞ்சள்|పసుపు|മഞ്ഞൾ|હળદર|হলুদ|ਹਲਦੀ|ହଳଦୀ|ہلدی/.test(
              cropFilter,
            ) && c.includes('turmeric');
          return c.includes(cropFilter) || tomatoMatch || ragiMatch || turmericMatch;
        })
      : rows;

    const enriched = (matched.length > 0 ? matched : rows).map((r) => ({
      ...r,
      net_realization_per_kg: Number((r.price_per_kg - r.transport_cost_per_kg).toFixed(2)),
      note: 'Simulated Market Benchmark',
    }));

    return {
      label: 'Simulated Market Benchmarks',
      routeHint: '/trading-centre',
      result: { hubs: enriched },
    };
  }

  if (name === 'forecast_price') {
    const cropRaw = cropFilter || 'tomatoes';
    const baseRow = sqlite
      .prepare('SELECT crop_name, market_hub, price_per_kg FROM market_prices')
      .all() as Array<{ crop_name: string; market_hub: string; price_per_kg: number }>;

    const matched = baseRow.filter((r) => r.crop_name.toLowerCase().includes(cropRaw));
    const avgPrice =
      matched.length > 0
        ? matched.reduce((s, r) => s + r.price_per_kg, 0) / matched.length
        : 32;

    const forecast = [1, 2, 3, 4].map((wk) => ({
      week: `Week +${wk} (Simulated Forecast)`,
      projected_price_per_kg: Number((avgPrice * (1 + wk * 0.032)).toFixed(2)),
    }));

    return {
      label: '4-Week Simulated Price Forecast',
      routeHint: '/trading-centre',
      result: { crop: cropRaw, currentAvgPerKg: Number(avgPrice.toFixed(2)), forecast },
    };
  }

  if (name === 'estimate_transport_cost') {
    const weightKg = Math.max(10, Number(args?.weightKg) || 200);
    const distanceKm = Math.max(5, Number(args?.distanceKm) || 120);
    const isPerishable = Boolean(args?.isPerishable);
    const vehicle = isPerishable || weightKg <= 1500 ? (isPerishable ? 'Refrigerated Van' : 'Mini Truck') : 'Medium Agri Truck';
    const perKm = isPerishable ? 24 : weightKg > 1500 ? 28 : 18;
    const estimatedCost = Math.round(distanceKm * perKm + 350);

    return {
      label: 'Freight & Cold-Chain Estimator',
      routeHint: '/logistics',
      result: {
        recommendedVehicle: vehicle,
        weightKg,
        distanceKm,
        perKmRateInr: perKm,
        estimatedTotalCostInr: estimatedCost,
        costPerKgInr: Number((estimatedCost / weightKg).toFixed(2)),
      },
    };
  }

  if (name === 'get_rewards_and_early_orders') {
    const rewards = sqlite.prepare('SELECT points, tier FROM rewards WHERE user_id = ?').get(userId);
    const wallet = sqlite.prepare('SELECT balance, low_balance_threshold FROM wallets WHERE user_id = ?').get(userId);
    const earlyOrders = sqlite
      .prepare(
        `SELECT id, crop_name, quantity, unit, locked_price, advance_amount, harvest_date, status
         FROM early_orders WHERE farmer_id = ? OR buyer_id = ? ORDER BY created_at DESC LIMIT 6`,
      )
      .all(userId, userId);

    return {
      label: 'Rewards, Wallet & Early Orders',
      routeHint: userRole === 'farmer' ? '/rewards' : '/early-orders',
      result: { rewards, wallet, earlyOrders },
    };
  }

  if (name === 'track_shipments') {
    const rows = sqlite
      .prepare(
        `SELECT id, crop_name, pickup_location, dropoff_location, weight_kg, vehicle_type, estimated_cost, status, is_cold_chain
         FROM shipments WHERE farmer_id = ? OR buyer_id = ? OR partner_id = ? OR status = 'searching'
         ORDER BY created_at DESC LIMIT 6`,
      )
      .all(userId, userId, userId);

    return {
      label: 'Shipment Tracker',
      routeHint: '/logistics',
      result: { shipments: rows },
    };
  }

  if (name === 'recommend_buyers') {
    const buyers = sqlite
      .prepare(
        `SELECT u.full_name, u.location, bp.buyer_type
         FROM users u LEFT JOIN buyer_profiles bp ON bp.user_id = u.id
         WHERE u.role = 'buyer' LIMIT 6`,
      )
      .all();

    return {
      label: 'Recommended Buyers',
      routeHint: '/marketplace',
      result: { activeBuyers: buyers },
    };
  }

  return { label: name, result: { error: 'Unknown tool requested.' } };
}

function stripMarkdownForSpeech(text: string): string {
  return text
    .replace(/[*_`#>~]/g, '')
    .replace(/\[(.*?)\]\(.*?\)/g, '$1')
    .replace(/\n{2,}/g, '. ')
    .replace(/\n/g, ', ')
    .trim();
}

async function generateWithRetry(
  ai: GoogleGenAI,
  contents: Content[],
  systemInstruction: string,
) {
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
          tools: [{ functionDeclarations: AGRI_TOOL_DECLARATIONS }],
        },
      });
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient503 = msg.includes('503') || msg.includes('UNAVAILABLE');
      if (!isTransient503 || attempt === 1) break;
      await new Promise((r) => setTimeout(r, 900));
    }
  }
  throw lastErr;
}

app.post('/api/ai/assistant', requireAuth, async (req: AuthedRequest, res: Response) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: 'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }
  const { message, language, history } = req.body ?? {};
  if (typeof message !== 'string' || !message.trim()) {
    res.status(400).json({ error: 'Please enter or speak a message.' });
    return;
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const targetLang =
    typeof language === 'string' && SUPPORTED_LANGUAGE_NAMES[language]
      ? SUPPORTED_LANGUAGE_NAMES[language]
      : 'English';

  const systemInstruction = `You are AgriConnect AI Voice & Trading Assistant, helping ${req.user!.fullName} (role: ${req.user!.role}, location: ${req.user!.location}).
ALWAYS reply clearly, warmly, and concisely in ${targetLang} so it works smoothly both on screen and when read aloud via voice synthesis.
Always call the provided tools whenever the user asks about crop prices, active bids, market hubs, price forecasts, transport costs, rewards, early orders, shipments, or buyers.
Always label regional benchmark prices and forecasts as Simulated Market Benchmarks / Forecasts when citing them, and keep numbers clear.`;

  const conversation: Content[] = [];
  if (Array.isArray(history)) {
    for (const item of history.slice(-6)) {
      if (
        item &&
        (item.role === 'user' || item.role === 'assistant') &&
        typeof item.text === 'string' &&
        item.text.trim()
      ) {
        conversation.push({
          role: item.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: item.text.trim() }],
        });
      }
    }
  }
  conversation.push({ role: 'user', parts: [{ text: message.trim() }] });

  const toolsUsed = new Set<string>();
  let suggestedRoute: string | null = null;

  try {
    let response = await generateWithRetry(ai, conversation, systemInstruction);

    for (let step = 0; step < 3; step++) {
      const calls = response.functionCalls;
      const modelContent = response.candidates?.[0]?.content;
      if (!calls || calls.length === 0 || !modelContent) {
        break;
      }

      conversation.push(modelContent);
      const responseParts: Part[] = [];

      for (const call of calls) {
        const exec = executeAgriTool(
          call.name || '',
          (call.args as Record<string, unknown>) || {},
          req.user!.id,
          req.user!.role,
        );
        toolsUsed.add(exec.label);
        if (exec.routeHint && !suggestedRoute) {
          suggestedRoute = exec.routeHint;
        }
        responseParts.push({
          functionResponse: {
            id: call.id,
            name: call.name || '',
            response: { output: exec.result },
          },
        });
      }

      conversation.push({ role: 'user', parts: responseParts });
      response = await generateWithRetry(ai, conversation, systemInstruction);
    }

    const reply = response.text?.trim() || 'Unable to generate a response right now.';
    res.json({
      reply,
      speechText: stripMarkdownForSpeech(reply),
      toolsUsed: Array.from(toolsUsed),
      suggestedRoute,
    });
  } catch (err: unknown) {
    const raw = err instanceof Error ? err.message : 'Gemini request failed.';
    if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
      res.status(429).json({
        error: 'Voice AI rate limit reached (requests per minute). Please wait 15 seconds and try again.',
      });
      return;
    }
    res.status(502).json({
      error:
        raw.includes('UNAVAILABLE') || raw.includes('503')
          ? 'The AI service is momentarily busy. Please tap Send or Speak again in a few seconds.'
          : raw,
    });
  }
});

app.post('/api/ai/transcribe', requireAuth, async (req: AuthedRequest, res: Response) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: 'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const { audioBase64, mimeType, language } = req.body ?? {};
  if (typeof audioBase64 !== 'string' || audioBase64.length < 32) {
    res.status(400).json({ error: 'No audio recording was received.' });
    return;
  }

  const allowedMime =
    typeof mimeType === 'string' && /^audio\/(webm|mp4|mpeg|wav|ogg|aac|mp3)(;.*)?$/i.test(mimeType)
      ? mimeType.split(';')[0].toLowerCase()
      : 'audio/webm';

  const langLabel =
    typeof language === 'string' && SUPPORTED_LANGUAGE_NAMES[language]
      ? SUPPORTED_LANGUAGE_NAMES[language]
      : 'English';

  const aiBeta = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const audioParts = [
    {
      inlineData: {
        mimeType: allowedMime,
        data: audioBase64,
      },
    },
    {
      text: `Transcribe the spoken agricultural query accurately in ${langLabel}. Output ONLY the exact transcribed text in the speaker's script without commentary or quotes.`,
    },
  ];

  try {
    let response;
    try {
      response = await aiBeta.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: { parts: audioParts },
      });
    } catch (primaryErr: unknown) {
      const msg = primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
      if (!msg.includes('404') && !msg.includes('NOT_FOUND')) {
        throw primaryErr;
      }
      const aiDefault = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });
      response = await aiDefault.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts: audioParts },
      });
    }

    const transcript = (response.text || '').trim();
    if (!transcript) {
      res.status(422).json({
        error: 'No clear speech detected in the recording. Please speak closer to your microphone and try again.',
      });
      return;
    }

    res.json({ transcript });
  } catch (err: unknown) {
    const raw = err instanceof Error ? err.message : 'Audio transcription failed.';
    if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
      res.status(429).json({
        error: 'Speech transcription rate limit reached. Please wait a few seconds and try again.',
      });
      return;
    }
    res.status(502).json({ error: raw });
  }
});

app.post('/api/ai/speak', requireAuth, async (req: AuthedRequest, res: Response) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: 'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const { text, language } = req.body ?? {};
  if (typeof text !== 'string' || !text.trim()) {
    res.status(400).json({ error: 'Text to speak is required.' });
    return;
  }

  const langLabel =
    typeof language === 'string' && SUPPORTED_LANGUAGE_NAMES[language]
      ? SUPPORTED_LANGUAGE_NAMES[language]
      : 'English';

  const aiBeta = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  try {
    const response = await aiBeta.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `Read aloud warmly and clearly in ${langLabel}: ${text.trim().slice(0, 1200)}`,
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const audioBase64 =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!audioBase64) {
      res.status(502).json({ error: 'Unable to synthesize speech audio.' });
      return;
    }
    res.json({ audioBase64, mimeType: 'audio/wav' });
  } catch (err: unknown) {
    const raw = err instanceof Error ? err.message : 'TTS generation failed.';
    if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
      res.status(429).json({
        error: 'Voice audio rate limit reached. Please wait a few seconds or use browser audio.',
      });
      return;
    }
    res.status(502).json({ error: raw });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`AgriConnect AI server (REST + WebSockets) running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup error:', err);
  process.exit(1);
});
