import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { apiClient } from '@/utils/apiclient';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { Download, DollarSign, FileText, Calendar, Calculator } from 'lucide-react';
import { getApiBaseUrl } from '@/utils/platform';

type ReportType = 'revenue' | 'sales' | 'payments' | 'gst';

const AccountantReports = () => {
  const [activeTab, setActiveTab] = useState<ReportType>('revenue');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Fetch analytics data for summary
  const { data: salesData = [] } = useQuery({
    queryKey: ['analytics', 'sales'],
    queryFn: async () => {
      const res = await apiClient.get('/api/analytics/sales');
      return res.data.data;
    }
  });

  const { data: orderStatus = [] } = useQuery({
    queryKey: ['analytics', 'orderStatus'],
    queryFn: async () => {
      const res = await apiClient.get('/api/analytics/order-status');
      return res.data.data;
    }
  });

  // Calculate totals
  const totalRevenue = salesData.reduce((sum: number, item: any) => sum + item.total, 0);
  const totalOrders = orderStatus.reduce((sum: number, item: any) => sum + item.count, 0);

  const downloadReport = (format: string, reportType: string) => {
    let url = '';
    let filename = '';

    // Build date filter params
    const dateParams = (startDate || endDate) 
      ? `&start=${startDate}&end=${endDate}`
      : '';

    switch (reportType) {
      case 'revenue':
        url = `${getApiBaseUrl()}/api/reports/revenue?format=${format}${dateParams}`;
        filename = `revenue_report.${format}`;
        break;
      case 'sales':
        url = `${getApiBaseUrl()}/api/reports/sales?format=${format}${dateParams}`;
        filename = `sales_report.${format}`;
        break;
      case 'payments':
        url = `${getApiBaseUrl()}/api/reports/payments?format=${format}${dateParams}`;
        filename = `payment_report.${format}`;
        break;
      case 'monthly':
        url = `${getApiBaseUrl()}/api/reports/revenue/monthly?year=${selectedYear}&format=${format}`;
        filename = `monthly_revenue_${selectedYear}.${format}`;
        break;
      case 'gst':
        url = `${getApiBaseUrl()}/api/accountant/reports/gst?format=${format}${dateParams}`;
        filename = `gst_report.${format}`;
        break;
    }

    if (url) {
      window.open(url, '_blank');
      toast.success(`Downloading ${format.toUpperCase()} report`);
    }
  };

  return (
    <DashboardLayout role="accountant">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Financial Reports</h1>
            <p className="text-muted-foreground">
              Generate and download revenue, sales, payment, and GST reports
            </p>
          </div>
        </div>

        {/* Date Filter */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Filter by Date</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4 items-end">
              <div>
                <label className="text-sm text-muted-foreground">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="border rounded px-3 py-2 mt-1"
                />
              </div>
              <div>
                <label className="text-sm text-muted-foreground">End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="border rounded px-3 py-2 mt-1"
                />
              </div>
              <Button 
                variant="outline" 
                onClick={() => { setStartDate(''); setEndDate(''); }}
              >
                Clear
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">₹{totalRevenue.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">All time</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalOrders.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">All time</p>
            </CardContent>
          </Card>
        </div>

        {/* Reports Tabs */}
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as ReportType)}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="revenue">Revenue</TabsTrigger>
            <TabsTrigger value="sales">Sales</TabsTrigger>
            <TabsTrigger value="payments">Payments</TabsTrigger>
            <TabsTrigger value="gst">GST</TabsTrigger>
          </TabsList>

          {/* Revenue Report Tab */}
          <TabsContent value="revenue" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Revenue Summary</CardTitle>
                <CardDescription>Overview of total revenue and order statistics</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 bg-muted rounded-lg">
                    <div className="text-sm text-muted-foreground">Total Revenue</div>
                    <div className="text-2xl font-bold">₹{totalRevenue.toLocaleString()}</div>
                  </div>
                  <div className="p-4 bg-muted rounded-lg">
                    <div className="text-sm text-muted-foreground">Total Orders</div>
                    <div className="text-2xl font-bold">{totalOrders}</div>
                  </div>
                  <div className="p-4 bg-muted rounded-lg">
                    <div className="text-sm text-muted-foreground">Avg. Order Value</div>
                    <div className="text-2xl font-bold">
                      ₹{totalOrders > 0 ? Math.round(totalRevenue / totalOrders).toLocaleString() : 0}
                    </div>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => downloadReport('csv', 'revenue')}>
                    <Download className="h-4 w-4 mr-2" />
                    Export CSV
                  </Button>
                  <Button variant="outline" onClick={() => downloadReport('pdf', 'revenue')}>
                    <Download className="h-4 w-4 mr-2" />
                    Export PDF
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Monthly Revenue Section */}
            <Card>
              <CardHeader>
                <CardTitle>Monthly Revenue Report</CardTitle>
                <CardDescription>Detailed breakdown by month</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <select
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(e.target.value)}
                      className="border rounded px-2 py-1"
                    >
                      {[2024, 2025, 2026].map((year) => (
                        <option key={year} value={year}>{year}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => downloadReport('csv', 'monthly')}>
                    <Download className="h-4 w-4 mr-2" />
                    Export CSV
                  </Button>
                  <Button variant="outline" onClick={() => downloadReport('pdf', 'monthly')}>
                    <Download className="h-4 w-4 mr-2" />
                    Export PDF
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Sales Report Tab */}
          <TabsContent value="sales" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Sales Revenue Report</CardTitle>
                <CardDescription>Detailed sales transactions and order data</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground">
                  Export complete sales data including order IDs, amounts, and timestamps.
                </p>

                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => downloadReport('csv', 'sales')}>
                    <Download className="h-4 w-4 mr-2" />
                    Export CSV
                  </Button>
                  <Button variant="outline" onClick={() => downloadReport('pdf', 'sales')}>
                    <Download className="h-4 w-4 mr-2" />
                    Export PDF
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Payment Report Tab */}
          <TabsContent value="payments" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Payment Summary Report</CardTitle>
                <CardDescription>Payment status and order payment breakdown</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground">
                  Export payment status breakdown including pending, completed, and failed payments.
                </p>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {orderStatus.map((item: any) => (
                    <div key={item.status} className="p-4 bg-muted rounded-lg">
                      <div className="text-sm text-muted-foreground capitalize">{item.status}</div>
                      <div className="text-xl font-bold">{item.count}</div>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => downloadReport('csv', 'payments')}>
                    <Download className="h-4 w-4 mr-2" />
                    Export CSV
                  </Button>
                  <Button variant="outline" onClick={() => downloadReport('pdf', 'payments')}>
                    <Download className="h-4 w-4 mr-2" />
                    Export PDF
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* GST Report Tab */}
          <TabsContent value="gst" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calculator className="h-5 w-5" />
                  GST Report
                </CardTitle>
                <CardDescription>
                  Goods and Services Tax collected from wholesale orders
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground">
                  Export GST details including CGST, SGST, and total tax collected from wholesale invoices.
                  This report includes all invoices with GST applied.
                </p>

                <div className="bg-muted p-4 rounded-lg">
                  <h4 className="font-semibold mb-2">Report Includes:</h4>
                  <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                    <li>Invoice-wise GST breakdown</li>
                    <li>CGST (Central GST) - 9%</li>
                    <li>SGST (State GST) - 9%</li>
                    <li>Customer/Company details with GSTIN</li>
                    <li>Date-wise filtering</li>
                  </ul>
                </div>

                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => downloadReport('csv', 'gst')}>
                    <Download className="h-4 w-4 mr-2" />
                    Export CSV
                  </Button>
                  <Button variant="outline" onClick={() => downloadReport('pdf', 'gst')}>
                    <Download className="h-4 w-4 mr-2" />
                    Export PDF
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default AccountantReports;

