import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { apiClient } from '@/utils/apiclient';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Package, Eye, Download, User, CreditCard, FileText } from 'lucide-react';
import { getApiBaseUrl } from '@/utils/platform';

const getStatusBadge = (status: string) => {
  const statusConfig: Record<string, { variant: 'default' | 'secondary' | 'destructive' | 'outline'; label: string }> = {
    pending: { variant: 'secondary', label: 'Pending' },
    approved: { variant: 'default', label: 'Manager Approved' },
    processing: { variant: 'default', label: 'Processing' },
    shipped: { variant: 'default', label: 'Shipped' },
    delivered: { variant: 'default', label: 'Delivered' },
    cancelled: { variant: 'destructive', label: 'Rejected' },
    invoice_generated: { variant: 'outline', label: 'Invoice Generated' },
    paid: { variant: 'default', label: 'Paid' },
    completed: { variant: 'default', label: 'Completed' },
  };

  const config = statusConfig[status] || { variant: 'secondary', label: status };
  return <Badge variant={config.variant as 'default' | 'secondary' | 'destructive' | 'outline'}>{config.label}</Badge>;
};

const UserOrders = () => {
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const { data: orders, isLoading } = useQuery({
    queryKey: ['orders'],
    queryFn: async () => {
      const res = await apiClient.get('/api/orders/user');
      return res.data.data || [];
    }
  });

  const orderList = Array.isArray(orders) ? orders : [];

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getCustomerName = (order: any) => {
    if (order.isWholesale && order.companyDetails) {
      return order.companyDetails.companyName || 'N/A';
    }
    return order.customerDetails?.fullName || 'N/A';
  };

  return (
    <DashboardLayout role="user">
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-foreground">My Orders</h2>
          <p className="text-muted-foreground">View and manage your orders</p>
        </div>

        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading orders...</p>
            </div>
          </div>
        )}

        {!isLoading && orderList.length === 0 && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Package className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Orders Yet</h3>
              <p className="text-muted-foreground text-center mb-4">
                You haven&apos;t placed any orders yet. Start shopping to see your orders here.
              </p>
              <Button asChild>
                <a href="/products">Browse Products</a>
              </Button>
            </CardContent>
          </Card>
        )}

        {!isLoading && orderList.length > 0 && (
          <div className="grid gap-4">
            {orderList.map((order: any) => (
              <Card key={order._id} className="overflow-hidden">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base">Order #{order._id.substring(0, 8)}</CardTitle>
                      <CardDescription>{formatDate(order.createdAt)}</CardDescription>
                    </div>
                    <Badge variant={order.isWholesale ? 'default' : 'outline'}>
                      {order.isWholesale ? 'Wholesale' : 'Retail'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">
                        {order.items?.length || 0} item(s)
                      </p>
                      <p className="text-lg font-semibold">₹{order.totalAmount?.toLocaleString('en-IN')}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {getStatusBadge(order.status)}
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button variant="ghost" size="sm" onClick={() => setSelectedOrder(order)}>
                            <Eye className="h-4 w-4 mr-1" />
                            View
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                          <DialogHeader>
                            <DialogTitle>Order Details</DialogTitle>
                            <DialogDescription>Order ID: {order._id}</DialogDescription>
                          </DialogHeader>
                          <div className="space-y-6 mt-4">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-sm text-muted-foreground">Status</p>
                                {getStatusBadge(order.status)}
                              </div>
                              <div className="text-right">
                                <p className="text-sm text-muted-foreground">Order Date</p>
                                <p className="font-medium">{formatDate(order.createdAt)}</p>
                              </div>
                              <div className="text-right">
                                <p className="text-sm text-muted-foreground">Type</p>
                                <Badge variant={order.isWholesale ? 'default' : 'outline'}>
                                  {order.isWholesale ? 'Wholesale' : 'Retail'}
                                </Badge>
                              </div>
                            </div>
                            <div className="border-t pt-4">
<h4 className="font-semibold mb-3 flex items-center"><User className="h-4 w-4 mr-2" />Customer Details</h4>
                              <div className="grid grid-cols-2 gap-4 text-sm">
                                <div><p className="text-muted-foreground">Name</p><p className="font-medium">{getCustomerName(order)}</p></div>
                                {order.customerDetails && (
                                  <>
                                    <div><p className="text-muted-foreground">Phone</p><p className="font-medium">{order.customerDetails.phone}</p></div>
                                    <div><p className="text-muted-foreground">Email</p><p className="font-medium">{order.customerDetails.email}</p></div>
                                    <div className="col-span-2"><p className="text-muted-foreground">Address</p><p className="font-medium">{order.customerDetails.address}, {order.customerDetails.city} - {order.customerDetails.pincode}</p></div>
                                  </>
                                )}
                                {order.companyDetails && (
                                  <>
                                    <div><p className="text-muted-foreground">GST Number</p><p className="font-medium">{order.companyDetails.gstNumber}</p></div>
                                    <div className="col-span-2"><p className="text-muted-foreground">Company Address</p><p className="font-medium">{order.companyDetails.companyAddress}</p></div>
                                  </>
                                )}
                              </div>
                            </div>
                            <div className="border-t pt-4">
                              <h4 className="font-semibold mb-3 flex items-center"><Package className="h-4 w-4 mr-2" />Ordered Items</h4>
                              <div className="space-y-3">
                                {order.items?.map((item: any, index: number) => (
                                  <div key={index} className="flex justify-between items-start border-b pb-3 last:border-0">
                                    <div>
                                      <p className="font-medium">{item.product?.name || 'Product'}</p>
                                      <p className="text-sm text-muted-foreground">{item.product?.productType || 'Textile'}</p>
                                    </div>
                                    <div className="text-right">
                                      <p className="font-medium">₹{item.price.toLocaleString('en-IN')}</p>
                                      <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                            <div className="border-t pt-4">
                              <h4 className="font-semibold mb-3 flex items-center"><CreditCard className="h-4 w-4 mr-2" />Payment</h4>
                              <div className="flex justify-between items-center">
                                <div>
                                  <p className="text-sm text-muted-foreground">Payment Status</p>
                                  <Badge variant={order.paymentStatus === 'paid' ? 'default' : 'secondary'}>{order.paymentStatus === 'paid' ? 'Paid' : 'Pending'}</Badge>
                                </div>
                                <p className="text-lg font-bold">Total: ₹{order.totalAmount.toLocaleString('en-IN')}</p>
                              </div>
                            </div>
                            <div className="border-t pt-4">
                              {order.invoiceId ? (
                                <Button variant="outline" className="w-full" onClick={() => window.open(`${getApiBaseUrl()}/api/invoices/${order.invoiceId}/download`, '_blank')}>
                                  <Download className="h-4 w-4 mr-2" />Download Invoice
                                </Button>
                              ) : (
                                <div className="text-sm text-muted-foreground flex items-center"><FileText className="h-4 w-4 mr-2" />Invoice will be generated after manager approval</div>
                              )}
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default UserOrders;

