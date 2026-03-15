import { Link } from "react-router-dom";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import ErrorBoundary from "../../components/ErrorBoundary";
import StatsCard from "@/components/dashboard/StatsCard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/utils/apiclient';
import { getApiBaseUrl } from '@/utils/platform';
import { useAuth } from "@/hooks/use-auth";
import { Loader2, AlertTriangle as AlertIcon } from "lucide-react";
import {
  Package,
  ShoppingCart,
  Clock,
  DollarSign,
} from "lucide-react";
import type { OrderStatus, SalesDataItem, ProductCount, LowStockProduct } from '@/types/api';

// Safe array helper to prevent undefined errors
const safeArray = <T,>(arr: T[] | undefined | null, defaultValue: T[] = []): T[] => {
  return Array.isArray(arr) ? arr : defaultValue;
};

// Inner component that contains the dashboard content
const ManagerDashboardContent = () => {
  const { isLoading: authLoading } = useAuth();

  // Fetch order status with error handling
  const {
    data: orderStatus = [],
    isLoading: isLoadingOrderStatus,
    error: errorOrderStatus,
  } = useQuery<Array<OrderStatus>>({
    queryKey: ['analytics', 'orderStatus'],
    queryFn: async () => {
      const res = await apiClient.get('/api/analytics/order-status');
      const d = res.data.data;
      return safeArray(d);
    },
    retry: 1,
    staleTime: 30000,
  });

  // Fetch sales data with error handling
  const {
    data: salesData = [],
    isLoading: isLoadingSales,
    error: errorSales,
  } = useQuery<Array<SalesDataItem>>({
    queryKey: ['analytics', 'sales'],
    queryFn: async () => {
      const res = await apiClient.get('/api/analytics/sales');
      const d = res.data.data;
      return safeArray(d);
    },
    retry: 1,
    staleTime: 30000,
  });

  // Fetch low stock products with error handling
  const {
    data: lowStockProducts = [],
    isLoading: isLoadingLowStock,
    error: errorLowStock,
  } = useQuery<LowStockProduct[]>({
    queryKey: ['lowStock'],
    queryFn: async () => {
      const res = await apiClient.get('/api/products/low-stock?threshold=10');
      const d = res.data.data;
      return safeArray(d);
    },
    retry: 1,
    staleTime: 30000,
  });

  // Fetch all orders for recent orders with error handling
  const {
    data: allOrders = [],
    isLoading: isLoadingOrders,
    error: errorOrders,
  } = useQuery<any[]>({
    queryKey: ['mgrOrders'],
    queryFn: async () => {
      const res = await apiClient.get('/api/orders');
      const d = res.data.data;
      // backend sometimes returns an object with items, handle both
      if (Array.isArray(d)) return d;
      return safeArray(d?.items);
    },
    retry: 1,
    staleTime: 30000,
  });

  // Fetch product count with error handling
  const { 
    data: productData = { total: 0 }, 
    isLoading: isLoadingProducts, 
    error: errorProducts 
  } = useQuery<ProductCount>({
    queryKey: ['products', 'count'],
    queryFn: async () => {
      const res = await apiClient.get('/api/products?limit=1&page=1');
      const data = res.data.data;
      return (data && typeof data === 'object') ? data : { total: 0 };
    },
    retry: 1,
    staleTime: 30000,
  });

  const downloadReport = (type: string, params: Record<string, any> = {}) => {
    const query = new URLSearchParams(params).toString();
    window.open(`${getApiBaseUrl()}/api/reports/${type}?${query}`);
  };

  // Compute totals for various statuses with safe access
  const pendingCount = safeArray(orderStatus).find((s) => s.status === 'pending')?.count || 0;
  const processingCount = safeArray(orderStatus).find((s) => s.status === 'processing')?.count || 0;
  const shippedCount = safeArray(orderStatus).find((s) => s.status === 'shipped')?.count || 0;
  const deliveredCount = safeArray(orderStatus).find((s) => s.status === 'delivered')?.count || 0;
  const totalOrders = safeArray(orderStatus).reduce((acc, cur) => acc + (cur.count || 0), 0);
  const totalRevenue = safeArray(salesData).reduce((acc, cur) => acc + (cur.total || 0), 0);
  const totalProducts = productData?.total || 0;

  // Get recent orders (last 5)
  const recentOrders = safeArray(allOrders).slice(0, 5);

  const fulfillmentStats = [
    { label: 'Pending', count: pendingCount, color: 'bg-yellow-500' },
    { label: 'Processing', count: processingCount, color: 'bg-purple-500' },
    { label: 'Shipped', count: shippedCount, color: 'bg-orange-500' },
    { label: 'Delivered', count: deliveredCount, color: 'bg-green-500' },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-500';
      case 'processing': return 'bg-purple-500';
      case 'shipped': return 'bg-orange-500';
      case 'delivered': return 'bg-green-500';
      case 'cancelled': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
    });
  };

  // Check if we're in initial auth loading state
  const isInitialLoading = authLoading;

  if (isInitialLoading) {
    return (
      <DashboardLayout role="manager">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
            <p className="mt-2 text-muted-foreground">Loading dashboard...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="manager">
      <div className="space-y-8">
        {/* Error Banner */}
        {(errorOrderStatus || errorSales || errorOrders || errorProducts || errorLowStock) && (
          <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4 flex items-center gap-3">
            <AlertIcon className="h-5 w-5 text-destructive flex-shrink-0" />
            <div>
              <p className="font-medium text-destructive">Unable to load some data</p>
              <p className="text-sm text-muted-foreground">
                Some dashboard sections may not show complete information. Please refresh the page.
              </p>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Manager Dashboard</h1>
            <p className="text-muted-foreground">
              Manage products, orders, and inventory efficiently.
            </p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => downloadReport('orders')}>
              Orders CSV
            </Button>
            <Button size="sm" variant="outline" onClick={() => downloadReport('sales')}>
              Sales CSV
            </Button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {isLoadingOrderStatus ? (
            <div className="h-28 bg-muted animate-pulse rounded-lg" />
          ) : (
            <StatsCard
              title="Total Orders"
              value={`${totalOrders}`}
              icon={ShoppingCart}
              trend={{ value: 8, isPositive: true }}
              description="all time"
            />
          )}
          {isLoadingSales ? (
            <div className="h-28 bg-muted animate-pulse rounded-lg" />
          ) : (
            <StatsCard
              title="Total Revenue"
              value={`₹${totalRevenue.toLocaleString()}`}
              icon={DollarSign}
              trend={{ value: 12, isPositive: true }}
              description="vs last month"
            />
          )}
          {isLoadingProducts ? (
            <div className="h-28 bg-muted animate-pulse rounded-lg" />
          ) : (
            <StatsCard
              title="Products"
              value={`${totalProducts}`}
              icon={Package}
              description="in catalog"
            />
          )}
          {isLoadingOrderStatus ? (
            <div className="h-28 bg-muted animate-pulse rounded-lg" />
          ) : (
            <StatsCard
              title="Pending"
              value={`${pendingCount}`}
              icon={Clock}
              trend={{ value: 5, isPositive: false }}
              description="need attention"
            />
          )}
        </div>

        {/* Order Fulfillment & Inventory */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Order Fulfillment */}
          <Card>
            <CardHeader>
              <CardTitle>Order Fulfillment</CardTitle>
              <CardDescription>Current order status distribution</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {fulfillmentStats.map((stat) => (
                  <div key={stat.label} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-foreground font-medium">{stat.label}</span>
                      <span className="text-muted-foreground">{stat.count} orders</span>
                    </div>
                    <Progress
                      value={totalOrders > 0 ? (stat.count / totalOrders) * 100 : 0}
                      className="h-2"
                    />
                  </div>
                ))}
              </div>
              <div className="mt-6 pt-4 border-t border-border">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Total Orders</span>
                  <span className="font-bold text-foreground">{totalOrders}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Inventory Alerts */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Inventory Alerts</CardTitle>
                <CardDescription>Products running low on stock</CardDescription>
              </div>
              <Link to="/manager/products">
                <Button variant="outline" size="sm">
                  Manage Stock
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {isLoadingLowStock ? (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                </div>
              ) : errorLowStock ? (
                <p className="text-center py-4 text-destructive">
                  Failed to load inventory alerts.
                </p>
              ) : safeArray(lowStockProducts).length === 0 ? (
                <p className="text-center py-4 text-muted-foreground">
                  All products are well stocked!
                </p>
              ) : (
                <div className="space-y-4">
                  {safeArray(lowStockProducts).slice(0, 5).map((item: LowStockProduct, index: number) => (
                    <div
                      key={item._id || index}
                      className="flex items-center justify-between p-3 rounded-lg bg-destructive/5 border border-destructive/20"
                    >
                      <div>
                        <p className="font-medium text-foreground">{item.name || 'Unknown Product'}</p>
                        <p className="text-sm text-muted-foreground capitalize">
                          {item.category || 'Uncategorized'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-destructive">{item.stock || 0} left</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recent Orders */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Orders</CardTitle>
              <CardDescription>Latest customer orders</CardDescription>
            </div>
            <Link to="/manager/orders">
              <Button variant="outline" size="sm">
                View All
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {isLoadingOrders ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : errorOrders ? (
              <p className="text-center py-8 text-destructive">
                Unable to fetch recent orders.
              </p>
            ) : safeArray(recentOrders).length === 0 ? (
              <p className="text-center py-8 text-muted-foreground">
                No orders found.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                        Order ID
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                        Customer
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                        Items
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                        Amount
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                        Status
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                        Date
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {safeArray(recentOrders).map((order: any) => (
                      <tr key={order._id} className="border-b border-border last:border-0">
                        <td className="py-3 px-4 font-medium text-foreground">
                          {order._id ? String(order._id).substring(0, 8) + '...' : 'N/A'}
                        </td>
                        <td className="py-3 px-4 text-foreground">
                          {/* Handle user as ObjectId reference - display customer/company name if available */}
                          {order.customerDetails?.fullName || order.companyDetails?.companyName || (order.user ? String(order.user).substring(0, 8) : 'N/A')}
                        </td>
                        <td className="py-3 px-4 text-muted-foreground">
                          {safeArray(order.items).length || 0} items
                        </td>
                        <td className="py-3 px-4 font-medium text-foreground">
                          ₹{order.totalAmount?.toLocaleString() || 0}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium text-white ${getStatusColor(order.status)}`}>
                            {order.status || 'unknown'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-muted-foreground">
                          {formatDate(order.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

// Wrapper component with ErrorBoundary
const ManagerDashboard = () => {
  return (
    <ErrorBoundary>
      <ManagerDashboardContent />
    </ErrorBoundary>
  );
};

export default ManagerDashboard;

