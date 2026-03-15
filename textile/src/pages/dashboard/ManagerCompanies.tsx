import { useQuery, useMutation } from '@tanstack/react-query';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { apiClient, handleApiError } from '@/utils/apiclient';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

const fetchCompanies = async () => {
  const res = await apiClient.get('/api/companies');
  return res.data.data;
};

const updateStatus = async ({ id, status }: any) => {
  const res = await apiClient.put(`/api/companies/${id}/status`, { status });
  return res.data.data;
};

const ManagerCompanies = () => {
  const { data: companies = [], isLoading, refetch } = useQuery(['companies'], fetchCompanies);
  const mutation = useMutation(updateStatus, {
    onSuccess: () => {
      toast.success('Status updated');
      refetch();
    },
    onError: (err: any) => toast.error(handleApiError(err)),
  });

  return (
    <DashboardLayout role="manager">
      <div className="space-y-4">
        <h2 className="text-2xl font-semibold">Company Approvals</h2>
        {isLoading && <p>Loading...</p>}
        {companies.map((c: any) => (
          <div key={c._id} className="border p-4 rounded flex justify-between">
            <div>
              <p className="font-medium">{c.companyName}</p>
              <p>GST: {c.gstNumber}</p>
              <p>Status: {c.status}</p>
            </div>
            {c.status === 'pending' && (
              <div className="space-x-2">
                <Button size="sm" onClick={() => mutation.mutate({ id: c._id, status: 'approved' })}>
                  Approve
                </Button>
                <Button size="sm" variant="destructive" onClick={() => mutation.mutate({ id: c._id, status: 'rejected' })}>
                  Reject
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
};

export default ManagerCompanies;
