import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { apiClient } from '@/utils/apiclient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter
} from '@/components/ui/dialog';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { toast } from 'sonner';
import { 
  FileText, 
  Download, 
  Search, 
  Loader2,
  DollarSign,
  CreditCard,
  Building,
  Receipt
} from 'lucide-react';
import { getApiBaseUrl } from '@/utils/platform';

interface InvoiceItem {
  product: string;
  quantity: number;
  price: number;
  total: number;
}

interface Invoice {
  _id: string;
  invoiceId: string;
  orderId: string;
  isWholesale: boolean;
  generatedAt: string;
  customerDetails?: {
    fullName: string;
    phone: string;
    email: string;
  };
  companyDetails?: {
    companyName: string;
    gstNumber: string;
    contactPerson: string;
    phone: string;
    email: string;
  };
  items: InvoiceItem[];
  subtotal: number;
  gst: number;
  totalAmount: number;
  paymentStatus: 'pending' | 'paid' | 'partial' | 'unpaid';
  amountPaid: number;
  paymentMethod?: string;
  paymentDate?: string;
  gstDetails?: {
    cgst: number;
    sgst: number;
    igst: number;
    totalGST: number;
    gstRate: number;
  };
  remainingBalance: number;
}

const AccountantInvoices = () => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);

  // Fetch all invoices
  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ['accountant', 'invoices', statusFilter],
    queryFn: async () => {
      const params = statusFilter !== 'all' ? `?status=${statusFilter}` : '';
      const res = await apiClient.get(`/api/accountant/invoices${params}`);
      return res.data.data as Invoice[];
    }
  });

  // Record payment mutation
  const recordPaymentMutation = useMutation({
    mutationFn: async ({ invoiceId, amountPaid, paymentMethod, paymentDate }: {
      invoiceId: string;
      amountPaid: number;
      paymentMethod: string;
      paymentDate: string;
    }) => {
      const res = await apiClient.post(`/api/accountant/invoices/${invoiceId}/payment`, {
        amountPaid,
        paymentMethod,
        paymentDate
      });
      return res.data;
    },
    onSuccess: () => {
      toast.success('Payment recorded successfully!');
      queryClient.invalidateQueries({ queryKey: ['accountant', 'invoices'] });
      queryClient.invalidateQueries({ queryKey: ['accountant', 'statistics'] });
      setShowPaymentDialog(false);
      setSelectedInvoice(null);
      setPaymentAmount('');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to record payment');
    }
  });

  // Filter invoices by search
  const filteredInvoices = invoices.filter((invoice: Invoice) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      invoice.invoiceId.toLowerCase().includes(searchLower) ||
      invoice.companyDetails?.companyName?.toLowerCase().includes(searchLower) ||
      invoice.customerDetails?.fullName?.toLowerCase().includes(searchLower)
    );
  });

  // Get status badge color
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'paid':
        return <Badge className="bg-green-500">Paid</Badge>;
      case 'partial':
        return <Badge className="bg-yellow-500">Partial</Badge>;
      case 'unpaid':
        return <Badge className="bg-red-500">Unpaid</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const handleRecordPayment = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setPaymentAmount(invoice.remainingBalance.toString());
    setPaymentDate(new Date().toISOString().split('T')[0]);
    setShowPaymentDialog(true);
  };

  const confirmPayment = () => {
    if (selectedInvoice && paymentAmount) {
      const amount = parseFloat(paymentAmount);
      if (isNaN(amount) || amount <= 0) {
        toast.error('Please enter a valid amount');
        return;
      }
      if (amount > selectedInvoice.remainingBalance) {
        toast.error('Amount cannot exceed remaining balance');
        return;
      }

      recordPaymentMutation.mutate({
        invoiceId: selectedInvoice.invoiceId,
        amountPaid: amount,
        paymentMethod,
        paymentDate
      });
    }
  };

  const downloadInvoice = (invoiceId: string) => {
    const url = `${getApiBaseUrl()}/api/accountant/invoices/${invoiceId}/download`;
    window.open(url, '_blank');
  };

  // Calculate totals
  const totalAmount = invoices.reduce((sum: number, inv: Invoice) => sum + inv.totalAmount, 0);
  const totalPaid = invoices.reduce((sum: number, inv: Invoice) => sum + (inv.amountPaid || 0), 0);
  const totalPending = totalAmount - totalPaid;
  const paidCount = invoices.filter((inv: Invoice) => inv.paymentStatus === 'paid').length;
  const unpaidCount = invoices.filter((inv: Invoice) => inv.paymentStatus === 'unpaid' || inv.paymentStatus === 'partial').length;

  return (
    <DashboardLayout role="accountant">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Invoices</h1>
            <p className="text-muted-foreground">
              Manage invoices and track payments
            </p>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Invoices</CardTitle>
              <Receipt className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{invoices.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Amount</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">₹{totalAmount.toLocaleString()}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Collected</CardTitle>
              <CreditCard className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">₹{totalPaid.toLocaleString()}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending</CardTitle>
              <DollarSign className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">₹{totalPending.toLocaleString()}</div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search invoices..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border rounded px-3 py-2"
          >
            <option value="all">All Status</option>
            <option value="paid">Paid</option>
            <option value="partial">Partial</option>
            <option value="unpaid">Unpaid</option>
            <option value="pending">Pending</option>
          </select>
        </div>

        {/* Invoices Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              All Invoices
            </CardTitle>
            <CardDescription>
              {filteredInvoices.length} invoice(s) found
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : filteredInvoices.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Receipt className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No invoices found</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice ID</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>GST</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Paid</TableHead>
                    <TableHead>Balance</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredInvoices.map((invoice: Invoice) => (
                    <TableRow key={invoice._id}>
                      <TableCell className="font-mono text-sm">
                        {invoice.invoiceId.slice(-8)}
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">
                            {invoice.isWholesale 
                              ? invoice.companyDetails?.companyName 
                              : invoice.customerDetails?.fullName
                            }
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {invoice.isWholesale 
                              ? invoice.companyDetails?.gstNumber 
                              : invoice.customerDetails?.email
                            }
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={invoice.isWholesale ? 'default' : 'secondary'}>
                          {invoice.isWholesale ? 'Wholesale' : 'Retail'}
                        </Badge>
                      </TableCell>
                      <TableCell>₹{invoice.subtotal.toLocaleString()}</TableCell>
                      <TableCell>
                        {invoice.gst > 0 ? (
                          <span className="text-green-600">₹{invoice.gst.toLocaleString()}</span>
                        ) : (
                          <span className="text-muted-foreground">N/A</span>
                        )}
                      </TableCell>
                      <TableCell className="font-semibold">
                        ₹{invoice.totalAmount.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-green-600">
                        ₹{(invoice.amountPaid || 0).toLocaleString()}
                      </TableCell>
                      <TableCell className={invoice.remainingBalance > 0 ? 'text-yellow-600' : ''}>
                        ₹{invoice.remainingBalance.toLocaleString()}
                      </TableCell>
                      <TableCell>{getStatusBadge(invoice.paymentStatus)}</TableCell>
                      <TableCell>
                        {new Date(invoice.generatedAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => downloadInvoice(invoice.invoiceId)}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                          {invoice.remainingBalance > 0 && (
                            <Button 
                              size="sm"
                              onClick={() => handleRecordPayment(invoice)}
                            >
                              <DollarSign className="h-4 w-4 mr-1" />
                              Pay
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Payment Recording Dialog */}
        <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Record Payment</DialogTitle>
              <DialogDescription>
                Record payment for invoice {selectedInvoice?.invoiceId?.slice(-8)}
              </DialogDescription>
            </DialogHeader>
            
            {selectedInvoice && (
              <div className="space-y-4">
                {/* Invoice Summary */}
                <div className="p-4 bg-muted rounded-lg space-y-2">
                  <div className="flex justify-between">
                    <span>Total Amount</span>
                    <span className="font-semibold">₹{selectedInvoice.totalAmount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-green-600">
                    <span>Already Paid</span>
                    <span>₹{(selectedInvoice.amountPaid || 0).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-yellow-600 font-semibold">
                    <span>Balance Due</span>
                    <span>₹{selectedInvoice.remainingBalance.toLocaleString()}</span>
                  </div>
                </div>

                {/* Payment Form */}
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="amount">Payment Amount</Label>
                    <Input
                      id="amount"
                      type="number"
                      value={paymentAmount}
                      onChange={(e) => setPaymentAmount(e.target.value)}
                      placeholder="Enter amount"
                      max={selectedInvoice.remainingBalance}
                    />
                  </div>

                  <div>
                    <Label htmlFor="method">Payment Method</Label>
                    <select
                      id="method"
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-full border rounded px-3 py-2"
                    >
                      <option value="cash">Cash</option>
                      <option value="bank_transfer">Bank Transfer</option>
                      <option value="cheque">Cheque</option>
                      <option value="upi">UPI</option>
                      <option value="card">Card</option>
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="date">Payment Date</Label>
                    <Input
                      id="date"
                      type="date"
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowPaymentDialog(false)}>
                Cancel
              </Button>
              <Button 
                onClick={confirmPayment}
                disabled={recordPaymentMutation.isPending}
              >
                {recordPaymentMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Recording...
                  </>
                ) : (
                  <>
                    <DollarSign className="h-4 w-4 mr-2" />
                    Record Payment
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default AccountantInvoices;

