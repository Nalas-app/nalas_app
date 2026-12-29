"use client";

import { useEffect, useState, useMemo } from "react";
import { 
    getInvoices, 
    getInvoiceById,
    downloadInvoicePDF,
    openInvoiceEBillHTML,
    recordPayment,
    getInvoiceQR,
    Invoice,
    EBillData
} from "@/services/billing.service";
import { getErrorMessage } from "@/utils/errorHandler";
import Link from "next/link";

function formatMoney(value: number | string | undefined | null) {
    const n = Number(value ?? 0);
    if (!Number.isFinite(n)) return "₹0.00";
    return `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDate(value?: string | null) {
    if (!value) return "-";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export default function BillingManagementPage() {
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [downloadingId, setDownloadingId] = useState<string | null>(null);
    const [openingHtmlId, setOpeningHtmlId] = useState<string | null>(null);

    // E-Bill Viewer Modal State
    const [isEBillModalOpen, setIsEBillModalOpen] = useState(false);
    const [selectedEBill, setSelectedEBill] = useState<EBillData | null>(null);
    const [isLoadingEBill, setIsLoadingEBill] = useState(false);
    
    // Payment Modal State
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
    const [paymentAmount, setPaymentAmount] = useState<number>(0);
    const [paymentMethod, setPaymentMethod] = useState("bank_transfer");
    const [paymentType, setPaymentType] = useState("partial");
    const [transactionId, setTransactionId] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
    const [isFetchingQr, setIsFetchingQr] = useState(false);

    const fetchInvoices = async (status?: string) => {
        setIsLoading(true);
        setError("");
        try {
            const filters = status ? { status } : undefined;
            const fetched = await getInvoices(1, 100, filters);
            setInvoices(fetched || []);
        } catch (err: any) {
            console.error("Failed to load invoices:", err);
            setError(getErrorMessage(err, "Failed to fetch invoices from the server."));
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchInvoices(statusFilter || undefined);
    }, [statusFilter]);

    const filteredInvoices = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return invoices;
        return invoices.filter((inv) => {
            return (
                inv.invoice_number?.toLowerCase().includes(q) ||
                inv.customer_name?.toLowerCase().includes(q) ||
                inv.customer_phone?.toLowerCase().includes(q) ||
                inv.event_type?.toLowerCase().includes(q) ||
                inv.order_id?.toLowerCase().includes(q)
            );
        });
    }, [invoices, searchQuery]);

    const summaryStats = useMemo(() => {
        return invoices.reduce(
            (acc, inv) => {
                acc.totalBilled += Number(inv.total_amount ?? 0);
                acc.totalCollected += Number(inv.paid_amount ?? 0);
                acc.totalPending += Number(inv.pending_amount ?? 0);
                return acc;
            },
            { totalBilled: 0, totalCollected: 0, totalPending: 0 }
        );
    }, [invoices]);

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
            case 'partial': return 'bg-blue-100 text-blue-800 border-blue-200';
            case 'paid': return 'bg-green-100 text-green-800 border-green-200';
            case 'overdue': return 'bg-red-100 text-red-800 border-red-200';
            case 'cancelled': return 'bg-gray-100 text-gray-800 border-gray-200';
            default: return 'bg-gray-100 text-gray-800 border-gray-200';
        }
    };

    const openEBillModal = async (invoice: Invoice) => {
        setIsEBillModalOpen(true);
        setIsLoadingEBill(true);
        setSelectedEBill(null);
        try {
            const fullBill = await getInvoiceById(invoice.id);
            setSelectedEBill(fullBill);
        } catch (err) {
            console.error("Failed to fetch E-Bill:", err);
            setError(getErrorMessage(err, "Failed to load E-Bill details."));
            setIsEBillModalOpen(false);
        } finally {
            setIsLoadingEBill(false);
        }
    };

    const closeEBillModal = () => {
        setIsEBillModalOpen(false);
        setSelectedEBill(null);
    };

    const handleDownloadPDF = async (invoiceId: string, invoiceNumber?: string) => {
        setDownloadingId(invoiceId);
        try {
            await downloadInvoicePDF(invoiceId, invoiceNumber);
        } catch (err) {
            console.error("Failed to download PDF:", err);
            setError(getErrorMessage(err, "Failed to download E-Bill PDF."));
        } finally {
            setDownloadingId(null);
        }
    };

    const handleOpenHTML = async (invoiceId: string) => {
        setOpeningHtmlId(invoiceId);
        try {
            await openInvoiceEBillHTML(invoiceId);
        } catch (err) {
            console.error("Failed to open HTML E-Bill:", err);
            setError(getErrorMessage(err, "Failed to open printable E-Bill."));
        } finally {
            setOpeningHtmlId(null);
        }
    };

    const openPaymentModal = (invoice: Invoice) => {
        setSelectedInvoice(invoice);
        setPaymentAmount(Number(invoice.pending_amount));
        setPaymentMethod("bank_transfer");
        setPaymentType("partial");
        setTransactionId("");
        setIsPaymentModalOpen(true);
        setQrDataUrl(null);
        
        if (Number(invoice.pending_amount) > 0) {
            setIsFetchingQr(true);
            getInvoiceQR(invoice.id)
                .then(res => {
                    if (res && res.qr_data_url) setQrDataUrl(res.qr_data_url);
                })
                .catch(err => console.warn("Failed to fetch QR code", err))
                .finally(() => setIsFetchingQr(false));
        }
    };

    const closePaymentModal = () => {
        setIsPaymentModalOpen(false);
        setSelectedInvoice(null);
        setQrDataUrl(null);
    };

    const handleRecordPayment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedInvoice) return;
        
        setIsSubmitting(true);
        try {
            await recordPayment(
                selectedInvoice.id, 
                paymentAmount, 
                paymentMethod, 
                transactionId || "", 
                "", 
                paymentType
            );
            await fetchInvoices(statusFilter || undefined);
            closePaymentModal();
        } catch (err: any) {
            console.error(err);
            alert(err.response?.data?.message || "Failed to record payment.");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isLoading && invoices.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-64 space-y-4">
                <div className="w-12 h-12 border-4 border-gray-200 border-t-[#689F38] rounded-full animate-spin"></div>
                <p className="text-gray-500 animate-pulse font-medium">Loading Financial Ledger...</p>
            </div>
        );
    }

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-extrabold text-gray-900">Billing &amp; E-Invoices</h1>
                    <p className="text-gray-500 text-sm mt-1">View completed order E-Bills, download Tax Invoice PDFs, and track payments.</p>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wider text-gray-400">Total Billed</p>
                    <p className="text-2xl font-black text-gray-900 mt-1 truncate">{formatMoney(summaryStats.totalBilled)}</p>
                </div>
                <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wider text-green-600">Collected</p>
                    <p className="text-2xl font-black text-green-700 mt-1 truncate">{formatMoney(summaryStats.totalCollected)}</p>
                </div>
                <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wider text-red-500">Pending Balance</p>
                    <p className="text-2xl font-black text-red-600 mt-1 truncate">{formatMoney(summaryStats.totalPending)}</p>
                </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                <div className="relative flex-1 max-w-md">
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search invoice #, customer, event..."
                        className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#689F38]/50 focus:border-[#689F38] outline-none text-gray-900 bg-white"
                    />
                    <svg className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" />
                    </svg>
                </div>
                <div className="flex flex-wrap gap-2">
                    {[
                        { label: "All", value: "" },
                        { label: "Pending", value: "pending" },
                        { label: "Partial", value: "partial" },
                        { label: "Paid", value: "paid" },
                        { label: "Overdue", value: "overdue" },
                    ].map((tab) => (
                        <button
                            key={tab.value}
                            onClick={() => setStatusFilter(tab.value)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                                statusFilter === tab.value
                                    ? "bg-[#689F38] text-white border-[#689F38] shadow-sm"
                                    : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {error && (
                <div className="bg-red-50 text-red-600 p-4 rounded-lg font-medium border border-red-100 flex items-center justify-between">
                    <span>{error}</span>
                    <button onClick={() => setError("")} className="text-red-400 hover:text-red-600 text-sm font-bold">Dismiss</button>
                </div>
            )}

            {/* Invoices Table */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    {filteredInvoices.length === 0 ? (
                        <div className="p-16 text-center">
                            <h3 className="text-lg font-medium text-gray-900">No invoices found</h3>
                            <p className="text-gray-500 mt-1">Confirm an order to automatically generate an invoice and E-Bill.</p>
                        </div>
                    ) : (
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Invoice</th>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Customer &amp; Event</th>
                                    <th className="px-6 py-3 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">Due Date</th>
                                    <th className="px-6 py-3 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">Financials</th>
                                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-100">
                                {filteredInvoices.map((inv) => (
                                    <tr key={inv.id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="text-sm font-extrabold text-gray-900 uppercase">#{inv.invoice_number}</div>
                                            <div className="text-xs text-gray-400 mt-0.5">{formatDate(inv.invoice_date || inv.created_at)}</div>
                                            <div className="text-xs text-blue-600 font-bold mt-1">
                                                <Link href={`/dashboard/orders/${inv.order_id}`} className="hover:underline">
                                                    View Order
                                                </Link>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="text-sm font-bold text-gray-900">
                                                {inv.customer_name || "Catering Customer"}
                                            </div>
                                            {inv.customer_phone && (
                                                <div className="text-xs text-gray-500">{inv.customer_phone}</div>
                                            )}
                                            <div className="text-xs text-gray-600 mt-1">
                                                {[
                                                    inv.event_type || null,
                                                    inv.event_date ? formatDate(inv.event_date) : null,
                                                    inv.guest_count ? `${inv.guest_count} guests` : null
                                                ].filter(Boolean).join(" • ") || "-"}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-center whitespace-nowrap">
                                            <div className="text-sm font-bold text-gray-800">{formatDate(inv.due_date)}</div>
                                        </td>
                                        <td className="px-6 py-4 text-center whitespace-nowrap">
                                            <span className={`px-3 py-1 text-xs font-bold uppercase rounded-full border ${getStatusColor(inv.status)}`}>
                                                {inv.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right whitespace-nowrap">
                                            <div className="text-sm font-extrabold text-gray-900">{formatMoney(inv.total_amount)}</div>
                                            {Number(inv.pending_amount) > 0 ? (
                                                <div className="text-xs font-bold text-red-600 mt-1">Pending: {formatMoney(inv.pending_amount)}</div>
                                            ) : (
                                                <div className="text-xs font-bold text-green-600 mt-1">Fully Paid</div>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 text-right whitespace-nowrap">
                                            <div className="flex items-center justify-end gap-2">
                                                <button
                                                    onClick={() => openEBillModal(inv)}
                                                    className="px-3 py-1.5 text-xs font-bold rounded-lg bg-[#F1F8E9] text-[#1B5E20] border border-[#C5E1A5] hover:bg-[#DCEDC8] transition"
                                                >
                                                    View E-Bill
                                                </button>
                                                <button
                                                    onClick={() => handleDownloadPDF(inv.id, inv.invoice_number)}
                                                    disabled={downloadingId === inv.id}
                                                    className="px-3 py-1.5 text-xs font-bold rounded-lg bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 transition disabled:opacity-60"
                                                >
                                                    {downloadingId === inv.id ? "Downloading PDF..." : "Download PDF"}
                                                </button>
                                                {Number(inv.pending_amount) > 0 && inv.status !== 'cancelled' && (
                                                    <button
                                                        onClick={() => openPaymentModal(inv)}
                                                        className="px-3 py-1.5 text-xs font-bold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition shadow-sm"
                                                    >
                                                        Pay
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            {/* E-Bill Viewer Modal */}
            {isEBillModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-gray-900/50 backdrop-blur-sm" onClick={closeEBillModal}></div>
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] z-10 overflow-hidden flex flex-col">
                        {/* Modal Top Bar */}
                        <div className="px-6 py-4 bg-[#1B5E20] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                                <h2 className="text-lg font-extrabold tracking-tight">
                                    Tax Invoice / E-Bill {selectedEBill ? `#${selectedEBill.invoice_number}` : ""}
                                </h2>
                                {selectedEBill?.business?.business_name && (
                                    <p className="text-xs text-green-100 mt-0.5">
                                        {selectedEBill.business.business_name}
                                        {selectedEBill.business.gstin ? ` • GSTIN: ${selectedEBill.business.gstin}` : ""}
                                    </p>
                                )}
                            </div>
                            <div className="flex items-center gap-2">
                                {selectedEBill && (
                                    <>
                                        <button
                                            onClick={() => handleOpenHTML(selectedEBill.id)}
                                            disabled={openingHtmlId === selectedEBill.id}
                                            className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition"
                                        >
                                            {openingHtmlId === selectedEBill.id ? "Opening..." : "Print View"}
                                        </button>
                                        <button
                                            onClick={() => handleDownloadPDF(selectedEBill.id, selectedEBill.invoice_number)}
                                            disabled={downloadingId === selectedEBill.id}
                                            className="px-3 py-1.5 rounded-lg bg-white text-[#1B5E20] hover:bg-green-50 text-xs font-bold transition"
                                        >
                                            {downloadingId === selectedEBill.id ? "Downloading..." : "Download PDF"}
                                        </button>
                                    </>
                                )}
                                <button onClick={closeEBillModal} className="text-white/80 hover:text-white p-1">
                                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                        </div>

                        {/* Modal Body */}
                        <div className="overflow-y-auto p-6 space-y-6">
                            {isLoadingEBill || !selectedEBill ? (
                                <div className="py-16 flex flex-col items-center justify-center space-y-3">
                                    <div className="w-10 h-10 border-4 border-gray-200 border-t-[#1B5E20] rounded-full animate-spin"></div>
                                    <p className="text-sm text-gray-500 font-medium">Loading E-Bill...</p>
                                </div>
                            ) : (
                                <>
                                    {/* Business & Status Header */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-sm space-y-1">
                                            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Billed To (Customer)</p>
                                            <p className="font-extrabold text-gray-900 text-base">
                                                {selectedEBill.customer?.full_name || "Valued Catering Customer"}
                                            </p>
                                            {selectedEBill.customer?.phone && (
                                                <p className="text-gray-600">Phone: {selectedEBill.customer.phone}</p>
                                            )}
                                            {selectedEBill.customer?.email && (
                                                <p className="text-gray-600">Email: {selectedEBill.customer.email}</p>
                                            )}
                                            {(selectedEBill.event?.venue_address || selectedEBill.customer?.address) && (
                                                <p className="text-gray-600">
                                                    Venue: {selectedEBill.event?.venue_address || selectedEBill.customer?.address}
                                                </p>
                                            )}
                                        </div>

                                        <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-sm space-y-1">
                                            <div className="flex items-center justify-between">
                                                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Invoice &amp; Event</p>
                                                <span className={`px-2.5 py-0.5 text-[11px] font-bold uppercase rounded-full border ${getStatusColor(selectedEBill.payment_status)}`}>
                                                    {selectedEBill.payment_status}
                                                </span>
                                            </div>
                                            <p className="text-gray-700">Invoice Date: <strong className="text-gray-900">{formatDate(selectedEBill.invoice_date)}</strong></p>
                                            <p className="text-gray-700">Due Date: <strong className="text-gray-900">{formatDate(selectedEBill.due_date)}</strong></p>
                                            {selectedEBill.quotation_number && (
                                                <p className="text-gray-700">Quotation #: <strong className="text-gray-900">{selectedEBill.quotation_number}</strong></p>
                                            )}
                                            {selectedEBill.event && (
                                                <>
                                                    <p className="text-gray-700">
                                                        Event: <strong className="text-gray-900">{selectedEBill.event.event_type || "Catering"} ({selectedEBill.event.guest_count || "-"} Guests)</strong>
                                                    </p>
                                                    <p className="text-gray-700">
                                                        Event Date: <strong className="text-gray-900">{formatDate(selectedEBill.event.event_date)}{selectedEBill.event.event_time ? ` @ ${selectedEBill.event.event_time}` : ""}</strong>
                                                    </p>
                                                </>
                                            )}
                                        </div>
                                    </div>

                                    {/* Itemized Menu Table */}
                                    <div>
                                        <h3 className="text-xs font-bold uppercase tracking-wider text-[#1B5E20] mb-2">Itemized Catering Menu</h3>
                                        <div className="border border-gray-200 rounded-xl overflow-x-auto">
                                            <table className="min-w-full divide-y divide-gray-200 text-sm">
                                                <thead className="bg-[#F1F8E9]">
                                                    <tr>
                                                        <th className="px-4 py-2.5 text-left text-xs font-bold text-gray-600">#</th>
                                                        <th className="px-4 py-2.5 text-left text-xs font-bold text-gray-600">Dish / Item</th>
                                                        <th className="px-4 py-2.5 text-left text-xs font-bold text-gray-600">Unit</th>
                                                        <th className="px-4 py-2.5 text-right text-xs font-bold text-gray-600">Qty</th>
                                                        <th className="px-4 py-2.5 text-right text-xs font-bold text-gray-600">Rate</th>
                                                        <th className="px-4 py-2.5 text-right text-xs font-bold text-gray-600">Amount</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-gray-100 bg-white">
                                                    {selectedEBill.items && selectedEBill.items.length > 0 ? (
                                                        selectedEBill.items.map((item, idx) => (
                                                            <tr key={item.id || idx}>
                                                                <td className="px-4 py-2.5 text-gray-500">{idx + 1}</td>
                                                                <td className="px-4 py-2.5 font-bold text-gray-900">{item.name}</td>
                                                                <td className="px-4 py-2.5 text-gray-500">{item.base_unit || "portion"}</td>
                                                                <td className="px-4 py-2.5 text-right font-mono">{item.quantity}</td>
                                                                <td className="px-4 py-2.5 text-right font-mono">{formatMoney(item.unit_price)}</td>
                                                                <td className="px-4 py-2.5 text-right font-mono font-bold text-gray-900">{formatMoney(item.total_price)}</td>
                                                            </tr>
                                                        ))
                                                    ) : (
                                                        <tr>
                                                            <td colSpan={6} className="px-4 py-4 text-center text-gray-500">
                                                                Catering package items as per order
                                                            </td>
                                                        </tr>
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>

                                    {/* Bottom Grid: QR + Breakdown & Tax Summary */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                                        <div className="space-y-4">
                                            {selectedEBill.qr_data_url ? (
                                                <div className="border border-[#C5E1A5] bg-[#F9FBF7] rounded-xl p-4 inline-flex flex-col items-center">
                                                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#1B5E20] mb-2">
                                                        Scan to Pay Balance ({formatMoney(selectedEBill.pending_amount)})
                                                    </p>
                                                    <img
                                                        src={selectedEBill.qr_data_url}
                                                        alt="UPI QR Code"
                                                        className="w-36 h-36 object-contain bg-white p-1.5 rounded-lg border border-gray-200"
                                                    />
                                                    {selectedEBill.upi_id && (
                                                        <p className="text-xs text-gray-600 mt-2 font-medium">{selectedEBill.upi_id}</p>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="border border-gray-200 bg-gray-50 rounded-xl p-4 text-xs text-gray-600 space-y-1">
                                                    <p className="font-bold text-gray-800 uppercase tracking-wider">Payment Info</p>
                                                    {selectedEBill.upi_id && <p>UPI ID: <strong>{selectedEBill.upi_id}</strong></p>}
                                                    {selectedEBill.business?.phone && <p>Contact: {selectedEBill.business.phone}</p>}
                                                    {selectedEBill.business?.email && <p>Email: {selectedEBill.business.email}</p>}
                                                    {Number(selectedEBill.pending_amount) <= 0 && (
                                                        <p className="text-green-700 font-bold pt-1">This invoice is fully paid. Thank you!</p>
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        <div className="border border-gray-200 rounded-xl overflow-hidden text-sm">
                                            {selectedEBill.breakdown && (
                                                <div className="divide-y divide-gray-100">
                                                    <div className="flex justify-between px-4 py-2">
                                                        <span className="text-gray-600">Food / Ingredient Cost</span>
                                                        <span className="font-mono">{formatMoney(selectedEBill.breakdown.ingredient_cost)}</span>
                                                    </div>
                                                    <div className="flex justify-between px-4 py-2">
                                                        <span className="text-gray-600">Labour Charges</span>
                                                        <span className="font-mono">{formatMoney(selectedEBill.breakdown.labour_cost)}</span>
                                                    </div>
                                                    <div className="flex justify-between px-4 py-2">
                                                        <span className="text-gray-600">LPG &amp; Fuel</span>
                                                        <span className="font-mono">{formatMoney(selectedEBill.breakdown.lpg_cost)}</span>
                                                    </div>
                                                    <div className="flex justify-between px-4 py-2">
                                                        <span className="text-gray-600">Transport</span>
                                                        <span className="font-mono">{formatMoney(selectedEBill.breakdown.transport_cost)}</span>
                                                    </div>
                                                    <div className="flex justify-between px-4 py-2">
                                                        <span className="text-gray-600">Leaf &amp; Disposables</span>
                                                        <span className="font-mono">
                                                            {formatMoney(Number(selectedEBill.breakdown.leaf_cost ?? 0) + Number(selectedEBill.breakdown.disposables_cost ?? 0))}
                                                        </span>
                                                    </div>
                                                    <div className="flex justify-between px-4 py-2">
                                                        <span className="text-gray-600">Overheads</span>
                                                        <span className="font-mono">{formatMoney(selectedEBill.breakdown.overhead_cost)}</span>
                                                    </div>
                                                    {Number(selectedEBill.breakdown.discount ?? 0) > 0 && (
                                                        <div className="flex justify-between px-4 py-2 text-green-700">
                                                            <span>Discount</span>
                                                            <span className="font-mono">- {formatMoney(selectedEBill.breakdown.discount)}</span>
                                                        </div>
                                                    )}
                                                </div>
                                            )}

                                            {/* Tax Summary (CGST / SGST) */}
                                            <div className="divide-y divide-gray-100 border-t border-gray-200 bg-gray-50/70">
                                                {selectedEBill.tax_summary?.gst_applied && Number(selectedEBill.tax_summary.total_tax_amount) > 0 ? (
                                                    <>
                                                        <div className="flex justify-between px-4 py-2">
                                                            <span className="text-gray-700 font-medium">
                                                                CGST ({selectedEBill.tax_summary.cgst_percentage}%)
                                                            </span>
                                                            <span className="font-mono">{formatMoney(selectedEBill.tax_summary.cgst_amount)}</span>
                                                        </div>
                                                        <div className="flex justify-between px-4 py-2">
                                                            <span className="text-gray-700 font-medium">
                                                                SGST ({selectedEBill.tax_summary.sgst_percentage}%)
                                                            </span>
                                                            <span className="font-mono">{formatMoney(selectedEBill.tax_summary.sgst_amount)}</span>
                                                        </div>
                                                    </>
                                                ) : (
                                                    <div className="flex justify-between px-4 py-2">
                                                        <span className="text-gray-600">GST</span>
                                                        <span className="font-mono">{formatMoney(0)}</span>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="flex justify-between px-4 py-3 bg-[#1B5E20] text-white font-extrabold text-base">
                                                <span>GRAND TOTAL</span>
                                                <span className="font-mono">{formatMoney(selectedEBill.total_amount)}</span>
                                            </div>
                                            <div className="flex justify-between px-4 py-2 text-green-700 font-semibold border-t border-gray-200">
                                                <span>Amount Paid</span>
                                                <span className="font-mono">{formatMoney(selectedEBill.paid_amount)}</span>
                                            </div>
                                            <div className="flex justify-between px-4 py-2.5 text-red-700 font-bold border-t border-gray-100 bg-red-50/40">
                                                <span>Balance Due</span>
                                                <span className="font-mono">{formatMoney(selectedEBill.pending_amount)}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Payment History */}
                                    {selectedEBill.payments && selectedEBill.payments.length > 0 && (
                                        <div>
                                            <h3 className="text-xs font-bold uppercase tracking-wider text-[#1B5E20] mb-2">Payment History</h3>
                                            <div className="border border-gray-200 rounded-xl overflow-x-auto">
                                                <table className="min-w-full divide-y divide-gray-200 text-xs">
                                                    <thead className="bg-gray-50">
                                                        <tr>
                                                            <th className="px-4 py-2 text-left font-bold text-gray-600">Date</th>
                                                            <th className="px-4 py-2 text-left font-bold text-gray-600">Method</th>
                                                            <th className="px-4 py-2 text-left font-bold text-gray-600">Transaction / UTR</th>
                                                            <th className="px-4 py-2 text-right font-bold text-gray-600">Amount</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-gray-100">
                                                        {selectedEBill.payments.map((p) => (
                                                            <tr key={p.id}>
                                                                <td className="px-4 py-2 text-gray-700">{formatDate(p.date || p.payment_date)}</td>
                                                                <td className="px-4 py-2 font-bold uppercase text-gray-800">{p.method || p.payment_method || "-"}</td>
                                                                <td className="px-4 py-2 font-mono text-gray-600">{p.transaction_id || "-"}</td>
                                                                <td className="px-4 py-2 text-right font-mono font-bold text-gray-900">{formatMoney(p.amount)}</td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Payment Modal */}
            {isPaymentModalOpen && selectedInvoice && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm" onClick={closePaymentModal}></div>
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-md z-10 overflow-hidden flex flex-col">
                        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-blue-50/50">
                            <div>
                                <h2 className="text-xl font-extrabold text-blue-900">Record Payment</h2>
                                <p className="text-sm text-blue-700 font-medium">For Invoice #{selectedInvoice.invoice_number}</p>
                            </div>
                            <button onClick={closePaymentModal} className="text-gray-400 hover:text-gray-600">
                                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        <div className="p-6">
                            <form onSubmit={handleRecordPayment} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1">Amount to Pay (₹)</label>
                                    <input 
                                        type="number" 
                                        required min="1" step="0.01" max={Number(selectedInvoice.pending_amount)}
                                        value={paymentAmount || ''}
                                        onChange={e => setPaymentAmount(parseFloat(e.target.value))}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500/50 outline-none"
                                    />
                                    <p className="text-xs text-gray-500 mt-1">Max pending: ₹{Number(selectedInvoice.pending_amount)}</p>
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1">Payment Method</label>
                                    <select 
                                        value={paymentMethod}
                                        onChange={e => setPaymentMethod(e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500/50 outline-none"
                                    >
                                        <option value="cash">Cash</option>
                                        <option value="card">Credit/Debit Card</option>
                                        <option value="bank_transfer">Bank Transfer (UPI/NEFT)</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1">Payment Label</label>
                                    <select 
                                        value={paymentType}
                                        onChange={e => setPaymentType(e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500/50 outline-none"
                                    >
                                        <option value="advance">Advance</option>
                                        <option value="partial">Partial</option>
                                        <option value="full">Full</option>
                                        <option value="final">Final Settlement</option>
                                    </select>
                                </div>
                                
                                {paymentMethod === 'bank_transfer' && (
                                    <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 flex flex-col items-center">
                                        <p className="text-xs font-bold text-blue-900 mb-2 uppercase tracking-wider">Scan to Pay Exact Amount</p>
                                        {isFetchingQr ? (
                                            <div className="w-32 h-32 flex items-center justify-center bg-white rounded-lg shadow-sm border border-gray-200">
                                                <div className="w-6 h-6 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin"></div>
                                            </div>
                                        ) : qrDataUrl ? (
                                            <div className="bg-white p-2 rounded-lg shadow-sm border border-gray-200">
                                                <img src={qrDataUrl} alt="UPI QR Code" className="w-32 h-32 object-contain" />
                                            </div>
                                        ) : (
                                            <p className="text-xs text-gray-500">QR Code unavailable</p>
                                        )}
                                        <p className="text-[10px] text-blue-600 mt-2 font-medium">QR is pre-loaded with ₹{paymentAmount}</p>
                                    </div>
                                )}
                                
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1">Transaction ID (Optional)</label>
                                    <input 
                                        type="text" 
                                        value={transactionId}
                                        onChange={e => setTransactionId(e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500/50 outline-none"
                                        placeholder="E.g., UPI Ref, Bank UTR..."
                                    />
                                </div>
                                <div className="pt-4 flex justify-end gap-3">
                                    <button type="button" onClick={closePaymentModal} className="px-4 py-2 border border-gray-300 font-bold rounded-lg hover:bg-gray-50">Cancel</button>
                                    <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 shadow-md">
                                        {isSubmitting ? "Processing..." : "Confirm Payment"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
