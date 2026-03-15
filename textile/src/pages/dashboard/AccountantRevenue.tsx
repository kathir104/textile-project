import { useQuery } from '@tanstack/react-query';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { apiClient } from '@/utils/apiclient';
import StatsCard from '@/components/dashboard/StatsCard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DollarSign, TrendingUp, ShoppingCart, Package } from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

const monthNames = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

const AccountantRevenue = () => {
  // Fetch sales data
  const { data: salesData = [], isLoading: salesLoading } = useQuery({
    queryKey: ['analytics', 'sales'],
    queryFn: async () => {
      const res = await apiClient.get('/api/analytics/sales');
      return res.data.data;
    }
  });

  // Fetch category sales data
  const { data: categoryData = [], isLoading: categoryLoading } = useQuery({
    queryKey: ['analytics', 'category'],
    queryFn: async () => {
      const res = await apiClient.get('/api/analytics/category-sales');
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

  // Format sales data for chart
  const formattedSalesData = salesData.map((item: any) => ({
    name: `${monthNames[item.month]} ${item.year}`,
    revenue: item.total,
    orders: item.count || 0,
  }));

  // Format category data for pie chart
  const formattedCategoryData = categoryData.map((item: any) => ({
    name: item.category === 'lungi' ? 'Lungis' : 
          item.category === 'gaada' ? 'Gadaa' : 
          item.category === 'wholesale' ? 'Wholesale' : 
          item.category === 'tshirt' ? 'T-Shirts' : item.category,
    value: item.total,
  }));

  // Calculate totals
  const totalRevenue = salesData.reduce((sum: number, item: any) => sum + item.total, 0);
  const totalOrders = orderStatus.reduce((sum: number, item: any) => sum + item.count, 0);
  const avgOrderValue = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

  // Get today's revenue (if data available)
  const todayRevenue = salesData.length > 0 ? salesData[salesData.length - 1]?.total || 0 : 0;
  
  // Get this month's revenue
  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();
  const monthlyRevenue = salesData
    .filter((item: any) => item.month === currentMonth && item.year === currentYear)
    .reduce((sum: number, item: any) => sum + item.total, 0);

  return (
    <DashboardLayout role="accountant">
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-foreground">Revenue Analytics</h1>
          <p className="text-muted-foreground">
            Track financial performance and revenue metrics.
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
            value={`₹${avgOrderValue.toLocaleString()}`}
            icon={Package}
            description="Per order"
          />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Revenue Trend */}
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
                          backgroundColor: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: 'var(--radius)',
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

          {/* Revenue by Category */}
          <Card>
            <CardHeader>
              <CardTitle>Revenue by Category</CardTitle>
              <CardDescription>Revenue distribution across categories</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                {categoryLoading ? (
                  <div className="flex items-center justify-center h-full">Loading...</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={formattedCategoryData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {formattedCategoryData.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: 'var(--radius)',
                        }}
                        formatter={(value: number) => [`₹${value.toLocaleString()}`, 'Revenue']}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Monthly Performance */}
        <Card>
          <CardHeader>
            <CardTitle>Monthly Performance</CardTitle>
            <CardDescription>Revenue and orders by month</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={formattedSalesData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" />
                  <YAxis yAxisId="left" stroke="hsl(var(--muted-foreground))" />
                  <YAxis yAxisId="right" orientation="right" stroke="hsl(var(--muted-foreground))" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: 'var(--radius)',
                    }}
                    formatter={(value: number, name: string) => [
                      name === 'revenue' ? `₹${value.toLocaleString()}` : value,
                      name === 'revenue' ? 'Revenue' : 'Orders'
                    ]}
                  />
                  <Bar yAxisId="left" dataKey="revenue" fill="hsl(var(--chart-3))" name="revenue" radius={[4, 4, 0, 0]} />
                  <Bar yAxisId="right" dataKey="orders" fill="hsl(var(--chart-2))" name="orders" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Order Status Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle>Order Status Summary</CardTitle>
            <CardDescription>Current status of all orders</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {orderStatus.map((item: any) => (
                <div key={item.status} className="text-center p-4 bg-muted rounded-lg">
                  <div className="text-2xl font-bold">{item.count}</div>
                  <div className="text-sm text-muted-foreground capitalize">{item.status}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default AccountantRevenue;

