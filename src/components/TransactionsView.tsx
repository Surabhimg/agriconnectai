import React, { useCallback, useEffect, useState } from 'react';
import {
  Receipt,
  Wallet,
  CheckCircle2,
  X,
  Download,
  Printer,
  FileSpreadsheet,
  Search,
  Clock,
  ShieldCheck,
  RotateCcw,
  FileText,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type {
  InvoiceRow,
  PlatformUser,
  TransactionReportData,
  TransactionRow,
} from '../types/platform.ts';
import { apiDownloadFile, apiFetch } from '../lib/apiClient.ts';

interface TransactionsViewProps {
  user: PlatformUser;
  transactions: TransactionRow[];
  invoices: InvoiceRow[];
  onRefresh: () => void;
}

const STATUS_OPTIONS = [
  { key: 'all', label: 'All Records' },
  { key: 'paid_sandbox', label: 'Paid (Sandbox)' },
  { key: 'pending', label: 'Pending' },
  { key: 'advance_paid', label: 'Advance Held' },
  { key: 'refunded', label: 'Refunded' },
] as const;

function getStatusMeta(status: InvoiceRow['settlement_status']) {
  switch (status) {
    case 'paid_sandbox':
      return {
        label: 'Paid (Sandbox)',
        textClass: 'text-[#16452d] dark:text-[#6cc08a]',
        Icon: CheckCircle2,
      };
    case 'advance_paid':
      return {
        label: '20% Advance Held',
        textClass: 'text-[#9a6a0a] dark:text-[#e8b24a]',
        Icon: Clock,
      };
    case 'refunded':
      return {
        label: 'Refunded',
        textClass: 'text-[#b23a2b] dark:text-[#f28b7d]',
        Icon: RotateCcw,
      };
    default:
      return {
        label: 'Payment Pending',
        textClass: 'text-[#9a6a0a] dark:text-[#e8b24a]',
        Icon: Clock,
      };
  }
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  user,
  transactions,
  invoices,
  onRefresh,
}) => {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [report, setReport] = useState<TransactionReportData | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [downloadingFormat, setDownloadingFormat] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceRow | null>(null);

  const buildFilterQuery = useCallback(() => {
    const params = new URLSearchParams();
    if (statusFilter !== 'all') params.set('status', statusFilter);
    if (search.trim()) params.set('search', search.trim());
    if (fromDate) params.set('from', fromDate);
    if (toDate) params.set('to', toDate);
    return params;
  }, [statusFilter, search, fromDate, toDate]);

  const fetchReport = useCallback(async () => {
    setLoadingReport(true);
    try {
      const qs = buildFilterQuery().toString();
      const res = await apiFetch<{ report: TransactionReportData }>(
        `/api/reports/transactions${qs ? `?${qs}` : ''}`,
      );
      setReport(res.report);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to generate transaction report.');
    } finally {
      setLoadingReport(false);
    }
  }, [buildFilterQuery]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport, invoices.length, transactions.length]);

  const handlePayFromWallet = async (txId: string) => {
    setBusyId(txId);
    setError('');
    setFeedback('');
    try {
      const res = await apiFetch<{ receiptCode: string; invoice?: InvoiceRow }>('/api/wallet/pay', {
        method: 'POST',
        body: JSON.stringify({ transactionId: txId }),
      });
      setFeedback(
        `Payment settled via Sandbox Wallet. Receipt ${res.receiptCode}${
          res.invoice ? ` · Invoice ${res.invoice.invoice_number} updated` : ''
        }.`,
      );
      onRefresh();
      await fetchReport();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to settle payment.');
    } finally {
      setBusyId(null);
    }
  };

  const handleGenerateMissingInvoice = async (txId: string) => {
    setBusyId(txId);
    setError('');
    try {
      const res = await apiFetch<{ invoice: InvoiceRow }>(`/api/invoices/generate/${txId}`, {
        method: 'POST',
      });
      setFeedback(`Generated invoice ${res.invoice.invoice_number}.`);
      onRefresh();
      await fetchReport();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to generate invoice.');
    } finally {
      setBusyId(null);
    }
  };

  const handleExportReport = async (format: 'csv' | 'html') => {
    setDownloadingFormat(format);
    setError('');
    try {
      const params = buildFilterQuery();
      params.set('format', format);
      const dateTag = new Date().toISOString().slice(0, 10);
      await apiDownloadFile(
        `/api/reports/transactions?${params.toString()}`,
        format === 'csv'
          ? `agriconnect-transactions-${dateTag}.csv`
          : `agriconnect-statement-${dateTag}.html`,
      );
      setFeedback(
        format === 'csv'
          ? 'Exported automated CSV transaction report.'
          : 'Downloaded printable HTML financial statement.',
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Report export failed.');
    } finally {
      setDownloadingFormat(null);
    }
  };

  const handleDownloadSingleInvoice = async (inv: InvoiceRow) => {
    setDownloadingFormat(inv.id);
    setError('');
    try {
      await apiDownloadFile(
        `/api/invoices/${inv.id}/html?download=1`,
        `${inv.invoice_number}.html`,
      );
      setFeedback(`Downloaded invoice ${inv.invoice_number}.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to download invoice.');
    } finally {
      setDownloadingFormat(null);
    }
  };

  const displayedInvoices = report?.invoices ?? invoices;
  const summary = report?.summary;
  const uninvoicedTx = transactions.filter(
    (tx) => !invoices.some((inv) => inv.transaction_id === tx.id),
  );

  return (
    <div className="space-y-6">
      {/* Page Header & Automated Export Toolbar */}
      <div className={`${selectedInvoice ? 'no-print' : ''} space-y-6`}>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              Automated Invoices & Transaction Reports
            </h1>
            <p className="text-sm text-[#667060] dark:text-[#a8b5a0] mt-1">
              Every accepted bid, early order confirmation, and sandbox escrow payment automatically issues a verifiable direct-trade invoice and report entry.
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={downloadingFormat === 'csv'}
              onClick={() => handleExportReport('csv')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#16452d] text-[#fffef9] hover:bg-[#1f5c3d] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>{downloadingFormat === 'csv' ? 'Exporting...' : 'Download CSV Report'}</span>
            </button>

            <button
              type="button"
              disabled={downloadingFormat === 'html'}
              onClick={() => handleExportReport('html')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] hover:border-[#2e8b57] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>{downloadingFormat === 'html' ? 'Preparing...' : 'Download Statement'}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] hover:border-[#d99a1e] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="w-4 h-4" />
              <span>Print Report</span>
            </button>
          </div>
        </div>

        {feedback && (
          <div className="no-print rounded-xl bg-[#e8f5ec] dark:bg-[#14392a]/60 border border-[#2e8b57]/30 px-4 py-3 text-sm text-[#16452d] dark:text-[#6cc08a] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}
        {error && (
          <div className="no-print rounded-xl bg-[#b23a2b]/10 border border-[#b23a2b]/30 px-4 py-3 text-sm text-[#b23a2b] dark:text-[#f28b7d]">
            {error}
          </div>
        )}

        {/* Automated Financial KPI Strip */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-5">
            <div className="text-xs text-[#667060] dark:text-[#a8b5a0]">Gross Trade Volume</div>
            <div className="font-display text-2xl font-bold tabular-nums mt-1 text-[#16452d] dark:text-[#6cc08a]">
              ₹{(summary?.grossTradeVolume ?? 0).toLocaleString('en-IN')}
            </div>
            <div className="text-xs text-[#667060] dark:text-[#a8b5a0] mt-1 tabular-nums">
              {summary?.totalInvoices ?? invoices.length} invoices · {(summary?.totalQuantity ?? 0).toLocaleString('en-IN')} units
            </div>
          </div>

          <div className="rounded-xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-5">
            <div className="text-xs text-[#667060] dark:text-[#a8b5a0]">Settled (Sandbox Escrow)</div>
            <div className="font-display text-2xl font-bold tabular-nums mt-1">
              ₹{(summary?.settledVolume ?? 0).toLocaleString('en-IN')}
            </div>
            <div className="text-xs text-[#667060] dark:text-[#a8b5a0] mt-1 tabular-nums">
              {summary?.paidCount ?? 0} paid in full · 0% GST raw produce
            </div>
          </div>

          <div className="rounded-xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-5">
            <div className="text-xs text-[#667060] dark:text-[#a8b5a0]">Pending Balance</div>
            <div className="font-display text-2xl font-bold tabular-nums mt-1 text-[#9a6a0a] dark:text-[#e8b24a]">
              ₹{(summary?.pendingBalance ?? 0).toLocaleString('en-IN')}
            </div>
            <div className="text-xs text-[#667060] dark:text-[#a8b5a0] mt-1 tabular-nums">
              {summary?.pendingCount ?? 0} awaiting payment · {summary?.advanceCount ?? 0} early orders
            </div>
          </div>

          <div className="rounded-xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-5">
            <div className="text-xs text-[#667060] dark:text-[#a8b5a0]">Est. Middleman Savings</div>
            <div className="font-display text-2xl font-bold tabular-nums mt-1 text-[#16452d] dark:text-[#6cc08a]">
              ₹{(summary?.estimatedMiddlemanSavings ?? 0).toLocaleString('en-IN')}
            </div>
            <div className="text-xs text-[#667060] dark:text-[#a8b5a0] mt-1">
              0% farmer platform fee · 8% APMC saved
            </div>
          </div>
        </section>

        {/* Report Filters & Crop Breakdown */}
        <section className="no-print grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-5 rounded-xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Report Filters</h2>
              {(statusFilter !== 'all' || search || fromDate || toDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('all');
                    setSearch('');
                    setFromDate('');
                    setToDate('');
                  }}
                  className="text-xs font-semibold text-[#16452d] dark:text-[#6cc08a] hover:underline"
                >
                  Reset
                </button>
              )}
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#667060] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search invoice #, crop, farmer, or buyer..."
                className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-[#f3efe0]/60 dark:bg-[#0f1710] border border-[#e3dac0] dark:border-[#2b3a2c] text-xs focus:outline-none focus:border-[#2e8b57]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#667060] dark:text-[#a8b5a0] mb-1">
                  From Date
                </label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#f3efe0]/60 dark:bg-[#0f1710] border border-[#e3dac0] dark:border-[#2b3a2c] text-xs tabular-nums focus:outline-none focus:border-[#2e8b57]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#667060] dark:text-[#a8b5a0] mb-1">
                  To Date
                </label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#f3efe0]/60 dark:bg-[#0f1710] border border-[#e3dac0] dark:border-[#2b3a2c] text-xs tabular-nums focus:outline-none focus:border-[#2e8b57]"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setStatusFilter(opt.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === opt.key
                      ? 'bg-[#16452d] text-[#fffef9]'
                      : 'bg-[#f3efe0]/80 dark:bg-[#111b13] text-[#667060] dark:text-[#a8b5a0] hover:text-[#1c2b1f] dark:hover:text-[#efe9d6]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 rounded-xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="font-display text-lg font-bold">Revenue by Crop</h2>
                <p className="text-xs text-[#667060] dark:text-[#a8b5a0]">
                  Aggregated direct-trade value across matching invoices
                </p>
              </div>
              {report && (
                <span className="text-xs text-[#667060] dark:text-[#a8b5a0] tabular-nums">
                  {report.cropBreakdown.length} crop lines
                </span>
              )}
            </div>

            {report && report.cropBreakdown.length > 0 ? (
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={report.cropBreakdown}
                    margin={{ top: 6, right: 12, left: 0, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e3dac0" opacity={0.5} />
                    <XAxis dataKey="crop_name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip
                      formatter={(val) => [`₹${Number(val ?? 0).toLocaleString('en-IN')}`, 'Gross Value']}
                    />
                    <Bar dataKey="gross_value" fill="#2e8b57" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-44 flex items-center justify-center text-xs text-[#667060] dark:text-[#a8b5a0]">
                {loadingReport
                  ? 'Computing report metrics...'
                  : 'No active crop revenue matches the selected filters.'}
              </div>
            )}
          </div>
        </section>

        {/* Ledger Table of Auto-Generated Invoices */}
        <section className="print-sheet rounded-xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#e3dac0] dark:border-[#2b3a2c] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold">Generated Direct-Trade Invoices</h2>
              <p className="text-xs text-[#667060] dark:text-[#a8b5a0]">
                Scope: {report?.scopeLabel || user.fullName} · Sorted newest first
              </p>
            </div>
            <div className="text-xs text-[#667060] dark:text-[#a8b5a0] tabular-nums">
              Showing {displayedInvoices.length} {displayedInvoices.length === 1 ? 'invoice' : 'invoices'}
            </div>
          </div>

          {displayedInvoices.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <FileText className="w-8 h-8 mx-auto text-[#667060]" />
              <div className="font-display text-lg font-bold">No invoices match your filters</div>
              <p className="text-xs text-[#667060] dark:text-[#a8b5a0] max-w-md mx-auto">
                Accept a buyer bid on a crop listing or confirm a perishable early order to automatically issue an invoice and update your financial report.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#e3dac0] dark:border-[#2b3a2c] bg-[#f3efe0]/60 dark:bg-[#111b13] text-[#667060] dark:text-[#a8b5a0]">
                    <th className="py-3 px-4 font-semibold">Invoice #</th>
                    <th className="py-3 px-4 font-semibold">Crop & Parties</th>
                    <th className="py-3 px-4 font-semibold text-right">Qty & Rate</th>
                    <th className="py-3 px-4 font-semibold text-right">Gross Value</th>
                    <th className="py-3 px-4 font-semibold">Settlement</th>
                    <th className="py-3 px-4 font-semibold text-right no-print">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e3dac0]/70 dark:divide-[#2b3a2c]/70">
                  {displayedInvoices.map((inv) => {
                    const statusMeta = getStatusMeta(inv.settlement_status);
                    const StatusIcon = statusMeta.Icon;
                    const canPay =
                      Boolean(inv.transaction_id) &&
                      inv.buyer_id === user.id &&
                      inv.settlement_status === 'pending';

                    return (
                      <tr
                        key={inv.id}
                        className="hover:bg-[#f3efe0]/35 dark:hover:bg-[#14392a]/20 transition-colors"
                      >
                        <td className="py-3.5 px-4 align-top">
                          <div className="font-mono font-semibold text-[#16452d] dark:text-[#6cc08a]">
                            {inv.invoice_number}
                          </div>
                          <div className="text-[11px] text-[#667060] dark:text-[#a8b5a0] tabular-nums mt-0.5">
                            {inv.issued_at.slice(0, 10)} · HSN {inv.hsn_code}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 align-top">
                          <div className="font-semibold text-sm text-[#1c2b1f] dark:text-[#efe9d6]">
                            {inv.crop_name}
                          </div>
                          <div className="text-[11px] text-[#667060] dark:text-[#a8b5a0] mt-0.5">
                            {inv.farmer_name} → {inv.buyer_name}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 align-top text-right tabular-nums whitespace-nowrap">
                          <div className="font-semibold">
                            {inv.quantity.toLocaleString('en-IN')} {inv.unit}
                          </div>
                          <div className="text-[11px] text-[#667060] dark:text-[#a8b5a0]">
                            @ ₹{inv.unit_price}/{inv.unit}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 align-top text-right tabular-nums whitespace-nowrap">
                          <div className="font-bold text-sm">
                            ₹{inv.subtotal.toLocaleString('en-IN')}
                          </div>
                          {inv.advance_paid > 0 && (
                            <div className="text-[11px] text-[#667060] dark:text-[#a8b5a0]">
                              Adv ₹{inv.advance_paid.toLocaleString('en-IN')}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 align-top">
                          <div className={`inline-flex items-center gap-1.5 font-semibold ${statusMeta.textClass}`}>
                            <StatusIcon className="w-3.5 h-3.5 shrink-0" />
                            <span>{statusMeta.label}</span>
                          </div>
                          <div className="text-[11px] font-mono text-[#667060] dark:text-[#a8b5a0] mt-0.5">
                            {inv.receipt_code || inv.verification_hash}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 align-top text-right no-print">
                          <div className="inline-flex items-center justify-end gap-2">
                            {canPay && inv.transaction_id && (
                              <button
                                type="button"
                                disabled={busyId === inv.transaction_id}
                                onClick={() => handlePayFromWallet(inv.transaction_id!)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#16452d] text-[#fffef9] hover:bg-[#1f5c3d] font-semibold whitespace-nowrap shrink-0 disabled:opacity-50"
                              >
                                <Wallet className="w-3.5 h-3.5" />
                                <span>{busyId === inv.transaction_id ? 'Paying...' : 'Pay'}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setSelectedInvoice(inv)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#e3dac0] dark:border-[#2b3a2c] hover:border-[#2e8b57] font-semibold whitespace-nowrap shrink-0"
                            >
                              <Receipt className="w-3.5 h-3.5" />
                              <span>View Invoice</span>
                            </button>
                            <button
                              type="button"
                              disabled={downloadingFormat === inv.id}
                              onClick={() => handleDownloadSingleInvoice(inv)}
                              aria-label={`Download ${inv.invoice_number}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#e3dac0] dark:border-[#2b3a2c] hover:border-[#d99a1e] font-semibold whitespace-nowrap shrink-0 disabled:opacity-50"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>HTML</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Fallback notice if any legacy transaction ever lacks an invoice */}
        {uninvoicedTx.length > 0 && (
          <div className="no-print rounded-xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span>
              {uninvoicedTx.length} legacy transaction(s) pending invoice generation.
            </span>
            <button
              type="button"
              onClick={() => handleGenerateMissingInvoice(uninvoicedTx[0].id)}
              className="px-3.5 py-2 rounded-lg bg-[#16452d] text-[#fffef9] font-semibold"
            >
              Generate Invoice Now
            </button>
          </div>
        )}
      </div>

      {/* Printable Direct-Trade Invoice Document Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="print-sheet w-full max-w-2xl rounded-2xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] overflow-hidden shadow-2xl text-xs">
            {/* Invoice Top Header */}
            <div className="bg-[#14392a] text-[#fffef9] px-6 py-5 flex items-start justify-between gap-4">
              <div>
                <div className="font-display text-xl font-bold">
                  AgriConnect AI · Direct Trade Invoice
                </div>
                <div className="text-[#dce6d1] mt-1">
                  Simulated Sandbox Settlement Ledger · {selectedInvoice.issued_at}
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="text-right font-mono">
                  <div className="text-sm font-bold text-[#e8b24a]">
                    {selectedInvoice.invoice_number}
                  </div>
                  <div className="text-[11px] text-[#dce6d1] mt-0.5">
                    {selectedInvoice.receipt_code}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedInvoice(null)}
                  className="no-print p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white"
                  aria-label="Close invoice preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-5">
              {/* Seller & Buyer Parties */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-[#e3dac0] dark:border-[#2b3a2c]">
                <div>
                  <div className="text-[11px] text-[#667060] dark:text-[#a8b5a0]">
                    Seller (Farmer · 0% Commission)
                  </div>
                  <div className="font-display text-base font-bold mt-0.5">
                    {selectedInvoice.farmer_name}
                  </div>
                  <div className="text-[#667060] dark:text-[#a8b5a0] mt-0.5">
                    {selectedInvoice.farmer_location}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#667060] dark:text-[#a8b5a0]">
                    Buyer / Counterparty
                  </div>
                  <div className="font-display text-base font-bold mt-0.5">
                    {selectedInvoice.buyer_name}
                  </div>
                  <div className="text-[#667060] dark:text-[#a8b5a0] mt-0.5">
                    {selectedInvoice.buyer_location}
                  </div>
                </div>
              </div>

              {/* Line Item Table */}
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b border-[#e3dac0] dark:border-[#2b3a2c] text-[#667060] dark:text-[#a8b5a0]">
                    <th className="py-2 text-left font-semibold">Crop & Grade</th>
                    <th className="py-2 text-left font-semibold">HSN</th>
                    <th className="py-2 text-right font-semibold">Qty</th>
                    <th className="py-2 text-right font-semibold">Unit Rate</th>
                    <th className="py-2 text-right font-semibold">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-[#e3dac0]/70 dark:border-[#2b3a2c]/70">
                    <td className="py-3">
                      <div className="font-semibold text-sm">{selectedInvoice.crop_name}</div>
                      <div className="text-[11px] text-[#667060] dark:text-[#a8b5a0]">
                        {selectedInvoice.category} · {selectedInvoice.grade}
                      </div>
                    </td>
                    <td className="py-3 font-mono">{selectedInvoice.hsn_code}</td>
                    <td className="py-3 text-right tabular-nums">
                      {selectedInvoice.quantity.toLocaleString('en-IN')} {selectedInvoice.unit}
                    </td>
                    <td className="py-3 text-right tabular-nums">
                      ₹{selectedInvoice.unit_price}/{selectedInvoice.unit}
                    </td>
                    <td className="py-3 text-right font-bold tabular-nums">
                      ₹{selectedInvoice.subtotal.toLocaleString('en-IN')}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Tax, Commission & Settlement Breakdown */}
              <div className="sm:max-w-xs sm:ml-auto space-y-2 tabular-nums">
                <div className="flex justify-between">
                  <span className="text-[#667060] dark:text-[#a8b5a0]">Gross Crop Value</span>
                  <span>₹{selectedInvoice.subtotal.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#667060] dark:text-[#a8b5a0]">
                    Farmer Platform Fee (0%)
                  </span>
                  <span>₹{selectedInvoice.platform_fee.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#667060] dark:text-[#a8b5a0]">
                    GST (0% Exempt Raw Farm Produce)
                  </span>
                  <span>₹{selectedInvoice.tax_amount.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#667060] dark:text-[#a8b5a0]">Advance Held / Paid</span>
                  <span>₹{selectedInvoice.advance_paid.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-[#16452d] dark:text-[#6cc08a]">
                  <span>Est. Intermediary Savings (8%)</span>
                  <span className="font-semibold">
                    ₹{selectedInvoice.middleman_savings.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#e3dac0] dark:border-[#2b3a2c] text-sm font-bold">
                  <span>Balance Payable</span>
                  <span className="text-[#16452d] dark:text-[#6cc08a]">
                    ₹{selectedInvoice.net_payable.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {/* Verification Digest & Print / Download Controls */}
              <div className="pt-4 border-t border-[#e3dac0] dark:border-[#2b3a2c] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-[11px] text-[#667060] dark:text-[#a8b5a0] font-mono">
                  <ShieldCheck className="w-4 h-4 text-[#2e8b57] shrink-0" />
                  <span>Digest: {selectedInvoice.verification_hash}</span>
                </div>

                <div className="no-print flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadSingleInvoice(selectedInvoice)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#e3dac0] dark:border-[#2b3a2c] hover:border-[#2e8b57] font-semibold"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download HTML</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#16452d] text-[#fffef9] hover:bg-[#1f5c3d] font-semibold"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print / Save PDF</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
