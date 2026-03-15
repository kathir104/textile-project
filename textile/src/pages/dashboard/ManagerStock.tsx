import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { apiClient, handleApiError } from '@/utils/apiclient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

const fetchLowStock = async (threshold = 10) => {
  const res = await apiClient.get(`/api/products/low-stock?threshold=${threshold}`);
  return res.data.data;
};

const ManagerStock = () => {
  const [thresh, setThresh] = useState(10);
  const { data: products = [], isLoading, refetch } = useQuery(['lowStock', thresh], () => fetchLowStock(thresh));
  const mutation = useMutation((p: any) => apiClient.put(`/api/products/${p._id}`, p), {
    onSuccess: () => {
      toast.success('Stock updated');
      refetch();
    },
    onError: (err: any) => toast.error(handleApiError(err)),
  });

  return (
    <DashboardLayout role="manager">
      <div className="space-y-4">
        <h2 className="text-2xl font-semibold">Stock Levels</h2>
        <div className="flex items-center gap-2">
          <Input type="number" value={thresh} onChange={(e) => setThresh(parseInt(e.target.value, 10) || 0)} className="w-20" />
          <Button onClick={() => refetch()}>Refresh</Button>
        </div>
        {isLoading && <p>Loading...</p>}
        {products.map((p: any) => (
          <div key={p._id} className="flex items-center justify-between border p-4 rounded">
            <div>
              <p className="font-medium">{p.name}</p>
              <p className="text-sm">Stock: {p.stock}</p>
            </div>
            <div className="flex items-center gap-2">
              <Input type="number" defaultValue={p.stock} onChange={(e) => mutation.mutate({ ...p, stock: parseInt(e.target.value, 10) || 0 })} className="w-20" />
            </div>
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
};

export default ManagerStock;
