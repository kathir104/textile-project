import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { apiClient, handleApiError } from '@/utils/apiclient';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { ShoppingCart, Eye, Search, Package, Building2, Check, X, FileText } from 'lucide-react';

// Order statuses for wholesale
const ORDER_STATUSES = [
  { value: 'pending', label: 'Pending Approval', color: 'bg-yellow-500' },
  { value: 'approved', label: 'Approved', color: 'bg-blue-500' },
  { value: 'processing', label: 'Processing', color: 'bg-purple-500' },
  { value: 'shipped', label: 'Shipped', color: 'bg-orange-500' },
  { value: 'delivered', label: 'Delivered', color: 'bg-green-500' },
  { value: 'cancelled', label: 'Cancelled', color: 'bg-red-500' },
];

const fetchOrders = async () => {
  const res = await apiClient.get('/api/orders');
  return res.data.data;
};

const fetchCompanies = async () => {
  const res = await apiClient.get('/api/companies?status=pending');
  return res.data.data;
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'pending': return 'bg-yellow-500';
    case 'approved': return 'bg-blue-500';
    case 'processing': return 'bg-purple-500';
    case 'shipped': return 'bg-orange-500';
    case 'delivered': return 'bg-green-500';
    case 'cancelled': return 'bg-red-500';
    default: return 'bg-gray-500';
  }
};

const getStatusLabel = (status: string) => {
  return ORDER_STATUSES.find((s) => s.value === status)?.label || status;
};

const ManagerOrders = () => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [selectedCompany, setSelectedCompany] = useState<any>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  // Fetch wholesale orders
  const { data: orders = [], isLoading, error: errorOrders } = useQuery({
    queryKey: ['mgrOrders'],
    queryFn: fetchOrders,
    retry: 1,
    staleTime: 30000,
  });

  // Fetch pending companies
  const { data: companies = [], error: errorCompanies } = useQuery({
    queryKey: ['pendingCompanies'],
    queryFn: fetchCompanies,
    retry: 1,
    staleTime: 30000,
  });

  // Update order status mutation
  const updateOrderMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiClient.put(`/api/orders/${id}/status`, { status }),
    onSuccess: (data, variables) => {
      toast.success(`Order ${variables.status === 'approved' ? 'approved' : variables.status === 'cancelled' ? 'rejected' : 'updated'}`);
      queryClient.invalidateQueries({ queryKey: ['mgrOrders'] });
      setSelectedOrder(null);
      
      // If approved, notify accountant
      if (variables.status === 'approved') {
        toast.info('Order sent to accountant for invoicing');
      }
    },
    onError: (err: any) => toast.error(handleApiError(err)),
  });

  // Update company status mutation
  const updateCompanyMutation = useMutation({
    mutationFn: ({ id, status, reason }: { id: string; status: string; reason?: string }) =>
      apiClient.put(`/api/companies/${id}/status`, { status, rejectionReason: reason }),
    onSuccess: (data, variables) => {
      toast.success(`Company ${variables.status === 'approved' ? 'verified' : 'rejected'}`);
      queryClient.invalidateQueries({ queryKey: ['pendingCompanies'] });
      setSelectedCompany(null);
      setRejectionReason('');
    },
    onError: (err: any) => toast.error(handleApiError(err)),
  });

  const handleOrderStatusChange = (orderId: string, newStatus: string) => {
    updateOrderMutation.mutate({ id: orderId, status: newStatus });
  };

  const handleCompanyStatusChange = (companyId: string, status: string) => {
    if (status === 'rejected' && !rejectionReason.trim()) {
      toast.error('Please provide a reason for rejection');
      return;
    }
    updateCompanyMutation.mutate({ id: companyId, status, reason: rejectionReason });
  };

  // Filter wholesale orders
  const wholesaleOrders = orders.filter((order: any) => order.isWholesale);
  
  const filteredOrders = wholesaleOrders.filter((order: any) => {
    const search = searchTerm.toLowerCase();
    return (
      order._id?.toLowerCase().includes(search) ||
      order.companyDetails?.companyName?.toLowerCase().includes(search) ||
      order.status?.toLowerCase().includes(search)
    );
  });

  // Calculate stats
  const stats = {
    total: wholesaleOrders.length,
    pending: wholesaleOrders.filter((o: any) => o.status === 'pending').length,
    approved: wholesaleOrders.filter((o: any) => o.status === 'approved').length,
    processing: wholesaleOrders.filter((o: any) => o.status === 'processing').length,
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <DashboardLayout role="manager">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Wholesale Orders</h1>
            <p className="text-muted-foreground">
              Manage wholesale orders and company verifications
            </p>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-4">
              <div className="text-center">
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-sm text-muted-foreground">Total Orders</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-yellow-500">
            <CardContent className="pt-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-yellow-600">{stats.pending}</p>
                <p className="text-sm text-muted-foreground">Pending Approval</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-blue-500">
            <CardContent className="pt-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-blue-600">{stats.approved}</p>
                <p className="text-sm text-muted-foreground">Approved</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-purple-500">
            <CardContent className="pt-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-purple-600">{stats.processing}</p>
                <p className="text-sm text-muted-foreground">Processing</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs for Orders and Company Verifications */}
        <Tabs defaultValue="orders" className="space-y-4">
          <TabsList>
            <TabsTrigger value="orders" className="flex items-center gap-2">
              <ShoppingCart className="h-4 w-4" />
              Wholesale Orders ({wholesaleOrders.length})
            </TabsTrigger>
            <TabsTrigger value="companies" className="flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              Company Verifications ({companies.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="orders" className="space-y-4">
            {/* Search */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by order ID, company name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            {/* Orders Table */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShoppingCart className="h-5 w-5" />
                  Wholesale Orders ({filteredOrders.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <p className="text-center py-8">Loading orders...</p>
                ) : filteredOrders.length === 0 ? (
                  <p className="text-center py-8 text-muted-foreground">
                    No wholesale orders found.
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Order ID</TableHead>
                        <TableHead>Company</TableHead>
                        <TableHead>Items</TableHead>
                        <TableHead>Total</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredOrders.map((order: any) => (
                        <TableRow key={order._id}>
                          <TableCell className="font-medium">
                            {order._id?.substring(0, 8)}...
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium">{order.companyDetails?.companyName || 'N/A'}</p>
                              <p className="text-xs text-muted-foreground">GST: {order.companyDetails?.gstNumber || 'N/A'}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {order.items?.length || 0} items
                            </Badge>
                          </TableCell>
                          <TableCell className="font-medium">
                            ₹{order.totalAmount?.toLocaleString() || 0}
                          </TableCell>
                          <TableCell>
                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium text-white ${getStatusColor(order.status)}`}>
                              {getStatusLabel(order.status)}
                            </span>
                          </TableCell>
                          <TableCell>{formatDate(order.createdAt)}</TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setSelectedOrder(order)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="companies" className="space-y-4">
            {/* Company Verifications */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5" />
                  Pending Company Verifications ({companies.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {companies.length === 0 ? (
                  <p className="text-center py-8 text-muted-foreground">
                    No pending company verifications.
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Company</TableHead>
                        <TableHead>GST Number</TableHead>
                        <TableHead>Contact Person</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {companies.map((company: any) => (
                        <TableRow key={company._id}>
                          <TableCell className="font-medium">
                            {company.companyName}
                          </TableCell>
                          <TableCell>{company.gstNumber}</TableCell>
                          <TableCell>
                            <div>
                              <p>{company.contactPerson}</p>
                              <p className="text-xs text-muted-foreground">{company.phone}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{company.status}</Badge>
                          </TableCell>
                          <TableCell>{formatDate(company.createdAt)}</TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setSelectedCompany(company)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Order Details Dialog */}
        <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Order Details</DialogTitle>
              <DialogDescription>
                Order ID: {selectedOrder?._id}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              {/* Company Info */}
              <div className="p-4 bg-muted rounded-lg">
                <h4 className="font-semibold flex items-center gap-2">
                  <Building2 className="h-4 w-4" />
                  Company Information
                </h4>
                <div className="grid grid-cols-2 gap-2 mt-2 text-sm">
                  <div>
                    <Label className="text-muted-foreground">Company Name</Label>
                    <p>{selectedOrder?.companyDetails?.companyName || 'N/A'}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">GST Number</Label>
                    <p>{selectedOrder?.companyDetails?.gstNumber || 'N/A'}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Contact Person</Label>
                    <p>{selectedOrder?.companyDetails?.contactPerson || 'N/A'}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Phone</Label>
                    <p>{selectedOrder?.companyDetails?.phone || 'N/A'}</p>
                  </div>
                </div>
              </div>

              {/* Order Items */}
              <div>
                <Label className="text-muted-foreground">Items</Label>
                <div className="mt-2 space-y-2">
                  {selectedOrder?.items?.map((item: any, index: number) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <Package className="h-4 w-4" />
                        <div>
                          <p className="font-medium">Product</p>
                          <p className="text-xs text-muted-foreground">
                            Qty: {item.quantity} × ₹{item.price}
                            {item.customization?.material && ` | Material: ${item.customization.material}`}
                            {item.customization?.color && ` | Color: ${item.customization.color}`}
                          </p>
                        </div>
                      </div>
                      <span className="font-semibold">₹{(item.price * item.quantity).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Total */}
              <div className="flex justify-between items-center p-4 bg-primary/5 rounded-lg">
                <span className="font-semibold">Total Amount</span>
                <span className="text-2xl font-bold">₹{selectedOrder?.totalAmount?.toLocaleString()}</span>
              </div>

              {/* Customer Details */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Billing Address</Label>
                  <p className="text-sm">
                    {selectedOrder?.companyDetails?.companyAddress || selectedOrder?.customerDetails?.address || 'N/A'}
                    <br />
                    {selectedOrder?.customerDetails?.city} - {selectedOrder?.customerDetails?.pincode}
                  </p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Email</Label>
                  <p className="text-sm">{selectedOrder?.companyDetails?.email || selectedOrder?.customerDetails?.email || 'N/A'}</p>
                </div>
              </div>

              {/* Actions for Pending Orders */}
              {selectedOrder?.status === 'pending' && (
                <div className="flex gap-4 pt-4 border-t">
                  <Button
                    variant="destructive"
                    className="flex-1"
                    onClick={() => handleOrderStatusChange(selectedOrder._id, 'cancelled')}
                  >
                    <X className="h-4 w-4 mr-2" />
                    Reject Order
                  </Button>
                  <Button
                    className="flex-1"
                    onClick={() => handleOrderStatusChange(selectedOrder._id, 'approved')}
                  >
                    <Check className="h-4 w-4 mr-2" />
                    Approve & Send to Accountant
                  </Button>
                </div>
              )}

              {/* Update Status for Approved Orders */}
              {selectedOrder?.status === 'approved' && (
                <div className="pt-4 border-t">
                  <Label className="text-muted-foreground">Update Status</Label>
                  <Select
                    value={selectedOrder?.status}
                    onValueChange={(value) => handleOrderStatusChange(selectedOrder._id, value)}
                  >
                    <SelectTrigger className="mt-2">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ORDER_STATUSES.map((status) => (
                        <SelectItem key={status.value} value={status.value}>
                          {status.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>

        {/* Company Verification Dialog */}
        <Dialog open={!!selectedCompany} onOpenChange={() => { setSelectedCompany(null); setRejectionReason(''); }}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Company Verification</DialogTitle>
              <DialogDescription>
                Review company documents and verify
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              {/* Company Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Company Name</Label>
                  <p className="font-medium">{selectedCompany?.companyName}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">GST Number</Label>
                  <p className="font-medium">{selectedCompany?.gstNumber}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Contact Person</Label>
                  <p>{selectedCompany?.contactPerson}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Phone</Label>
                  <p>{selectedCompany?.phone}</p>
                </div>
                <div className="col-span-2">
                  <Label className="text-muted-foreground">Company Address</Label>
                  <p>{selectedCompany?.companyAddress || 'Not provided'}</p>
                </div>
              </div>

              {/* Documents */}
              <div>
                <Label className="text-muted-foreground">Uploaded Documents</Label>
                <div className="mt-2 space-y-2">
                  {selectedCompany?.documents?.businessRegistration && (
                    <a
                      href={selectedCompany.documents.businessRegistration}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 p-3 border rounded-lg hover:bg-muted"
                    >
                      <FileText className="h-4 w-4" />
                      <span>Business Registration Document</span>
                    </a>
                  )}
                  {selectedCompany?.documents?.gstCertificate && (
                    <a
                      href={selectedCompany.documents.gstCertificate}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 p-3 border rounded-lg hover:bg-muted"
                    >
                      <FileText className="h-4 w-4" />
                      <span>GST Certificate</span>
                    </a>
                  )}
                  {!selectedCompany?.documents?.businessRegistration && !selectedCompany?.documents?.gstCertificate && (
                    <p className="text-muted-foreground">No documents uploaded</p>
                  )}
                </div>
              </div>

              {/* Rejection Reason */}
              <div>
                <Label className="text-muted-foreground">Rejection Reason (if rejecting)</Label>
                <Textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Enter reason for rejection..."
                  className="mt-2"
                />
              </div>

              {/* Actions */}
              <div className="flex gap-4 pt-4">
                <Button
                  variant="destructive"
                  className="flex-1"
                  onClick={() => handleCompanyStatusChange(selectedCompany._id, 'rejected')}
                >
                  <X className="h-4 w-4 mr-2" />
                  Reject
                </Button>
                <Button
                  className="flex-1"
                  onClick={() => handleCompanyStatusChange(selectedCompany._id, 'approved')}
                >
                  <Check className="h-4 w-4 mr-2" />
                  Approve Company
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default ManagerOrders;

