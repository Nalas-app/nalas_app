import api from "./axios";

export interface Quotation {
    id: string;
    order_id: string;
    quotation_number: string;
    ingredient_cost: string | number;
    labor_cost: string | number;
    overhead_cost: string | number;
    tax_amount: string | number;
    grand_total: string | number;
    is_accepted: boolean;
    valid_until: string;
    pdf_url?: string;
    created_at: string;
}

export interface Invoice {
    id: string;
    order_id: string;
    invoice_number: string;
    invoice_date?: string;
    total_amount: string | number;
    paid_amount: string | number;
    pending_amount: string | number;
    status: 'pending' | 'partial' | 'paid' | 'overdue' | 'cancelled';
    payment_status?: string;
    due_date: string;
    customer_id?: string | null;
    customer_name?: string | null;
    customer_email?: string | null;
    customer_phone?: string | null;
    event_type?: string | null;
    event_date?: string | null;
    guest_count?: number | null;
    ebill_url?: string;
    pdf_url?: string;
    created_at: string;
}

export interface EBillBusiness {
    business_name?: string;
    gstin?: string;
    upi_id?: string;
    upi_payee_name?: string;
    address?: string;
    phone?: string;
    email?: string;
}

export interface EBillCustomer {
    id?: string;
    full_name?: string;
    email?: string | null;
    phone?: string | null;
    address?: string | null;
}

export interface EBillEvent {
    order_id?: string;
    event_type?: string;
    event_date?: string;
    event_time?: string;
    guest_count?: number;
    venue_address?: string;
    order_status?: string;
}

export interface EBillItem {
    id?: string;
    menu_item_id?: string;
    name: string;
    category_name?: string | null;
    base_unit?: string;
    quantity: number;
    unit_price: number;
    total_price: number;
}

export interface EBillTaxSummary {
    gst_applied: boolean;
    gst_percentage: number;
    cgst_percentage: number;
    cgst_amount: number;
    sgst_percentage: number;
    sgst_amount: number;
    total_tax_amount: number;
}

export interface EBillPayment {
    id: string;
    amount: number;
    method?: string;
    payment_method?: string;
    transaction_id?: string | null;
    date?: string;
    payment_date?: string;
}

export interface EBillBreakdown {
    ingredient_cost?: number;
    labour_cost?: number;
    lpg_cost?: number;
    transport_cost?: number;
    leaf_cost?: number;
    disposables_cost?: number;
    raw_subtotal?: number;
    overhead_cost?: number;
    profit_amount?: number;
    selling_price?: number;
    discount?: number;
    gst_applied?: boolean;
    gst_percentage?: number;
    tax_amount?: number;
}

export interface EBillData {
    id: string;
    order_id: string;
    invoice_number: string;
    quotation_number?: string | null;
    invoice_date: string;
    due_date: string;
    total_amount: number;
    paid_amount: number;
    pending_amount: number;
    payment_status: 'pending' | 'partial' | 'paid' | 'overdue' | 'cancelled' | string;
    ebill_url?: string;
    pdf_url?: string;
    business?: EBillBusiness;
    customer?: EBillCustomer | null;
    event?: EBillEvent | null;
    items: EBillItem[];
    breakdown?: EBillBreakdown | null;
    tax_summary?: EBillTaxSummary | null;
    payments: EBillPayment[];
    upi_id?: string | null;
    qr_data_url?: string | null;
    created_at?: string;
}

export interface Payment {
    id: string;
    invoice_id: string;
    amount: string | number;
    payment_method: string;
    payment_date: string;
    reference_number: string;
    notes: string;
}

export const getInvoices = async (page = 1, limit = 50, filters?: any): Promise<Invoice[]> => {
    const queryParams = new URLSearchParams({ page: page.toString(), limit: limit.toString() });
    if (filters?.status) queryParams.append('status', filters.status);
    if (filters?.order_id) queryParams.append('order_id', filters.order_id);
    if (filters?.from_date) queryParams.append('from_date', filters.from_date);
    if (filters?.to_date) queryParams.append('to_date', filters.to_date);
    
    const response = await api.get(`/billing/invoices?${queryParams.toString()}`);
    
    return response.data.data.map((inv: any) => {
        const computedDueDate = inv.invoice_date 
            ? new Date(new Date(inv.invoice_date).getTime() + 15 * 24 * 60 * 60 * 1000).toISOString()
            : new Date().toISOString();
        const total = Number(inv.total_amount ?? 0);
        const paid = Number(inv.paid_amount ?? 0);
            
        return {
            ...inv,
            status: inv.payment_status || inv.status || 'pending',
            created_at: inv.created_at || inv.invoice_date,
            due_date: inv.due_date || computedDueDate,
            pending_amount: inv.pending_amount ?? Math.max(0, total - paid)
        };
    });
};

export const getInvoiceById = async (invoiceId: string): Promise<EBillData> => {
    const response = await api.get(`/billing/invoices/${invoiceId}`);
    return response.data.data;
};

export const getInvoiceByOrderId = async (orderId: string): Promise<EBillData> => {
    const response = await api.get(`/billing/invoices/order/${orderId}`);
    return response.data.data;
};

export const downloadInvoicePDF = async (invoiceId: string, invoiceNumber?: string): Promise<void> => {
    const response = await api.get(`/billing/invoices/${invoiceId}/pdf?download=true`, {
        responseType: 'blob'
    });
    const blob = new Blob([response.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = invoiceNumber ? `EBILL-${invoiceNumber}.pdf` : `EBILL-${invoiceId}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
};

export const openInvoiceEBillHTML = async (invoiceId: string): Promise<void> => {
    const response = await api.get(`/billing/invoices/${invoiceId}/ebill?format=html`, {
        responseType: 'text'
    });
    const blob = new Blob([response.data], { type: 'text/html;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener,noreferrer');
    setTimeout(() => window.URL.revokeObjectURL(url), 60000);
};

export const getQuotations = async (orderId?: string): Promise<Quotation[]> => {
    const queryParams = orderId ? `?order_id=${orderId}` : '';
    const response = await api.get(`/billing/quotations${queryParams}`);
    return response.data.data;
};

export const getQuotationById = async (quotationId: string): Promise<any> => {
    const response = await api.get(`/billing/quotations/${quotationId}`);
    return response.data.data;
};

export const createQuotation = async (orderId: string, applyGst: boolean = false): Promise<any> => {
    const payload = {
        order_id: orderId,
        apply_gst: applyGst
    };
    const response = await api.post('/billing/quotations', payload);
    return response.data.data;
};

export const recordPayment = async (invoiceId: string, amount: number, paymentMethod: string, referenceNumber?: string, notes?: string, paymentType?: string): Promise<Payment> => {
    const payload: any = {
        invoice_id: invoiceId,
        amount,
        payment_method: paymentMethod,
        transaction_id: referenceNumber,
        notes
    };
    if (paymentType) {
        payload.payment_type = paymentType;
    }
    const response = await api.post(`/billing/payments`, payload);
    return response.data.data;
};

export const getPaymentsForInvoice = async (invoiceId: string): Promise<Payment[]> => {
    const response = await api.get(`/billing/invoices/${invoiceId}/payments`);
    return response.data.data;
};

export const getInvoiceQR = async (invoiceId: string): Promise<{ qr_data_url: string }> => {
    const response = await api.get(`/billing/invoices/${invoiceId}/qr`);
    return response.data.data;
};

export const getBlankQR = async (): Promise<{ qr_data_url: string }> => {
    const response = await api.get(`/billing/qr/blank`);
    return response.data.data;
};
