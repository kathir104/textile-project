import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { apiClient, handleApiError } from '@/utils/apiclient';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import { Palette, Download, Trash2, Check, X, FileDown } from 'lucide-react';

// Fetch dyeing orders
const fetchDyeingOrders = async (status?: string) => {
  const params = status && status !== 'all' ? `?status=${status}` : '';
  const res = await apiClient.get(`/api/dyeing-orders${params}`);
  return res.data.data;
};

const DyeingOrders = () => {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const { data: dyeingOrders = [], isLoading, refetch } = useQuery({
    queryKey: ['dyeingOrders', statusFilter],
    queryFn: () => fetchDyeingOrders(statusFilter),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiClient.put(`/api/dyeing-orders/${id}/status`, { status }),
    onSuccess: () => {
      toast.success('Status updated successfully');
      queryClient.invalidateQueries({ queryKey: ['dyeingOrders'] });
    },
    onError: (err: any) => toast.error(handleApiError(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/api/dyeing-orders/${id}`),
    onSuccess: () => {
      toast.success('Dyeing order deleted');
      queryClient.invalidateQueries({ queryKey: ['dyeingOrders'] });
    },
    onError: (err: any) => toast.error(handleApiError(err)),
  });

  // Export to CSV
  const exportToCSV = () => {
    if (dyeingOrders.length === 0) {
      toast.error('No data to export');
      return;
    }

    const headers = ['Product Name', 'Meters', 'Design', 'Color', 'Status', 'Created At'];
    const rows = dyeingOrders.map((order: any) => [
      order.productName,
      order.meters,
      order.design,
      order.color,
      order.status,
      new Date(order.createdAt).toLocaleDateString(),
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map((cell: any) => `"${cell}"`).join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `dyeing_orders_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast.success('Exported to CSV successfully');
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge className="bg-yellow-500">Pending</Badge>;
      case 'completed':
        return <Badge className="bg-green-500">Completed</Badge>;
      case 'cancelled':
        return <Badge className="bg-red-500">Cancelled</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  // Calculate totals
  const totalMeters = dyeingOrders.reduce((sum: number, order: any) => sum + order.meters, 0);
  const pendingOrders = dyeingOrders.filter((o: any) => o.status === 'pending').length;

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Dyeing Orders</h1>
            <p className="text-muted-foreground">
              Track orders to be sent to the dyeing/printing company
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={exportToCSV}>
              <FileDown className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-4">
              <div className="text-center">
                <p className="text-2xl font-bold">{dyeingOrders.length}</p>
                <p className="text-sm text-muted-foreground">Total Entries</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-center">
                <p className="text-2xl font-bold">{totalMeters.toLocaleString()}m</p>
                <p className="text-sm text-muted-foreground">Total Meters</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-yellow-600">{pendingOrders}</p>
                <p className="text-sm text-muted-foreground">Pending</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filter */}
        <div className="flex items-center gap-4">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={() => refetch()}>
            Refresh
          </Button>
        </div>

        {/* Dyeing Orders Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="h-5 w-5" />
              Dyeing Orders ({dyeingOrders.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-center py-8">Loading...</p>
            ) : dyeingOrders.length === 0 ? (
              <p className="text-center py-8 text-muted-foreground">
                No dyeing orders found. When manager approves orders with customization, they will appear here.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Meters</TableHead>
                    <TableHead>Design</TableHead>
                    <TableHead>Color</TableHead>
                    <TableHead>Orders</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dyeingOrders.map((order: any) => (
                    <TableRow key={order._id}>
                      <TableCell className="font-medium">{order.productName}</TableCell>
                      <TableCell>
                        <span className="font-semibold text-primary">{order.meters}m</span>
                      </TableCell>
                      <TableCell>{order.design}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span
                            className="w-4 h-4 rounded-full border"
                            style={{ backgroundColor: order.color.toLowerCase() }}
                          />
                          {order.color}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{order.orderIds?.length || 1}</Badge>
                      </TableCell>
                      <TableCell>{getStatusBadge(order.status)}</TableCell>
                      <TableCell>{new Date(order.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell className="text-right">
                        {order.status === 'pending' && (
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => updateStatusMutation.mutate({ id: order._id, status: 'completed' })}
                            >
                              <Check className="h-4 w-4 text-green-600" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => updateStatusMutation.mutate({ id: order._id, status: 'cancelled' })}
                            >
                              <X className="h-4 w-4 text-red-600" />
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default DyeingOrders;

