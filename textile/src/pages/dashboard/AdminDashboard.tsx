import { Link } from "react-router-dom";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import StatsCard from "@/components/dashboard/StatsCard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Package,
  ShoppingCart,
  Users,
  DollarSign,
  TrendingUp,
  AlertCircle,
  Plus,
  FileText,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/utils/apiclient';
import { getApiBaseUrl } from '@/utils/platform';

// placeholder arrays remain in case network fails
const monthNames = [
  '',
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

// empty defaults; will be populated via hooks below
let salesData: Array<{ name: string; sales: number }> = [];
let categoryData: Array<{ name: string; sales: number }> = [];

const AdminDashboard = () => {
  const { data: sales = [] } = useQuery({
    queryKey: ['analytics','sales'],
    queryFn: async () => {
      const res = await apiClient.get('/api/analytics/sales');
      return res.data.data as Array<{ year: number; month: number; total: number }>;
    }
  });

  const { data: catSales = [] } = useQuery({
    queryKey: ['analytics','category'],
    queryFn: async () => {
      const res = await apiClient.get('/api/analytics/category-sales');
      return res.data.data as Array<{ category: string; total: number }>;
    }
  });

  const { data: orderStatus = [] } = useQuery({
    queryKey: ['analytics','orderStatus'],
    queryFn: async () => {
      const res = await apiClient.get('/api/analytics/order-status');
      return res.data.data as Array<{ status: string; count: number }>;
    }
  });

  const { data: productData } = useQuery({
    queryKey: ['products','count'],
    queryFn: async () => {
      const res = await apiClient.get('/api/products?limit=1&page=1');
      return res.data.data as { total: number };
    }
  });

  // Fetch total users count
  const { data: usersData } = useQuery({
    queryKey: ['admin', 'users'],
    queryFn: async () => {
      const res = await apiClient.get('/api/auth/users');
      return res.data.data as { users: any[]; total: number };
    }
  });

  // Fetch recent orders
  const { data: ordersData } = useQuery({
    queryKey: ['admin', 'recentOrders'],
    queryFn: async () => {
      const res = await apiClient.get('/api/orders?limit=5');
      return res.data.data as any[];
    }
  });

  // helper to open download
  const downloadReport = (type: string, params: Record<string, any> = {}) => {
    const query = new URLSearchParams(params).toString();
    window.open(`${getApiBaseUrl()}/api/reports/${type}?${query}`);
  };

  // prepare chart data
  salesData = sales.map((s) => ({
    name: `${monthNames[s.month]} ${s.year}`,
    sales: s.total,
  }));

  categoryData = catSales.map((c) => ({
    name:
      c.category === 'lungi'
        ? 'Lungis'
        : c.category === 'gaada'
        ? 'Gaadas'
        : c.category === 'wholesale'
        ? 'Wholesale'
        : c.category === 'tshirt'
        ? 'T-Shirts'
        : c.category,
    sales: c.total,
  }));

  const totalRevenue = sales.reduce((acc, cur) => acc + cur.total, 0);
  const totalOrders = orderStatus.reduce((acc, cur) => acc + cur.count, 0);
  const totalProducts = productData?.total ?? 0;
  const totalUsers = usersData?.total ?? 0;

  return (
    <DashboardLayout role="admin">
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
            <p className="text-muted-foreground">
              Welcome back! Here's what's happening with your store.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => downloadReport('sales')}>Sales CSV</Button>
            <Button size="sm" onClick={() => downloadReport('sales', { format: 'pdf' })}>Sales PDF</Button>
            <Button size="sm" onClick={() => downloadReport('orders')}>Orders CSV</Button>
            <Button size="sm" onClick={() => downloadReport('products')}>Product CSV</Button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatsCard
            title="Total Revenue"
            value={`₹${totalRevenue.toLocaleString()}`}
            icon={DollarSign}
            trend={{ value: 12, isPositive: true }}
            description="vs last month"
          />
          <StatsCard
            title="Orders"
            value={`${totalOrders}`}
            icon={ShoppingCart}
            trend={{ value: 8, isPositive: true }}
            description="vs last month"
          />
          <StatsCard
            title="Products"
            value={`${totalProducts}`}
            icon={Package}
            trend={{ value: 4, isPositive: true }}
            description="active listings"
          />
          <StatsCard
            title="Customers"
            value={totalUsers.toString()}
            icon={Users}
            trend={{ value: 15, isPositive: true }}
            description="total registered"
          />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Sales Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Sales Overview</CardTitle>
              <CardDescription>Monthly sales performance</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={salesData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" />
                    <YAxis stroke="hsl(var(--muted-foreground))" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "var(--radius)",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="sales"
                      stroke="hsl(var(--primary))"
                      strokeWidth={2}
                      dot={{ fill: "hsl(var(--primary))" }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Category Sales */}
          <Card>
            <CardHeader>
              <CardTitle>Sales by Category</CardTitle>
              <CardDescription>Revenue distribution</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" />
                    <YAxis stroke="hsl(var(--muted-foreground))" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "var(--radius)",
                      }}
                    />
                    <Bar dataKey="sales" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Bottom Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Orders */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Recent Orders</CardTitle>
                <CardDescription>Latest customer orders</CardDescription>
              </div>
              <Link to="/admin/orders">
                <Button variant="outline" size="sm">
                  View All
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {ordersData && ordersData.length > 0 ? (
                  ordersData.slice(0, 5).map((order: any) => (
                    <div
                      key={order._id}
                      className="flex items-center justify-between py-2 border-b border-border last:border-0"
                    >
                      <div>
                        <p className="font-medium text-foreground">{order._id.substring(0, 8)}...</p>
                        <p className="text-sm text-muted-foreground">
                          {order.user?.firstName} {order.user?.lastName}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-foreground">
                          ₹{order.totalAmount?.toLocaleString()}
                        </p>
                        <Badge
                          variant={
                            order.status === "completed"
                              ? "default"
                              : order.status === "processing"
                              ? "secondary"
                              : "outline"
                          }
                          className="text-xs"
                        >
                          {order.status}
                        </Badge>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-muted-foreground text-center py-4">No recent orders</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions & Alerts */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions & Alerts</CardTitle>
              <CardDescription>Tasks requiring attention</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3 p-3 rounded-lg bg-destructive/10 border border-destructive/20">
                <AlertCircle className="h-5 w-5 text-destructive mt-0.5" />
                <div>
                  <p className="font-medium text-foreground">Low Stock Alert</p>
                  <p className="text-sm text-muted-foreground">
                    5 products are running low on inventory
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 rounded-lg bg-chart-2/10 border border-chart-2/20">
                <TrendingUp className="h-5 w-5 text-chart-2 mt-0.5" />
                <div>
                  <p className="font-medium text-foreground">Sales Milestone</p>
                  <p className="text-sm text-muted-foreground">
                    You've reached 100 orders this week!
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <Link to="/admin/products">
                  <Button variant="outline" className="w-full">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Product
                  </Button>
                </Link>
                <Link to="/admin/reports">
                  <Button className="w-full">
                    <FileText className="h-4 w-4 mr-2" />
                    View Reports
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;
