import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { apiClient, handleApiError } from '@/utils/apiclient';
import { useAuth } from '@/hooks/use-auth';
import { toast } from 'sonner';
import { Building2, Upload, ArrowLeft, ArrowRight, CheckCircle, AlertCircle, XCircle } from 'lucide-react';

interface CompanyFormData {
  companyName: string;
  gstNumber: string;
  businessLicense: string;
  companyAddress: string;
  contactPerson: string;
  phone: string;
  email: string;
  documents: {
    businessRegistration: string;
    gstCertificate: string;
  };
}

const defaultFormData: CompanyFormData = {
  companyName: '',
  gstNumber: '',
  businessLicense: '',
  companyAddress: '',
  contactPerson: '',
  phone: '',
  email: '',
  documents: {
    businessRegistration: '',
    gstCertificate: '',
  },
};

interface CompanyInfo {
  _id: string;
  companyName: string;
  gstNumber: string;
  companyAddress: string;
  contactPerson: string;
  phone: string;
  email: string;
  status: 'pending' | 'approved' | 'rejected';
  documents: {
    businessRegistration?: string;
    gstCertificate?: string;
  };
  rejectionReason?: string;
}

const VerifyCompany = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [formData, setFormData] = useState<CompanyFormData>(defaultFormData);
  const [step, setStep] = useState(1);

  // Get company info
  const { data: companyData, refetch } = useQuery({
    queryKey: ['myCompany'],
    queryFn: async () => {
      const res = await apiClient.get('/api/companies/me');
      return res.data.data as CompanyInfo;
    },
    enabled: isAuthenticated,
  });

  const updateMutation = useMutation({
    mutationFn: async (data: CompanyFormData) => {
      const res = await apiClient.put(`/api/companies/${companyData?._id}`, data);
      return res.data;
    },
    onSuccess: () => {
      toast.success('Documents updated successfully! Your profile is pending re-verification.');
      refetch();
    },
    onError: (err: any) => {
      toast.error(handleApiError(err));
    },
  });

  const getStatusIcon = () => {
    if (!companyData) return <Building2 className="h-16 w-16 text-blue-500" />;
    
    switch (companyData.status) {
      case 'approved':
        return <CheckCircle className="h-16 w-16 text-green-500" />;
      case 'rejected':
        return <XCircle className="h-16 w-16 text-red-500" />;
      default:
        return <AlertCircle className="h-16 w-16 text-yellow-500" />;
    }
  };

  const getStatusText = () => {
    if (!companyData) return 'Company Not Registered';
    
    switch (companyData.status) {
      case 'approved':
        return 'Verified';
      case 'rejected':
        return 'Rejected';
      default:
        return 'Pending Verification';
    }
  };

  const getStatusColor = () => {
    if (!companyData) return 'text-blue-600';
    
    switch (companyData.status) {
      case 'approved':
        return 'text-green-600';
      case 'rejected':
        return 'text-red-600';
      default:
        return 'text-yellow-600';
    }
  };

  // If company is approved, redirect to checkout
  if (companyData?.status === 'approved') {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-500" />
                Company Verified
              </CardTitle>
              <CardDescription>Your company has been verified successfully!</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-muted rounded-lg">
                <p className="font-medium">{companyData.companyName}</p>
                <p className="text-sm text-muted-foreground">GST: {companyData.gstNumber}</p>
              </div>
              <Button className="w-full" onClick={() => navigate('/checkout')}>
                Proceed to Checkout
              </Button>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  // If company is pending or rejected, show form to update
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (companyData) {
      updateMutation.mutate(formData);
    }
  };

  const handleChange = (field: string, value: string) => {
    if (field.startsWith('documents.')) {
      const docField = field.replace('documents.', '');
      setFormData(prev => ({
        ...prev,
        documents: { ...prev.documents, [docField]: value },
      }));
    } else {
      setFormData(prev => ({ ...prev, [field]: value }));
    }
  };

  // Pre-fill form with existing data
  useState(() => {
    if (companyData) {
      setFormData({
        companyName: companyData.companyName,
        gstNumber: companyData.gstNumber,
        businessLicense: '',
        companyAddress: companyData.companyAddress || '',
        contactPerson: companyData.contactPerson,
        phone: companyData.phone,
        email: companyData.email,
        documents: {
          businessRegistration: companyData.documents.businessRegistration || '',
          gstCertificate: companyData.documents.gstCertificate || '',
        },
      });
    }
  });

  const nextStep = () => setStep(prev => prev + 1);
  const prevStep = () => setStep(prev => prev - 1);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 bg-background py-8 px-4">
        <div className="max-w-2xl mx-auto">
          <Button variant="ghost" className="mb-6" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-6 w-6" />
                Verify Company Profile
              </CardTitle>
              <CardDescription>
                {companyData?.status === 'rejected' 
                  ? 'Your company verification was rejected. Please update your documents and resubmit.'
                  : 'Complete your company verification to place wholesale orders.'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {/* Status Display */}
              <div className="flex items-center justify-center gap-4 p-6 bg-muted rounded-lg mb-6">
                {getStatusIcon()}
                <div>
                  <p className={`text-lg font-semibold ${getStatusColor()}`}>
                    {getStatusText()}
                  </p>
                  {companyData?.status === 'rejected' && companyData.rejectionReason && (
                    <p className="text-sm text-red-600 mt-1">
                      Reason: {companyData.rejectionReason}
                    </p>
                  )}
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Progress indicator */}
                <div className="flex items-center justify-between mb-8">
                  <div className={`flex items-center ${step >= 1 ? 'text-primary' : 'text-muted-foreground'}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center mr-2 ${step >= 1 ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>1</div>
                    <span className="text-sm">Company Info</span>
                  </div>
                  <div className="flex-1 h-1 mx-4 bg-muted">
                    <div className={`h-full bg-primary transition-all ${step >= 2 ? 'w-full' : 'w-0'}`} />
                  </div>
                  <div className={`flex items-center ${step >= 2 ? 'text-primary' : 'text-muted-foreground'}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center mr-2 ${step >= 2 ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>2</div>
                    <span className="text-sm">Documents</span>
                  </div>
                </div>

                {step === 1 && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="companyName">Company Name *</Label>
                        <Input
                          id="companyName"
                          value={formData.companyName}
                          onChange={(e) => handleChange('companyName', e.target.value)}
                          placeholder="Enter company name"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="gstNumber">GST Number *</Label>
                        <Input
                          id="gstNumber"
                          value={formData.gstNumber}
                          onChange={(e) => handleChange('gstNumber', e.target.value)}
                          placeholder="e.g., 22AAAAA0000A1Z5"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="companyAddress">Company Address</Label>
                      <Textarea
                        id="companyAddress"
                        value={formData.companyAddress}
                        onChange={(e) => handleChange('companyAddress', e.target.value)}
                        placeholder="Enter company address"
                        rows={3}
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="contactPerson">Contact Person *</Label>
                        <Input
                          id="contactPerson"
                          value={formData.contactPerson}
                          onChange={(e) => handleChange('contactPerson', e.target.value)}
                          placeholder="Full name"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="phone">Phone Number *</Label>
                        <Input
                          id="phone"
                          type="tel"
                          value={formData.phone}
                          onChange={(e) => handleChange('phone', e.target.value)}
                          placeholder="e.g., 9876543210"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="email">Email Address *</Label>
                      <Input
                        id="email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => handleChange('email', e.target.value)}
                        placeholder="company@example.com"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="businessLicense">Business Registration Number</Label>
                      <Input
                        id="businessLicense"
                        value={formData.businessLicense}
                        onChange={(e) => handleChange('businessLicense', e.target.value)}
                        placeholder="Optional"
                      />
                    </div>

                    <Button type="button" className="w-full" onClick={nextStep}>
                      Next Step
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Button>
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-6">
                    <div className="space-y-4">
                      <h3 className="font-medium">Upload Verification Documents</h3>
                      <p className="text-sm text-muted-foreground">
                        Please provide URLs to your verification documents.
                      </p>

                      <div className="space-y-2">
                        <Label htmlFor="businessRegistration">Business Registration Document URL</Label>
                        <div className="flex gap-2">
                          <Input
                            id="businessRegistration"
                            value={formData.documents.businessRegistration}
                            onChange={(e) => handleChange('documents.businessRegistration', e.target.value)}
                            placeholder="https://example.com/doc.pdf"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="gstCertificate">GST Certificate URL</Label>
                        <div className="flex gap-2">
                          <Input
                            id="gstCertificate"
                            value={formData.documents.gstCertificate}
                            onChange={(e) => handleChange('documents.gstCertificate', e.target.value)}
                            placeholder="https://example.com/gst.pdf"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <Button type="button" variant="outline" className="flex-1" onClick={prevStep}>
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Previous
                      </Button>
                      <Button 
                        type="submit" 
                        className="flex-1" 
                        disabled={updateMutation.isPending}
                      >
                        {updateMutation.isPending ? 'Submitting...' : 'Resubmit for Verification'}
                      </Button>
                    </div>
                  </div>
                )}
              </form>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default VerifyCompany;

