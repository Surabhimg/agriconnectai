import crypto from 'node:crypto';
import { sqlite } from './db.ts';
import type { Role } from './auth.ts';

export interface InvoiceRecord {
  id: string;
  invoice_number: string;
  transaction_id: string | null;
  early_order_id: string | null;
  farmer_id: string;
  farmer_name: string;
  farmer_location: string;
  buyer_id: string;
  buyer_name: string;
  buyer_location: string;
  crop_name: string;
  category: string;
  grade: string;
  hsn_code: string;
  quantity: number;
  unit: string;
  unit_price: number;
  subtotal: number;
  platform_fee: number;
  gst_rate: number;
  tax_amount: number;
  advance_paid: number;
  net_payable: number;
  farmer_net_payout: number;
  middleman_savings: number;
  settlement_status: 'pending' | 'advance_paid' | 'paid_sandbox' | 'refunded';
  receipt_code: string;
  verification_hash: string;
  issued_at: string;
  paid_at: string | null;
}

export interface ReportFilter {
  status?: string;
  crop?: string;
  search?: string;
  from?: string;
  to?: string;
}

function escapeHtml(value: string | number | null | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = String(value ?? '');
  if (/[",\r\n]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

export function getHsnCodeForCategory(category: string): string {
  const c = category.toLowerCase();
  if (c.includes('vegetable')) return '070999';
  if (c.includes('grain') || c.includes('millet')) return '100821';
  if (c.includes('spice') || c.includes('turmeric')) return '091030';
  if (c.includes('coffee') || c.includes('plantation')) return '090111';
  if (c.includes('fruit')) return '081090';
  return '070200';
}

function computeVerificationHash(payload: {
  invoiceNumber: string;
  farmerId: string;
  buyerId: string;
  subtotal: number;
  issuedAt: string;
}): string {
  const digest = crypto
    .createHash('sha256')
    .update(
      `${payload.invoiceNumber}|${payload.farmerId}|${payload.buyerId}|${payload.subtotal}|${payload.issuedAt}`,
    )
    .digest('hex');
  return `AGRI-${digest.slice(0, 12).toUpperCase()}`;
}

function nextInvoiceNumber(): string {
  const row = sqlite.prepare('SELECT COUNT(*) as c FROM invoices').get() as { c: number };
  const year = new Date().getFullYear();
  let seq = (row?.c || 0) + 1001;
  while (
    sqlite
      .prepare('SELECT 1 FROM invoices WHERE invoice_number = ?')
      .get(`INV-AGRI-${year}-${String(seq).padStart(4, '0')}`)
  ) {
    seq += 1;
  }
  return `INV-AGRI-${year}-${String(seq).padStart(4, '0')}`;
}

export function generateInvoiceForTransaction(
  txId: string,
  receiptCodeOverride?: string,
): InvoiceRecord | null {
  const tx = sqlite.prepare('SELECT * FROM transactions WHERE id = ?').get(txId) as
    | {
        id: string;
        listing_id: string;
        bid_id: string | null;
        early_order_id: string | null;
        farmer_id: string;
        farmer_name: string;
        buyer_id: string;
        buyer_name: string;
        crop_name: string;
        quantity: number;
        unit: string;
        agreed_price: number;
        total_value: number;
        payment_status: 'pending' | 'paid_sandbox' | 'refunded';
        created_at: string;
      }
    | undefined;

  if (!tx) return null;

  const existing = sqlite
    .prepare('SELECT * FROM invoices WHERE transaction_id = ?')
    .get(tx.id) as InvoiceRecord | undefined;

  if (existing) {
    const nextStatus = tx.payment_status === 'paid_sandbox' ? 'paid_sandbox' : existing.settlement_status;
    const nextReceipt = receiptCodeOverride || existing.receipt_code;
    const nextPaidAt =
      nextStatus === 'paid_sandbox' ? existing.paid_at || new Date().toISOString() : existing.paid_at;

    if (
      nextStatus !== existing.settlement_status ||
      nextReceipt !== existing.receipt_code ||
      nextPaidAt !== existing.paid_at
    ) {
      sqlite
        .prepare(
          'UPDATE invoices SET settlement_status = ?, receipt_code = ?, paid_at = ? WHERE id = ?',
        )
        .run(nextStatus, nextReceipt, nextPaidAt, existing.id);
    }
    return sqlite
      .prepare('SELECT * FROM invoices WHERE id = ?')
      .get(existing.id) as unknown as InvoiceRecord;
  }

  const listing = sqlite
    .prepare('SELECT category, grade, location FROM crop_listings WHERE id = ?')
    .get(tx.listing_id) as { category: string; grade: string; location: string } | undefined;

  const farmerUser = sqlite
    .prepare('SELECT location FROM users WHERE id = ?')
    .get(tx.farmer_id) as { location: string } | undefined;

  const buyerUser = sqlite
    .prepare('SELECT location FROM users WHERE id = ?')
    .get(tx.buyer_id) as { location: string } | undefined;

  let advancePaid = 0;
  if (tx.early_order_id) {
    const eo = sqlite
      .prepare('SELECT advance_amount FROM early_orders WHERE id = ?')
      .get(tx.early_order_id) as { advance_amount: number } | undefined;
    advancePaid = eo?.advance_amount || 0;
  }

  const category = listing?.category || 'Agricultural Produce';
  const grade = listing?.grade || 'Grade A';
  const hsnCode = getHsnCodeForCategory(category);
  const subtotal = Math.round(tx.total_value);
  const platformFee = 0; // Farmer direct sales are always 0% commission
  const gstRate = 0; // Unprocessed raw farm produce is 0% GST under Indian GST HSN
  const taxAmount = 0;
  const netPayable =
    tx.payment_status === 'paid_sandbox' ? 0 : Math.max(0, subtotal - advancePaid);
  const farmerNetPayout = subtotal;
  const middlemanSavings = Math.round(subtotal * 0.08);

  const invId = `inv_${crypto.randomBytes(6).toString('hex')}`;
  const invoiceNumber = nextInvoiceNumber();
  const issuedAt = tx.created_at || new Date().toISOString();
  const receiptCode =
    receiptCodeOverride ||
    (tx.payment_status === 'paid_sandbox' ? `PAY-${tx.id.slice(-5).toUpperCase()}` : `TXN-${tx.id.slice(-5).toUpperCase()}`);
  const verificationHash = computeVerificationHash({
    invoiceNumber,
    farmerId: tx.farmer_id,
    buyerId: tx.buyer_id,
    subtotal,
    issuedAt,
  });

  sqlite
    .prepare(
      `INSERT INTO invoices (
        id, invoice_number, transaction_id, early_order_id,
        farmer_id, farmer_name, farmer_location,
        buyer_id, buyer_name, buyer_location,
        crop_name, category, grade, hsn_code,
        quantity, unit, unit_price, subtotal,
        platform_fee, gst_rate, tax_amount,
        advance_paid, net_payable, farmer_net_payout, middleman_savings,
        settlement_status, receipt_code, verification_hash, issued_at, paid_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      invId,
      invoiceNumber,
      tx.id,
      tx.early_order_id || null,
      tx.farmer_id,
      tx.farmer_name,
      listing?.location || farmerUser?.location || 'Karnataka',
      tx.buyer_id,
      tx.buyer_name,
      buyerUser?.location || 'Karnataka',
      tx.crop_name,
      category,
      grade,
      hsnCode,
      tx.quantity,
      tx.unit,
      tx.agreed_price,
      subtotal,
      platformFee,
      gstRate,
      taxAmount,
      advancePaid,
      netPayable,
      farmerNetPayout,
      middlemanSavings,
      tx.payment_status,
      receiptCode,
      verificationHash,
      issuedAt,
      tx.payment_status === 'paid_sandbox' ? issuedAt : null,
    );

  return sqlite
    .prepare('SELECT * FROM invoices WHERE id = ?')
    .get(invId) as unknown as InvoiceRecord;
}

export function generateInvoiceForEarlyOrder(eoId: string): InvoiceRecord | null {
  const eo = sqlite.prepare('SELECT * FROM early_orders WHERE id = ?').get(eoId) as
    | {
        id: string;
        listing_id: string;
        crop_name: string;
        farmer_id: string;
        farmer_name: string;
        buyer_id: string;
        buyer_name: string;
        quantity: number;
        unit: string;
        locked_price: number;
        total_value: number;
        advance_amount: number;
        status: string;
        created_at: string;
      }
    | undefined;

  if (!eo) return null;

  const existing = sqlite
    .prepare('SELECT * FROM invoices WHERE early_order_id = ?')
    .get(eo.id) as InvoiceRecord | undefined;

  if (existing) {
    const status =
      eo.status === 'rejected_refunded' || eo.status === 'harvest_failed_refunded'
        ? 'refunded'
        : eo.status === 'completed'
          ? 'paid_sandbox'
          : 'advance_paid';
    if (status !== existing.settlement_status) {
      sqlite
        .prepare('UPDATE invoices SET settlement_status = ? WHERE id = ?')
        .run(status, existing.id);
    }
    return sqlite
      .prepare('SELECT * FROM invoices WHERE id = ?')
      .get(existing.id) as unknown as InvoiceRecord;
  }

  const listing = sqlite
    .prepare('SELECT category, grade, location FROM crop_listings WHERE id = ?')
    .get(eo.listing_id) as { category: string; grade: string; location: string } | undefined;

  const farmerUser = sqlite
    .prepare('SELECT location FROM users WHERE id = ?')
    .get(eo.farmer_id) as { location: string } | undefined;
  const buyerUser = sqlite
    .prepare('SELECT location FROM users WHERE id = ?')
    .get(eo.buyer_id) as { location: string } | undefined;

  const category = listing?.category || 'Perishable Produce';
  const grade = listing?.grade || 'Grade A';
  const hsnCode = getHsnCodeForCategory(category);
  const subtotal = Math.round(eo.total_value);
  const advancePaid = Math.round(eo.advance_amount);
  const netPayable = Math.max(0, subtotal - advancePaid);
  const middlemanSavings = Math.round(subtotal * 0.08);
  const invId = `inv_${crypto.randomBytes(6).toString('hex')}`;
  const invoiceNumber = nextInvoiceNumber();
  const issuedAt = eo.created_at || new Date().toISOString();
  const receiptCode = `ADV-${eo.id.slice(-5).toUpperCase()}`;
  const status =
    eo.status === 'rejected_refunded' || eo.status === 'harvest_failed_refunded'
      ? 'refunded'
      : eo.status === 'completed'
        ? 'paid_sandbox'
        : 'advance_paid';

  const verificationHash = computeVerificationHash({
    invoiceNumber,
    farmerId: eo.farmer_id,
    buyerId: eo.buyer_id,
    subtotal,
    issuedAt,
  });

  sqlite
    .prepare(
      `INSERT INTO invoices (
        id, invoice_number, transaction_id, early_order_id,
        farmer_id, farmer_name, farmer_location,
        buyer_id, buyer_name, buyer_location,
        crop_name, category, grade, hsn_code,
        quantity, unit, unit_price, subtotal,
        platform_fee, gst_rate, tax_amount,
        advance_paid, net_payable, farmer_net_payout, middleman_savings,
        settlement_status, receipt_code, verification_hash, issued_at, paid_at
      ) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
    )
    .run(
      invId,
      invoiceNumber,
      eo.id,
      eo.farmer_id,
      eo.farmer_name,
      listing?.location || farmerUser?.location || 'Karnataka',
      eo.buyer_id,
      eo.buyer_name,
      buyerUser?.location || 'Karnataka',
      eo.crop_name,
      category,
      grade,
      hsnCode,
      eo.quantity,
      eo.unit,
      eo.locked_price,
      subtotal,
      advancePaid,
      netPayable,
      subtotal,
      middlemanSavings,
      status,
      receiptCode,
      verificationHash,
      issuedAt,
    );

  return sqlite
    .prepare('SELECT * FROM invoices WHERE id = ?')
    .get(invId) as unknown as InvoiceRecord;
}

export function syncInvoicePaymentStatus(txId: string, receiptCode: string): InvoiceRecord | null {
  const existing = sqlite
    .prepare('SELECT * FROM invoices WHERE transaction_id = ?')
    .get(txId) as InvoiceRecord | undefined;

  if (!existing) {
    return generateInvoiceForTransaction(txId, receiptCode);
  }

  sqlite
    .prepare(
      `UPDATE invoices
       SET settlement_status = 'paid_sandbox',
           receipt_code = ?,
           net_payable = 0,
           paid_at = datetime('now')
       WHERE id = ?`,
    )
    .run(receiptCode, existing.id);

  return sqlite
    .prepare('SELECT * FROM invoices WHERE id = ?')
    .get(existing.id) as unknown as InvoiceRecord;
}

export function syncInvoiceRefundStatus(eoId: string): void {
  sqlite
    .prepare(
      `UPDATE invoices SET settlement_status = 'refunded', net_payable = 0 WHERE early_order_id = ?`,
    )
    .run(eoId);
}

export function ensureInvoicesBackfilled(): void {
  // Seed 2 realistic direct trade transactions if none exist yet (handles existing DB upgrades seamlessly)
  const txCount = (sqlite.prepare('SELECT COUNT(*) as c FROM transactions').get() as { c: number }).c;
  if (txCount === 0) {
    const ragiListing = sqlite
      .prepare('SELECT id FROM crop_listings WHERE id = ?')
      .get('lst_ragi_mandya');
    const turmericListing = sqlite
      .prepare('SELECT id FROM crop_listings WHERE id = ?')
      .get('lst_turmeric_erode');
    const farmerLakshmi = sqlite
      .prepare('SELECT id FROM users WHERE id = ?')
      .get('usr_farmer_lakshmi');
    const buyerFreshmart = sqlite
      .prepare('SELECT id FROM users WHERE id = ?')
      .get('usr_buyer_freshmart');
    const buyerDeccan = sqlite
      .prepare('SELECT id FROM users WHERE id = ?')
      .get('usr_buyer_deccan');
    const farmerRamesh = sqlite
      .prepare('SELECT id FROM users WHERE id = ?')
      .get('usr_farmer_ramesh');

    if (ragiListing && farmerLakshmi && buyerFreshmart) {
      sqlite
        .prepare(
          `INSERT OR IGNORE INTO transactions (
            id, listing_id, bid_id, early_order_id, farmer_id, farmer_name, buyer_id, buyer_name,
            crop_name, quantity, unit, agreed_price, total_value, payment_status, status, created_at
          ) VALUES (?, ?, NULL, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'paid_sandbox', 'completed', datetime('now', '-2 days'))`,
        )
        .run(
          'txn_seed_ragi_01',
          'lst_ragi_mandya',
          'usr_farmer_lakshmi',
          'Lakshmi Devi',
          'usr_buyer_freshmart',
          'FreshMart Agro Traders',
          'Organic Finger Millet (Ragi)',
          600,
          'kg',
          41,
          24600,
        );
    }

    if (turmericListing && farmerRamesh && buyerDeccan) {
      sqlite
        .prepare(
          `INSERT OR IGNORE INTO transactions (
            id, listing_id, bid_id, early_order_id, farmer_id, farmer_name, buyer_id, buyer_name,
            crop_name, quantity, unit, agreed_price, total_value, payment_status, status, created_at
          ) VALUES (?, ?, NULL, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'confirmed', datetime('now', '-1 days'))`,
        )
        .run(
          'txn_seed_turm_02',
          'lst_turmeric_erode',
          'usr_farmer_ramesh',
          'Ramesh Gowda',
          'usr_buyer_deccan',
          'Deccan Spice & Produce',
          'Cured Golden Turmeric Fingers',
          250,
          'kg',
          126,
          31500,
        );
    }
  }

  const missingTx = sqlite
    .prepare(
      `SELECT t.id FROM transactions t
       LEFT JOIN invoices i ON i.transaction_id = t.id
       WHERE i.id IS NULL`,
    )
    .all() as { id: string }[];

  for (const row of missingTx) {
    generateInvoiceForTransaction(row.id);
  }

  const missingEo = sqlite
    .prepare(
      `SELECT e.id FROM early_orders e
       LEFT JOIN invoices i ON i.early_order_id = e.id
       WHERE e.status IN ('confirmed', 'completed', 'rejected_refunded', 'harvest_failed_refunded')
         AND i.id IS NULL`,
    )
    .all() as { id: string }[];

  for (const row of missingEo) {
    generateInvoiceForEarlyOrder(row.id);
  }
}

export function queryScopedInvoices(
  userId: string,
  role: Role,
  filter: ReportFilter,
): InvoiceRecord[] {
  const isGlobal = role === 'admin' || role === 'trading_centre';
  const rows = (
    isGlobal
      ? sqlite.prepare('SELECT * FROM invoices ORDER BY issued_at DESC').all()
      : sqlite
          .prepare('SELECT * FROM invoices WHERE farmer_id = ? OR buyer_id = ? ORDER BY issued_at DESC')
          .all(userId, userId)
  ) as unknown as InvoiceRecord[];

  const statusFilter = filter.status && filter.status !== 'all' ? filter.status : '';
  const cropFilter = filter.crop ? filter.crop.trim().toLowerCase() : '';
  const searchFilter = filter.search ? filter.search.trim().toLowerCase() : '';
  const fromDate = filter.from ? filter.from.trim() : '';
  const toDate = filter.to ? filter.to.trim() : '';

  return rows.filter((inv) => {
    if (statusFilter && inv.settlement_status !== statusFilter) return false;
    if (cropFilter && !inv.crop_name.toLowerCase().includes(cropFilter)) return false;
    if (searchFilter) {
      const hay = `${inv.invoice_number} ${inv.crop_name} ${inv.farmer_name} ${inv.buyer_name} ${inv.receipt_code}`.toLowerCase();
      if (!hay.includes(searchFilter)) return false;
    }
    const issuedDay = inv.issued_at.slice(0, 10);
    if (fromDate && issuedDay < fromDate) return false;
    if (toDate && issuedDay > toDate) return false;
    return true;
  });
}

export function buildTransactionReport(
  userId: string,
  role: Role,
  fullName: string,
  filter: ReportFilter,
) {
  const invoices = queryScopedInvoices(userId, role, filter);

  let paidCount = 0;
  let pendingCount = 0;
  let advanceCount = 0;
  let refundedCount = 0;
  let grossTradeVolume = 0;
  let settledVolume = 0;
  let pendingBalance = 0;
  let advanceHeldVolume = 0;
  let estimatedMiddlemanSavings = 0;
  let totalQuantity = 0;

  const cropMap = new Map<
    string,
    { crop_name: string; invoice_count: number; total_quantity: number; unit: string; gross_value: number }
  >();

  for (const inv of invoices) {
    if (inv.settlement_status === 'paid_sandbox') {
      paidCount += 1;
      settledVolume += inv.subtotal;
    } else if (inv.settlement_status === 'pending') {
      pendingCount += 1;
      pendingBalance += inv.net_payable;
    } else if (inv.settlement_status === 'advance_paid') {
      advanceCount += 1;
      advanceHeldVolume += inv.advance_paid;
      pendingBalance += inv.net_payable;
    } else if (inv.settlement_status === 'refunded') {
      refundedCount += 1;
    }

    if (inv.settlement_status !== 'refunded') {
      grossTradeVolume += inv.subtotal;
      estimatedMiddlemanSavings += inv.middleman_savings;
      totalQuantity += inv.quantity;

      const cur = cropMap.get(inv.crop_name) || {
        crop_name: inv.crop_name,
        invoice_count: 0,
        total_quantity: 0,
        unit: inv.unit,
        gross_value: 0,
      };
      cur.invoice_count += 1;
      cur.total_quantity += inv.quantity;
      cur.gross_value += inv.subtotal;
      cropMap.set(inv.crop_name, cur);
    }
  }

  const cropBreakdown = Array.from(cropMap.values()).map((c) => ({
    ...c,
    avg_rate: c.total_quantity > 0 ? Math.round((c.gross_value / c.total_quantity) * 100) / 100 : 0,
  }));

  return {
    generatedAt: new Date().toISOString(),
    scopeLabel:
      role === 'admin' || role === 'trading_centre'
        ? `Platform Ledger (${fullName})`
        : `${fullName} (${role.replace('_', ' ')})`,
    summary: {
      totalInvoices: invoices.length,
      paidCount,
      pendingCount,
      advanceCount,
      refundedCount,
      grossTradeVolume,
      settledVolume,
      pendingBalance,
      advanceHeldVolume,
      estimatedMiddlemanSavings,
      farmerCommissionTotal: 0,
      totalQuantity,
    },
    cropBreakdown,
    invoices,
  };
}

export function renderTransactionReportCsv(invoices: InvoiceRecord[]): string {
  const headers = [
    'Invoice Number',
    'Issued Date',
    'Transaction ID',
    'Early Order ID',
    'Crop Name',
    'Category',
    'Grade',
    'HSN Code',
    'Farmer Name',
    'Farmer Location',
    'Buyer Name',
    'Buyer Location',
    'Quantity',
    'Unit',
    'Unit Price (INR)',
    'Subtotal (INR)',
    'Farmer Commission (INR)',
    'GST (0% Exempt Raw Produce)',
    'Advance Paid (INR)',
    'Net Balance Payable (INR)',
    'Farmer Net Payout (INR)',
    'Estimated Middleman Savings (INR)',
    'Settlement Status',
    'Receipt Code',
    'Verification Hash',
  ];

  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const inv of invoices) {
    lines.push(
      [
        inv.invoice_number,
        inv.issued_at,
        inv.transaction_id || '',
        inv.early_order_id || '',
        inv.crop_name,
        inv.category,
        inv.grade,
        inv.hsn_code,
        inv.farmer_name,
        inv.farmer_location,
        inv.buyer_name,
        inv.buyer_location,
        inv.quantity,
        inv.unit,
        inv.unit_price,
        inv.subtotal,
        inv.platform_fee,
        inv.tax_amount,
        inv.advance_paid,
        inv.net_payable,
        inv.farmer_net_payout,
        inv.middleman_savings,
        inv.settlement_status,
        inv.receipt_code,
        inv.verification_hash,
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  }
  return '\uFEFF' + lines.join('\r\n');
}

export function renderInvoiceHtml(inv: InvoiceRecord): string {
  const statusLabel =
    inv.settlement_status === 'paid_sandbox'
      ? 'Paid in Full (Sandbox Escrow)'
      : inv.settlement_status === 'advance_paid'
        ? '20% Advance Held (Early Order)'
        : inv.settlement_status === 'refunded'
          ? 'Refunded to Buyer Wallet'
          : 'Pending Sandbox Payment';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(inv.invoice_number)} — AgriConnect AI Direct Trade Invoice</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: Georgia, "Times New Roman", serif; background: #f3efe0; color: #1c2b1f; margin: 0; padding: 32px; }
    .sheet { max-width: 820px; margin: 0 auto; background: #fffef9; border: 1px solid #d9d0b4; border-radius: 16px; overflow: hidden; }
    .hdr { background: #14392a; color: #fffef9; padding: 28px 32px; display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; }
    .brand { font-size: 26px; font-weight: 700; margin: 0 0 4px; }
    .sub { font-size: 12px; color: #dce6d1; margin: 0; }
    .inv-id { text-align: right; font-family: monospace; font-size: 14px; color: #e8b24a; font-weight: 700; }
    .body { padding: 28px 32px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 24px; }
    .box { border: 1px solid #e3dac0; border-radius: 10px; padding: 14px 16px; background: #faf7ec; }
    .lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #667060; margin-bottom: 4px; }
    .val { font-size: 14px; font-weight: 700; }
    table { width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 13px; }
    th { text-align: left; padding: 10px 12px; background: #f3efe0; border-bottom: 2px solid #d9d0b4; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; }
    td { padding: 12px; border-bottom: 1px solid #ece5cf; }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
    .totals { max-width: 340px; margin-left: auto; font-size: 13px; }
    .totals div { display: flex; justify-content: space-between; padding: 6px 0; }
    .totals .grand { border-top: 2px solid #14392a; margin-top: 8px; padding-top: 10px; font-size: 16px; font-weight: 700; color: #16452d; }
    .foot { border-top: 1px solid #e3dac0; padding: 16px 32px; font-size: 11px; color: #667060; display: flex; justify-content: space-between; gap: 16px; }
    @media print { body { background: #fff; padding: 0; } .sheet { border: none; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="hdr">
      <div>
        <h1 class="brand">AgriConnect AI</h1>
        <p class="sub">Direct Farmer-to-Buyer Agricultural Trade Invoice · Simulated Sandbox Ledger</p>
      </div>
      <div class="inv-id">
        <div>${escapeHtml(inv.invoice_number)}</div>
        <div style="color:#dce6d1;font-size:11px;margin-top:4px;">Issued: ${escapeHtml(inv.issued_at)}</div>
      </div>
    </div>
    <div class="body">
      <div class="grid">
        <div class="box">
          <div class="lbl">Seller (Farmer · 0% Commission)</div>
          <div class="val">${escapeHtml(inv.farmer_name)}</div>
          <div style="font-size:12px;color:#667060;margin-top:3px;">${escapeHtml(inv.farmer_location)}</div>
        </div>
        <div class="box">
          <div class="lbl">Buyer / Trading Counterparty</div>
          <div class="val">${escapeHtml(inv.buyer_name)}</div>
          <div style="font-size:12px;color:#667060;margin-top:3px;">${escapeHtml(inv.buyer_location)}</div>
        </div>
      </div>
      <table>
        <thead>
          <tr>
            <th>Crop & Quality</th>
            <th>HSN Code</th>
            <th class="num">Qty</th>
            <th class="num">Agreed Rate</th>
            <th class="num">Amount (INR)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>${escapeHtml(inv.crop_name)}</strong><br><span style="color:#667060;font-size:11px;">${escapeHtml(inv.category)} · ${escapeHtml(inv.grade)}</span></td>
            <td style="font-family:monospace;">${escapeHtml(inv.hsn_code)}</td>
            <td class="num">${inv.quantity} ${escapeHtml(inv.unit)}</td>
            <td class="num">₹${inv.unit_price.toLocaleString('en-IN')}/${escapeHtml(inv.unit)}</td>
            <td class="num"><strong>₹${inv.subtotal.toLocaleString('en-IN')}</strong></td>
          </tr>
        </tbody>
      </table>
      <div class="totals">
        <div><span>Gross Crop Value</span><span>₹${inv.subtotal.toLocaleString('en-IN')}</span></div>
        <div><span>Farmer Platform Fee (0%)</span><span>₹${inv.platform_fee.toLocaleString('en-IN')}</span></div>
        <div><span>GST (0% Exempt Raw Farm Produce)</span><span>₹${inv.tax_amount.toLocaleString('en-IN')}</span></div>
        <div><span>Advance Already Paid</span><span>₹${inv.advance_paid.toLocaleString('en-IN')}</span></div>
        <div><span>Est. Middleman Commission Saved (8%)</span><span>₹${inv.middleman_savings.toLocaleString('en-IN')}</span></div>
        <div class="grand"><span>Balance Payable</span><span>₹${inv.net_payable.toLocaleString('en-IN')}</span></div>
      </div>
    </div>
    <div class="foot">
      <div>Status: <strong>${escapeHtml(statusLabel)}</strong> · Receipt: ${escapeHtml(inv.receipt_code)}</div>
      <div style="font-family:monospace;">Digest: ${escapeHtml(inv.verification_hash)}</div>
    </div>
  </div>
</body>
</html>`;
}

export function renderTransactionReportHtml(
  report: ReturnType<typeof buildTransactionReport>,
): string {
  const rowsHtml = report.invoices
    .map(
      (inv) => `<tr>
        <td style="font-family:monospace;">${escapeHtml(inv.invoice_number)}</td>
        <td>${escapeHtml(inv.issued_at.slice(0, 10))}</td>
        <td><strong>${escapeHtml(inv.crop_name)}</strong><br><span style="color:#667060;font-size:11px;">${escapeHtml(inv.farmer_name)} → ${escapeHtml(inv.buyer_name)}</span></td>
        <td class="num">${inv.quantity} ${escapeHtml(inv.unit)}</td>
        <td class="num">₹${inv.unit_price.toLocaleString('en-IN')}</td>
        <td class="num"><strong>₹${inv.subtotal.toLocaleString('en-IN')}</strong></td>
        <td>${escapeHtml(inv.settlement_status.replace('_', ' '))}</td>
      </tr>`,
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>AgriConnect AI — Transaction & Invoice Statement</title>
  <style>
    body { font-family: Georgia, "Times New Roman", serif; background: #fff; color: #1c2b1f; padding: 28px; }
    h1 { margin: 0 0 4px; color: #14392a; }
    .meta { color: #667060; font-size: 12px; margin-bottom: 20px; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
    .kpi { border: 1px solid #e3dac0; border-radius: 10px; padding: 12px; background: #faf7ec; }
    .kpi .k { font-size: 11px; color: #667060; text-transform: uppercase; }
    .kpi .v { font-size: 18px; font-weight: 700; margin-top: 4px; color: #14392a; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th { text-align: left; padding: 9px; background: #14392a; color: #fff; }
    td { padding: 9px; border-bottom: 1px solid #e3dac0; }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
  </style>
</head>
<body>
  <h1>AgriConnect AI — Direct Trade Financial Report</h1>
  <div class="meta">Scope: ${escapeHtml(report.scopeLabel)} · Generated: ${escapeHtml(report.generatedAt)}</div>
  <div class="kpis">
    <div class="kpi"><div class="k">Gross Trade Volume</div><div class="v">₹${report.summary.grossTradeVolume.toLocaleString('en-IN')}</div></div>
    <div class="kpi"><div class="k">Settled Volume</div><div class="v">₹${report.summary.settledVolume.toLocaleString('en-IN')}</div></div>
    <div class="kpi"><div class="k">Pending Balance</div><div class="v">₹${report.summary.pendingBalance.toLocaleString('en-IN')}</div></div>
    <div class="kpi"><div class="k">Middleman Savings (8%)</div><div class="v">₹${report.summary.estimatedMiddlemanSavings.toLocaleString('en-IN')}</div></div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Invoice #</th>
        <th>Date</th>
        <th>Crop & Parties</th>
        <th class="num">Qty</th>
        <th class="num">Rate</th>
        <th class="num">Value (INR)</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml || '<tr><td colspan="7">No matching invoices for selected filters.</td></tr>'}
    </tbody>
  </table>
</body>
</html>`;
}
