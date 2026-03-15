import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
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
import { Building2, User, FileText, Check, X, Eye, Calendar, Phone, Mail } from 'lucide-react';
import { toast } from 'sonner';

interface CompanyVerification {
  _id: string;
  companyName: string;
  gstNumber: string;
  companyAddress?: string;
  contactPerson: string;
  phone: string;
  email: string;
  documents?: {
    businessRegistration?: string;
    gstCertificate?: string;
  };
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  user?: {
    firstName?: string;
    lastName?: string;
    email?: string;
  };
}

const fetchPendingVerifications = async (): Promise<CompanyVerification[]> => {
  const res = await apiClient.get('/api/companies/pending');
  return res.data.data || [];
};

const approveCompany = async (id: string) => {
  const res = await apiClient.put(`/api/companies/${id}/status`, { status: 'approved' });
  return res.data;
};

const rejectCompany = async (id: string) => {
  const res = await apiClient.put(`/api/companies/${id}/status`, { status: 'rejected' });
  return res.data;
};

const ManagerCompanyVerifications = () => {
  const queryClient = useQueryClient();
  const [selectedCompany, setSelectedCompany] = useState<CompanyVerification | null>(null);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  const { data: companies = [], isLoading, error } = useQuery<CompanyVerification[]>({
    queryKey: ['pendingVerifications'],
    queryFn: fetchPendingVerifications,
    retry: 1,
    staleTime: 30000,
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) => approveCompany(id),
    onSuccess: () => {
      toast.success('Company verified successfully!');
      queryClient.invalidateQueries({ queryKey: ['pendingVerifications'] });
      setSelectedCompany(null);
    },
    onError: () => {
      toast.error('Failed to verify company');
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => 
      apiClient.put(`/api/companies/${id}/status`, { status: 'rejected', rejectionReason: reason }),
    onSuccess: () => {
      toast.success('Company verification rejected');
      queryClient.invalidateQueries({ queryKey: ['pendingVerifications'] });
      setSelectedCompany(null);
      setShowRejectDialog(false);
      setRejectReason('');
    },
    onError: () => {
      toast.error('Failed to reject company');
    },
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const pendingCompanies = companies.filter((c: CompanyVerification) => c.status === 'pending');

  return (
    <DashboardLayout role="manager">
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Company Verifications</h2>
          <p className="text-muted-foreground">Review and verify company registration requests</p>
        </div>

        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        )}

        {!isLoading && pendingCompanies.length === 0 && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Building2 className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Pending Verifications</h3>
              <p className="text-muted-foreground text-center">
                There are no company verification requests at the moment.
              </p>
            </CardContent>
          </Card>
        )}

        {!isLoading && pendingCompanies.length > 0 && (
          <div className="grid gap-4">
            {pendingCompanies.map((company: CompanyVerification) => (
              <Card key={company._id} className="overflow-hidden">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <Building2 className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <CardTitle className="text-base">{company.companyName}</CardTitle>
                        <CardDescription className="flex items-center gap-2">
                          <User className="h-3 w-3" />
                          {company.user?.firstName} {company.user?.lastName}
                        </CardDescription>
                      </div>
                    </div>
                    <Badge variant="secondary">Pending</Badge>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">GST Number</p>
                      <p className="font-medium">{company.gstNumber}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Contact Person</p>
                      <p className="font-medium">{company.contactPerson}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Phone</p>
                      <p className="font-medium">{company.phone}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Submitted</p>
                      <p className="font-medium">{formatDate(company.createdAt)}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button variant="outline" size="sm" onClick={() => setSelectedCompany(company)}>
                          <Eye className="h-4 w-4 mr-1" />
                          View Details
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl">
                        <DialogHeader>
                          <DialogTitle>Company Verification Details</DialogTitle>
                          <DialogDescription>
                            Submitted on {formatDate(company.createdAt)}
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-6 mt-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <p className="text-sm text-muted-foreground">Company Name</p>
                              <p className="font-medium">{company.companyName}</p>
                            </div>
                            <div>
                              <p className="text-sm text-muted-foreground">GST Number</p>
                              <p className="font-medium">{company.gstNumber}</p>
                            </div>
                            <div>
                              <p className="text-sm text-muted-foreground">Contact Person</p>
                              <p className="font-medium">{company.contactPerson}</p>
                            </div>
                            <div>
                              <p className="text-sm text-muted-foreground">Phone</p>
                              <p className="font-medium">{company.phone}</p>
                            </div>
                            <div className="col-span-2">
                              <p className="text-sm text-muted-foreground">Company Address</p>
                              <p className="font-medium">{company.companyAddress || 'N/A'}</p>
                            </div>
                            <div className="col-span-2">
                              <p className="text-sm text-muted-foreground">User Email</p>
                              <p className="font-medium">{company.user?.email || company.email}</p>
                            </div>
                          </div>
                          <div className="border-t pt-4">
                            <h4 className="font-semibold mb-3 flex items-center">
                              <FileText className="h-4 w-4 mr-2" />
                              Uploaded Documents
                            </h4>
                            <div className="space-y-2">
                              {company.documents?.businessRegistration && (
                                <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                                  <span className="text-sm">Business Registration Document</span>
                                  <Button variant="ghost" size="sm" asChild>
                                    <a href={company.documents.businessRegistration} target="_blank" rel="noreferrer">
                                      View
                                    </a>
                                  </Button>
                                </div>
                              )}
                              {company.documents?.gstCertificate && (
                                <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                                  <span className="text-sm">GST Certificate</span>
                                  <Button variant="ghost" size="sm" asChild>
                                    <a href={company.documents.gstCertificate} target="_blank" rel="noreferrer">
                                      View
                                    </a>
                                  </Button>
                                </div>
                              )}
                              {!company.documents?.businessRegistration && !company.documents?.gstCertificate && (
                                <p className="text-sm text-muted-foreground">No documents uploaded</p>
                              )}
                            </div>
                          </div>
                          <div className="flex gap-4 border-t pt-4">
                            <Button 
                              className="flex-1" 
                              onClick={() => approveMutation.mutate(company._id)}
                              disabled={approveMutation.isPending}
                            >
                              <Check className="h-4 w-4 mr-2" />
                              {approveMutation.isPending ? 'Approving...' : 'Approve'}
                            </Button>
                            <Button 
                              variant="destructive" 
                              className="flex-1"
                              onClick={() => {
                                setSelectedCompany(company);
                                setShowRejectDialog(true);
                              }}
                            >
                              <X className="h-4 w-4 mr-2" />
                              Reject
                            </Button>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Reject Dialog */}
        <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reject Company Verification</DialogTitle>
              <DialogDescription>
                Please provide a reason for rejecting this company verification request.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <textarea
                className="w-full p-3 border rounded-lg"
                rows={4}
                placeholder="Enter reason for rejection..."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              />
              <div className="flex gap-4">
                <Button variant="outline" className="flex-1" onClick={() => setShowRejectDialog(false)}>
                  Cancel
                </Button>
                <Button 
                  variant="destructive" 
                  className="flex-1"
                  onClick={() => {
                    if (selectedCompany) {
                      rejectMutation.mutate({ id: selectedCompany._id, reason: rejectReason });
                    }
                  }}
                  disabled={!rejectReason.trim() || rejectMutation.isPending}
                >
                  {rejectMutation.isPending ? 'Rejecting...' : 'Reject'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default ManagerCompanyVerifications;

