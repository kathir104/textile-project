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
  DialogTrigger,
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
  Calculator,
  Package
} from 'lucide-react';
import { getApiBaseUrl } from '@/utils/platform';

interface OrderItem {
  product: string;
  productType: string;
  quantity: number;
  price: number;
  customization?: {
    material?: string;
    color?: string;
    pattern?: string;
    notes?: string;
  };
  total: number;
}

interface Order {
  _id: string;
  orderId: string;
  isWholesale: boolean;
  createdAt: string;
  totalAmount: number;
  items: OrderItem[];
  customerDetails?: {
    fullName: string;
    phone: string;
    email: string;
    address: string;
    city: string;
  };
  companyDetails?: {
    companyName: string;
    gstNumber: string;
    companyAddress: string;
    contactPerson: string;
    phone: string;
    email: string;
  };
  user?: {
    firstName: string;
    lastName: string;
    email: string;
  };
}

const AccountantOrders = () => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showInvoiceDialog, setShowInvoiceDialog] = useState(false);

  // Fetch pending invoice orders
  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['accountant', 'pendingOrders'],
    queryFn: async () => {
      const res = await apiClient.get('/api/accountant/orders/pending-invoice');
      return res.data.data as Order[];
    }
  });

  // Generate invoice mutation
  const generateInvoiceMutation = useMutation({
    mutationFn: async (orderId: string) => {
      const res = await apiClient.post('/api/accountant/generate-invoice', { orderId });
      return res.data;
    },
    onSuccess: (data) => {
      toast.success('Invoice generated successfully!');
      queryClient.invalidateQueries({ queryKey: ['accountant', 'pendingOrders'] });
      queryClient.invalidateQueries({ queryKey: ['accountant', 'invoices'] });
      
      // Download the PDF if available
      if (data.data?.invoiceId) {
        const pdfUrl = `${getApiBaseUrl()}/api/accountant/invoices/${data.data.invoiceId}/download`;
        window.open(pdfUrl, '_blank');
      }
      
      setShowInvoiceDialog(false);
      setSelectedOrder(null);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to generate invoice');
    }
  });

  // Filter orders by search
  const filteredOrders = orders.filter((order: Order) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      order.orderId.toLowerCase().includes(searchLower) ||
      order.customerDetails?.fullName?.toLowerCase().includes(searchLower) ||
      order.companyDetails?.companyName?.toLowerCase().includes(searchLower) ||
      order.user?.firstName?.toLowerCase().includes(searchLower) ||
      order.user?.lastName?.toLowerCase().includes(searchLower)
    );
  });

  // Calculate GST (18% for wholesale)
  const calculateGST = (amount: number, isWholesale: boolean) => {
    if (!isWholesale) return 0;
    return Math.round(amount * 0.18 * 100) / 100;
  };

  const handleGenerateInvoice = (order: Order) => {
    setSelectedOrder(order);
    setShowInvoiceDialog(true);
  };

  const confirmGenerateInvoice = () => {
    if (selectedOrder) {
      generateInvoiceMutation.mutate(selectedOrder._id);
    }
  };

  return (
    <DashboardLayout role="accountant">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Orders for Invoicing</h1>
            <p className="text-muted-foreground">
              Manager-approved orders ready to generate invoices
            </p>
          </div>
        </div>

        {/* Search */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search orders..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        {/* Orders Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Pending Orders
            </CardTitle>
            <CardDescription>
              {filteredOrders.length} order(s) ready for invoice generation
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No orders pending invoice</p>
                <p className="text-sm">Orders approved by managers will appear here</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order ID</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Items</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>GST (18%)</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredOrders.map((order: Order) => {
                    const gst = calculateGST(order.totalAmount, order.isWholesale);
                    const total = order.totalAmount + gst;
                    
                    return (
                      <TableRow key={order._id}>
                        <TableCell className="font-mono text-sm">
                          {order.orderId.slice(-8)}
                        </TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">
                              {order.isWholesale 
                                ? order.companyDetails?.companyName 
                                : order.customerDetails?.fullName || `${order.user?.firstName} ${order.user?.lastName}`
                              }
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {order.isWholesale 
                                ? order.companyDetails?.gstNumber 
                                : order.user?.email
                              }
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={order.isWholesale ? 'default' : 'secondary'}>
                            {order.isWholesale ? 'Wholesale' : 'Retail'}
                          </Badge>
                        </TableCell>
                        <TableCell>{order.items.length}</TableCell>
                        <TableCell>₹{order.totalAmount.toLocaleString()}</TableCell>
                        <TableCell>
                          {order.isWholesale ? (
                            <span className="text-green-600">₹{gst.toLocaleString()}</span>
                          ) : (
                            <span className="text-muted-foreground">N/A</span>
                          )}
                        </TableCell>
                        <TableCell className="font-semibold">
                          ₹{total.toLocaleString()}
                        </TableCell>
                        <TableCell>
                          {new Date(order.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <Button 
                            size="sm" 
                            onClick={() => handleGenerateInvoice(order)}
                          >
                            <FileText className="h-4 w-4 mr-1" />
                            Generate Invoice
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Invoice Generation Dialog */}
        <Dialog open={showInvoiceDialog} onOpenChange={setShowInvoiceDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Generate Invoice</DialogTitle>
              <DialogDescription>
                Review invoice details before generating
              </DialogDescription>
            </DialogHeader>
            
            {selectedOrder && (
              <div className="space-y-4">
                {/* Customer/Company Details */}
                <div className="p-4 bg-muted rounded-lg">
                  <h4 className="font-semibold mb-2">
                    {selectedOrder.isWholesale 
                      ? selectedOrder.companyDetails?.companyName 
                      : selectedOrder.customerDetails?.fullName || `${selectedOrder.user?.firstName} ${selectedOrder.user?.lastName}`
                    }
                  </h4>
                  {selectedOrder.isWholesale ? (
                    <div className="text-sm text-muted-foreground space-y-1">
                      <p>GST: {selectedOrder.companyDetails?.gstNumber}</p>
                      <p>Contact: {selectedOrder.companyDetails?.contactPerson}</p>
                      <p>Phone: {selectedOrder.companyDetails?.phone}</p>
                    </div>
                  ) : (
                    <div className="text-sm text-muted-foreground space-y-1">
                      <p>Email: {selectedOrder.user?.email}</p>
                      <p>Phone: {selectedOrder.customerDetails?.phone}</p>
                    </div>
                  )}
                </div>

                {/* Items */}
                <div className="space-y-2">
                  <h4 className="font-semibold text-sm">Items</h4>
                  {selectedOrder.items.map((item, index) => (
                    <div key={index} className="flex justify-between text-sm">
                      <span>{item.product} x {item.quantity}</span>
                      <span>₹{item.total.toLocaleString()}</span>
                    </div>
                  ))}
                </div>

                {/* Totals */}
                <div className="border-t pt-4 space-y-2">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>₹{selectedOrder.totalAmount.toLocaleString()}</span>
                  </div>
                  {selectedOrder.isWholesale && (
                    <div className="flex justify-between text-green-600">
                      <span>GST (18%)</span>
                      <span>₹{calculateGST(selectedOrder.totalAmount, true).toLocaleString()}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-lg">
                    <span>Total</span>
                    <span>₹{(selectedOrder.totalAmount + calculateGST(selectedOrder.totalAmount, selectedOrder.isWholesale)).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowInvoiceDialog(false)}>
                Cancel
              </Button>
              <Button 
                onClick={confirmGenerateInvoice}
                disabled={generateInvoiceMutation.isPending}
              >
                {generateInvoiceMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Calculator className="h-4 w-4 mr-2" />
                    Generate Invoice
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

export default AccountantOrders;

