import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { apiClient, handleApiError } from '@/utils/apiclient';
import { useAuth } from '@/hooks/use-auth';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

const fetchCompany = async () => {
  const res = await apiClient.get('/api/companies');
  // backend returns all companies; filter by current user on server ideally
  return res.data.data;
};

const registerCompany = async (data: any) => {
  const res = await apiClient.post('/api/companies', data);
  return res.data.data;
};

const CompanyProfile = () => {
  const { user } = useAuth();
  const [form, setForm] = useState<any>({});
  const query = useQuery(['company'], fetchCompany);
  const mutation = useMutation(registerCompany, {
    onSuccess: () => {
      toast.success('Company submitted');
      query.refetch();
    },
    onError: (err: any) => toast.error(handleApiError(err)),
  });

  const handleSubmit = (e: any) => {
    e.preventDefault();
    mutation.mutate(form);
  };

  const existing = query.data?.find((c: any) => c.contactPerson === user?.firstName);

  return (
    <DashboardLayout role="user">
      <div className="space-y-4 max-w-lg">
        <h2 className="text-2xl font-semibold">Company Verification</h2>
        {existing ? (
          <div>
            <p>Status: {existing.status}</p>
            {existing.status === 'pending' && <p>Please wait for manager approval.</p>}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium">Company Name</label>
              <Input value={form.companyName || ''} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-medium">GST Number</label>
              <Input value={form.gstNumber || ''} onChange={(e) => setForm({ ...form, gstNumber: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-medium">Business License URL</label>
              <Input value={form.businessLicense || ''} onChange={(e) => setForm({ ...form, businessLicense: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-medium">Address</label>
              <Input value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-medium">Contact Person</label>
              <Input value={form.contactPerson || ''} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} />
            </div>
            <Button type="submit">Submit for Approval</Button>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
};

export default CompanyProfile;
