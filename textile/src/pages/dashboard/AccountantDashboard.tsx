import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import StatsCard from "@/components/dashboard/StatsCard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  DollarSign,
  TrendingUp,
  ShoppingCart,
  FileText,
  ArrowRight,
  CheckCircle,
  Clock,
  Calculator,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { apiClient } from '@/utils/apiclient';

const monthNames = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const AccountantDashboard = () => {
  // Fetch sales data
  const { data: salesData = [], isLoading: salesLoading } = useQuery({
    queryKey: ['analytics', 'sales'],
    queryFn: async () => {
      const res = await apiClient.get('/api/analytics/sales');
      return res.data.data;
    }
  });

  // Fetch order status data
  const { data: orderStatus = [] } = useQuery({
    queryKey: ['analytics', 'orderStatus'],
    queryFn: async () => {
      const res = await apiClient.get('/api/analytics/order-status');
      return res.data.data;
    }
  });

  // Fetch invoice statistics
  const { data: invoiceStats } = useQuery({
    queryKey: ['accountant', 'statistics'],
    queryFn: async () => {
      const res = await apiClient.get('/api/accountant/statistics');
      return res.data.data;
    }
  });

  // Format sales data for chart
  const formattedSalesData = salesData.map((item: any) => ({
    name: `${monthNames[item.month]}`,
    revenue: item.total,
  }));

  // Calculate totals
  const totalRevenue = salesData.reduce((sum: number, item: any) => sum + item.total, 0);
  const totalOrders = orderStatus.reduce((sum: number, item: any) => sum + item.count, 0);
  
  // Invoice statistics
  const totalInvoices = invoiceStats?.totalInvoices || 0;
  const totalGST = invoiceStats?.totalGST || 0;
  const pendingAmount = invoiceStats?.pendingAmount || 0;
  const collectedAmount = invoiceStats?.totalCollected || 0;
  const statusCounts = invoiceStats?.statusCounts || { paid: { count: 0 }, partial: { count: 0 }, unpaid: { count: 0 } };
  
  // Get current month
  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();
  const monthlyRevenue = salesData
    .filter((item: any) => item.month === currentMonth && item.year === currentYear)
    .reduce((sum: number, item: any) => sum + item.total, 0);

  // Calculate trend (compare with previous month)
  const prevMonth = currentMonth === 1 ? 12 : currentMonth - 1;
  const prevMonthRevenue = salesData
    .filter((item: any) => item.month === prevMonth && item.year === (currentMonth === 1 ? currentYear - 1 : currentYear))
    .reduce((sum: number, item: any) => sum + item.total, 0);
  
  const trend = prevMonthRevenue > 0 
    ? Math.round(((monthlyRevenue - prevMonthRevenue) / prevMonthRevenue) * 100) 
    : 0;

  // Get recent orders (from order status - pending and processing)
  const recentOrders = orderStatus.filter((item: any) => 
    item.status === 'pending' || item.status === 'processing'
  );

  return (
    <DashboardLayout role="accountant">
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-foreground">Financial Overview</h1>
          <p className="text-muted-foreground">
            Track revenue, orders, and financial health.
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatsCard
            title="Total Revenue"
            value={`₹${totalRevenue.toLocaleString()}`}
            icon={DollarSign}
            description="All time"
          />
          <StatsCard
            title="Monthly Revenue"
            value={`₹${monthlyRevenue.toLocaleString()}`}
            icon={TrendingUp}
            trend={prevMonthRevenue > 0 ? { value: Math.abs(trend), isPositive: trend >= 0 } : undefined}
            description={`${monthNames[currentMonth]} ${currentYear}`}
          />
          <StatsCard
            title="Total Orders"
            value={totalOrders.toLocaleString()}
            icon={ShoppingCart}
            description="All time"
          />
          <StatsCard
            title="Avg. Order Value"
            value={`₹${totalOrders > 0 ? Math.round(totalRevenue / totalOrders).toLocaleString() : 0}`}
            icon={FileText}
            description="Per order"
          />
        </div>

        {/* Invoice Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatsCard
            title="Total Invoices"
            value={totalInvoices.toString()}
            icon={FileText}
            description="Generated"
          />
          <StatsCard
            title="Completed Payments"
            value={statusCounts.paid?.count?.toString() || '0'}
            icon={CheckCircle}
            description="Paid invoices"
          />
          <StatsCard
            title="Pending Payments"
            value={`₹${pendingAmount.toLocaleString()}`}
            icon={Clock}
            description="Amount due"
          />
          <StatsCard
            title="Total GST Collected"
            value={`₹${totalGST.toLocaleString()}`}
            icon={Calculator}
            description="From wholesale"
          />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Revenue Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Revenue Trend</CardTitle>
              <CardDescription>Monthly revenue over time</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                {salesLoading ? (
                  <div className="flex items-center justify-center h-full">Loading...</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={formattedSalesData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" />
                      <YAxis stroke="hsl(var(--muted-foreground))" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "var(--radius)",
                        }}
                        formatter={(value: number) => [`₹${value.toLocaleString()}`, 'Revenue']}
                      />
                      <Line
                        type="monotone"
                        dataKey="revenue"
                        stroke="hsl(var(--chart-3))"
                        strokeWidth={2}
                        dot={{ fill: 'hsl(var(--chart-3))' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Order Status */}
          <Card>
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
              <CardDescription>Current status of all orders</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                {orderStatus.map((item: any) => (
                  <div key={item.status} className="p-4 bg-muted rounded-lg">
                    <div className="text-2xl font-bold">{item.count}</div>
                    <div className="text-sm text-muted-foreground capitalize">{item.status}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link to="/accountant/revenue">
            <Card className="p-6 flex items-center gap-4 hover:border-primary transition-colors cursor-pointer h-full">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <DollarSign className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Revenue Analytics</h3>
                <p className="text-sm text-muted-foreground">View detailed revenue</p>
              </div>
              <ArrowRight className="h-5 w-5 ml-auto text-muted-foreground" />
            </Card>
          </Link>
          <Link to="/accountant/reports">
            <Card className="p-6 flex items-center gap-4 hover:border-primary transition-colors cursor-pointer h-full">
              <div className="w-12 h-12 rounded-full bg-chart-2/10 flex items-center justify-center">
                <FileText className="h-6 w-6 text-chart-2" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Generate Reports</h3>
                <p className="text-sm text-muted-foreground">Export PDF & CSV</p>
              </div>
              <ArrowRight className="h-5 w-5 ml-auto text-muted-foreground" />
            </Card>
          </Link>
          <Card className="p-6 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-chart-3/10 flex items-center justify-center">
              <TrendingUp className="h-6 w-6 text-chart-3" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Quick Stats</h3>
              <p className="text-sm text-muted-foreground">
                {totalOrders} orders | ₹{Math.round(totalRevenue / totalOrders).toLocaleString()} avg
              </p>
            </div>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AccountantDashboard;
