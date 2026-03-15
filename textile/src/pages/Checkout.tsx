
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { apiClient, handleApiError } from '@/utils/apiclient';
import { useAuth } from '@/hooks/use-auth';
import { useCart } from '@/context/CartContext';
import { toast } from 'sonner';
import { Trash2, ShoppingCart, CreditCard, Building2, AlertCircle, CheckCircle, User, Package } from 'lucide-react';

interface CustomerDetails {
  fullName: string;
  phone: string;
  address: string;
  city: string;
  pincode: string;
  email: string;
}

interface CompanyInfo {
  _id: string;
  companyName: string;
  gstNumber: string;
  companyAddress: string;
  status: string;
}

const Checkout = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { cart, removeFromCart, updateQuantity, clearCart } = useCart();
  
  const [customerDetails, setCustomerDetails] = useState<CustomerDetails>({
    fullName: '',
    phone: '',
    address: '',
    city: '',
    pincode: '',
    email: '',
  });
  const [step, setStep] = useState<'cart' | 'details' | 'payment'>('cart');

  // Check if user has a verified company (for wholesale)
  const { data: companyData } = useQuery({
    queryKey: ['myCompany'],
    queryFn: async () => {
      const res = await apiClient.get('/api/companies/me');
      return res.data.data as CompanyInfo;
    },
    enabled: isAuthenticated,
  });

  // Check if cart has wholesale items
  const hasWholesaleItems = cart.items.some((item: any) => item.orderType === 'wholesale');

  // Redirect non-authenticated users (only after auth is loaded)
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/auth', { state: { from: '/checkout' } });
    }
  }, [authLoading, isAuthenticated, navigate]);

  // Pre-fill customer details from user data
  useEffect(() => {
    if (user) {
      setCustomerDetails(prev => ({
        ...prev,
        fullName: `${user.firstName || ''} ${user.lastName || ''}`.trim(),
        email: user.email || '',
        phone: user.phone || '',
        address: user.address || '',
        city: user.city || '',
        pincode: user.postalCode || '',
      }));
    }
  }, [user]);

  // Check if company is verified for wholesale orders
  const isCompanyVerified = companyData?.status === 'approved';

  // If wholesale order without verified company, redirect with toast
  useEffect(() => {
    if (hasWholesaleItems && companyData && !isCompanyVerified) {
      toast.error('Verify Company Profile - Your company is not verified for wholesale orders');
      navigate('/verify-company');
    }
  }, [hasWholesaleItems, companyData, isCompanyVerified, navigate]);

  // Handle case when user tries to buy wholesale but has no company
  const handleNoCompany = () => {
    toast.error('Please register your company to place wholesale orders');
    navigate('/company-profile');
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 bg-background flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-2xl font-semibold mb-4">Please login to checkout</h2>
            <Button onClick={() => navigate('/auth')}>Login</Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // Show warning for wholesale without company
  if (hasWholesaleItems && !companyData) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 bg-background flex items-center justify-center">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-yellow-500" />
                Company Verification Required
              </CardTitle>
              <CardDescription>
                You need a verified company profile to place wholesale orders
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Please register your company and upload the required documents for verification.
              </p>
              <Button className="w-full" onClick={() => navigate('/company-profile')}>
                <Building2 className="h-4 w-4 mr-2" />
                Register Company
              </Button>
              <Button variant="outline" className="w-full" onClick={() => navigate('/')}>
                Continue Shopping
              </Button>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  // Show pending status
  if (hasWholesaleItems && companyData && !isCompanyVerified) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 bg-background flex items-center justify-center">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-yellow-500" />
                Company Under Verification
              </CardTitle>
              <CardDescription>
                Your company is pending verification
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-muted rounded-lg">
                <p className="font-medium">{companyData.companyName}</p>
                <p className="text-sm text-muted-foreground">GST: {companyData.gstNumber}</p>
                <p className="text-sm mt-2 text-yellow-600">Status: Pending Verification</p>
              </div>
              <p className="text-sm text-muted-foreground">
                Your company is currently under review. Please wait for admin approval to place wholesale orders.
              </p>
              <Button variant="outline" className="w-full" onClick={() => navigate('/')}>
                Continue Shopping
              </Button>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  const loadRazorpayScript = () => {
    return new Promise((resolve, reject) => {
      const existing = document.getElementById('razorpay-script');
      if (existing) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.id = 'razorpay-script';
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => reject(false);
      document.body.appendChild(script);
    });
  };

  const handleCheckout = async () => {
    try {
      // Determine if this is a wholesale order
      const isWholesaleOrder = hasWholesaleItems;

      // Create order on backend with customer details
      const orderRes = await apiClient.post('/api/orders', {
        items: cart.items.map((item: any) => ({
          product: item.product._id,
          quantity: item.quantity,
          price: item.price,
          customization: item.customization || undefined,
        })),
        totalAmount: cart.total,
        isWholesale: isWholesaleOrder,
        customerDetails: customerDetails,
        companyId: isWholesaleOrder ? companyData?._id : undefined,
        // Include company details for wholesale orders
        companyDetails: isWholesaleOrder ? {
          companyName: companyData?.companyName,
          gstNumber: companyData?.gstNumber,
          companyAddress: companyData?.companyAddress,
          contactPerson: customerDetails.fullName,
          phone: customerDetails.phone,
          email: customerDetails.email,
        } : undefined,
      });

      const order = orderRes.data.data;

      // For wholesale orders, redirect to manager approval instead of payment
      if (isWholesaleOrder) {
        toast.success('Order placed! It will be reviewed by the manager.');
        clearCart();
        queryClient.invalidateQueries({ queryKey: ['orders'] });
        navigate('/dashboard/orders');
        return;
      }

      // For retail orders, proceed with payment
      const payRes = await apiClient.post('/api/payment/create-order', {
        orderId: order._id,
        amount: cart.total,
        method: 'razorpay',
      });

      const { razorpayOrder } = payRes.data.data;
      await loadRazorpayScript();

      const options: any = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID || '',
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        name: 'Easwar Textile',
        description: `Order ${order._id}`,
        order_id: razorpayOrder.id,
        handler: async function (response: any) {
          await apiClient.post('/api/payment/verify', {
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_signature: response.razorpay_signature,
          });
          
          // Generate invoice automatically after successful payment
          try {
            await apiClient.post('/api/invoices/generate', { orderId: order._id });
          } catch (invoiceErr) {
            console.error('Invoice generation failed:', invoiceErr);
          }
          
          toast.success('Payment successful! Order placed. Invoice generated.');
          clearCart();
          queryClient.invalidateQueries({ queryKey: ['orders'] });
          navigate('/dashboard/orders');
        },
        prefill: {
          name: customerDetails.fullName,
          email: customerDetails.email,
          contact: customerDetails.phone,
        },
        theme: {
          color: '#3399cc',
        },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    } catch (err: any) {
      toast.error(handleApiError(err));
    }
  };

  const handleInputChange = (field: keyof CustomerDetails, value: string) => {
    setCustomerDetails(prev => ({ ...prev, [field]: value }));
  };

  const canProceedToDetails = cart.items.length > 0;

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 bg-background">
        <div className="container py-8">
          <h1 className="text-3xl font-bold mb-8">Checkout</h1>

          {/* Progress Steps */}
          <div className="flex items-center justify-center mb-8">
            <div className={`flex items-center ${step === 'cart' ? 'text-primary' : 'text-green-600'}`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${step === 'cart' ? 'bg-primary text-primary-foreground' : 'bg-green-600 text-white'}`}>
                <ShoppingCart className="h-5 w-5" />
              </div>
              <span className="ml-2 font-medium">Cart</span>
            </div>
            <div className={`w-20 h-1 mx-4 ${step !== 'cart' ? 'bg-green-600' : 'bg-muted'}`} />
            <div className={`flex items-center ${step === 'details' ? 'text-primary' : step === 'payment' ? 'text-green-600' : 'text-muted-foreground'}`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${step === 'details' ? 'bg-primary text-primary-foreground' : step === 'payment' ? 'bg-green-600 text-white' : 'bg-muted'}`}>
                <User className="h-5 w-5" />
              </div>
              <span className="ml-2 font-medium">Details</span>
            </div>
            <div className={`w-20 h-1 mx-4 ${step === 'payment' ? 'bg-green-600' : 'bg-muted'}`} />
            <div className={`flex items-center ${step === 'payment' ? 'text-primary' : 'text-muted-foreground'}`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${step === 'payment' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                <CreditCard className="h-5 w-5" />
              </div>
              <span className="ml-2 font-medium">Payment</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2">
              {step === 'cart' && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <ShoppingCart className="h-5 w-5" />
                      Cart Items ({cart.itemCount})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {cart.items.length === 0 ? (
                      <p className="text-muted-foreground">Your cart is empty.</p>
                    ) : (
                      <div className="space-y-4">
                        {cart.items.map((item: any) => (
                          <div key={item._id} className="flex gap-4 border-b pb-4 last:border-0">
                            <div className="w-20 h-20 bg-muted rounded-md overflow-hidden flex-shrink-0">
                              <img src={item.product.images?.[0] || '/placeholder.svg'} alt={item.product.name} className="w-full h-full object-cover" />
                            </div>
                            <div className="flex-1">
                              <h3 className="font-medium">{item.product.name}</h3>
                              <p className="text-sm text-muted-foreground">
                                ₹{item.price} × {item.quantity}
                                {item.orderType === 'wholesale' && <span className="ml-2 text-green-600">(Wholesale)</span>}
                              </p>
                              {item.customization && (
                                <div className="mt-2 text-xs text-muted-foreground">
                                  {item.customization.material && <span>Material: {item.customization.material}</span>}
                                  {item.customization.color && <span>, Color: {item.customization.color}</span>}
                                  {item.customization.designFileName && <span>, Design: {item.customization.designFileName}</span>}
                                </div>
                              )}
                            </div>
                            <div className="flex flex-col items-end gap-2">
                              <p className="font-semibold">₹{(item.price * item.quantity).toLocaleString()}</p>
                              <div className="flex items-center gap-2">
                                <Input type="number" value={item.quantity} min={1} className="w-16 h-8" onChange={(e) => { const qty = parseInt(e.target.value, 10) || 1; updateQuantity(item._id, qty); }} />
                                <Button variant="ghost" size="icon" onClick={() => removeFromCart(item._id)}>
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {canProceedToDetails && (
                      <Button className="w-full mt-6" onClick={() => setStep('details')}>
                        Continue to Details
                      </Button>
                    )}
                  </CardContent>
                </Card>
              )}

              {step === 'details' && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <User className="h-5 w-5" />
                      Customer Details
                    </CardTitle>
                    <CardDescription>These details will appear on your bill</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="fullName">Full Name *</Label>
                          <Input id="fullName" value={customerDetails.fullName} onChange={(e) => handleInputChange('fullName', e.target.value)} placeholder="Enter your full name" required />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="phone">Phone Number *</Label>
                          <Input id="phone" type="tel" value={customerDetails.phone} onChange={(e) => handleInputChange('phone', e.target.value)} placeholder="9876543210" required />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="email">Email Address *</Label>
                        <Input id="email" type="email" value={customerDetails.email} onChange={(e) => handleInputChange('email', e.target.value)} placeholder="you@example.com" required />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="address">Address *</Label>
                        <Input id="address" value={customerDetails.address} onChange={(e) => handleInputChange('address', e.target.value)} placeholder="Street address" required />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="city">City *</Label>
                          <Input id="city" value={customerDetails.city} onChange={(e) => handleInputChange('city', e.target.value)} placeholder="City" required />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="pincode">Pincode *</Label>
                          <Input id="pincode" value={customerDetails.pincode} onChange={(e) => handleInputChange('pincode', e.target.value)} placeholder="123456" required />
                        </div>
                      </div>

                      {/* Company Info for Wholesale */}
                      {hasWholesaleItems && companyData && (
                        <div className="mt-6 p-4 bg-muted rounded-lg">
                          <h4 className="font-medium flex items-center gap-2">
                            <Building2 className="h-4 w-4" />
                            Company Information
                          </h4>
                          <p className="text-sm mt-1">{companyData.companyName}</p>
                          <p className="text-sm text-muted-foreground">GST: {companyData.gstNumber}</p>
                          {companyData.companyAddress && <p className="text-sm text-muted-foreground">{companyData.companyAddress}</p>}
                        </div>
                      )}
                    </div>

                    <div className="flex gap-4 mt-6">
                      <Button variant="outline" className="flex-1" onClick={() => setStep('cart')}>
                        Back to Cart
                      </Button>
                      <Button className="flex-1" onClick={() => setStep('payment')} disabled={!customerDetails.fullName || !customerDetails.phone || !customerDetails.email || !customerDetails.address || !customerDetails.city || !customerDetails.pincode}>
                        Continue to Payment
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {step === 'payment' && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <CreditCard className="h-5 w-5" />
                      Payment
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {hasWholesaleItems ? (
                      <div className="text-center py-8">
                        <Package className="h-16 w-16 mx-auto mb-4 text-primary" />
                        <h3 className="text-xl font-semibold mb-2">Wholesale Order</h3>
                        <p className="text-muted-foreground mb-4">
                          Your order will be sent to the manager for approval. You will be notified once it's processed.
                        </p>
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <CreditCard className="h-16 w-16 mx-auto mb-4 text-primary" />
                        <h3 className="text-xl font-semibold mb-2">Pay with Razorpay</h3>
                        <p className="text-muted-foreground mb-4">
                          You will be redirected to Razorpay to complete your payment securely.
                        </p>
                      </div>
                    )}

                    <Separator />

                    <div className="space-y-2">
                      <h4 className="font-medium">Billing Details</h4>
                      <div className="text-sm text-muted-foreground">
                        <p>{customerDetails.fullName}</p>
                        <p>{customerDetails.email}</p>
                        <p>{customerDetails.phone}</p>
                        <p>{customerDetails.address}</p>
                        <p>{customerDetails.city} - {customerDetails.pincode}</p>
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <Button variant="outline" className="flex-1" onClick={() => setStep('details')}>
                        Back
                      </Button>
                      <Button className="flex-1" onClick={handleCheckout}>
                        {hasWholesaleItems ? 'Place Order (Pending Approval)' : `Pay ₹${cart.total.toLocaleString()}`}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Order Summary */}
            <div>
              <Card>
                <CardHeader>
                  <CardTitle>Order Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between">
                    <span>Subtotal ({cart.itemCount} items)</span>
                    <span>₹{cart.total.toLocaleString()}</span>
                  </div>
                  {hasWholesaleItems && (
                    <div className="flex justify-between text-green-600">
                      <span>Wholesale Discount</span>
                      <span>Applied</span>
                    </div>
                  )}
                  <Separator />
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total</span>
                    <span>₹{cart.total.toLocaleString()}</span>
                  </div>
                  {hasWholesaleItems && (
                    <p className="text-xs text-muted-foreground text-center">
                      Wholesale order requires manager approval
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Checkout;

