
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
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
import { Building2, Upload, ArrowLeft, ArrowRight, CheckCircle } from 'lucide-react';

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

const CompanyProfile = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [formData, setFormData] = useState<CompanyFormData>(defaultFormData);
  const [step, setStep] = useState(1);

  // Check if user already has a company
  const { data: companyData } = useQuery({
    queryKey: ['myCompany'],
    queryFn: async () => {
      const res = await apiClient.get('/api/companies/me');
      return res.data.data;
    },
    enabled: isAuthenticated,
  });

  // Redirect if already has a company
  if (companyData) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-500" />
                Company Registered
              </CardTitle>
              <CardDescription>Your company is already registered</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-muted rounded-lg">
                <p className="font-medium">{companyData.companyName}</p>
                <p className="text-sm text-muted-foreground">GST: {companyData.gstNumber}</p>
                <p className="text-sm mt-2">
                  Status: <span className={`font-medium ${companyData.status === 'approved' ? 'text-green-600' : companyData.status === 'rejected' ? 'text-red-600' : 'text-yellow-600'}`}>
                    {companyData.status === 'approved' ? 'Verified' : companyData.status === 'rejected' ? 'Rejected' : 'Pending Verification'}
                  </span>
                </p>
              </div>
              <Button className="w-full" onClick={() => navigate('/')}>
                Go to Home
              </Button>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  const registerMutation = useMutation({
    mutationFn: async (data: CompanyFormData) => {
      const res = await apiClient.post('/api/companies', data);
      return res.data;
    },
    onSuccess: () => {
      toast.success('Company registered successfully! Pending verification.');
      navigate('/');
    },
    onError: (err: any) => {
      toast.error(handleApiError(err));
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    registerMutation.mutate(formData);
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

  const nextStep = () => setStep(prev => prev + 1);
  const prevStep = () => setStep(prev => prev - 1);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 bg-background py-12 px-4">
        <div className="max-w-2xl mx-auto">
          <Button variant="ghost" className="mb-6" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-6 w-6" />
                Company Profile Registration
              </CardTitle>
              <CardDescription>
                Register your company to access wholesale pricing
              </CardDescription>
            </CardHeader>
            <CardContent>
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
                        Please upload the required documents for verification. You can provide URLs to your documents.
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
                      <Button type="submit" className="flex-1" disabled={registerMutation.isPending}>
                        {registerMutation.isPending ? 'Submitting...' : 'Submit for Verification'}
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

export default CompanyProfile;

