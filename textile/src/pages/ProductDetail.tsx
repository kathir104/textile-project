import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, handleApiError } from '@/utils/apiclient';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/use-auth';
import { useCart } from '@/context/CartContext';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Heart, ShoppingCart, Star, ChevronLeft, Upload, Zap, Check } from 'lucide-react';
import type { Product, ProductVariant } from './Products';

// Customization type
interface ProductCustomization {
  material?: string;
  color?: string;
  quantity: number;
  designFile?: File | null;
  designFileName?: string;
}

// Cotton material labels
const cottonMaterialLabels: Record<string, string> = {
  pure_cotton: 'Pure Cotton',
  organic_cotton: 'Organic Cotton',
  blended_cotton: 'Blended Cotton',
  cotton_polyester: 'Cotton-Polyester',
  khadi: 'Khadi',
};

const getProduct = async (id: string): Promise<Product> => {
  const res = await apiClient.get(`/api/products/${id}`);
  return res.data.data as Product;
};

const ProductDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const { addToCart } = useCart();
  const queryClient = useQueryClient();

  const [isLiked, setIsLiked] = useState(false);
  const [orderType, setOrderType] = useState<'retail' | 'wholesale'>('retail');
  const [customization, setCustomization] = useState<ProductCustomization>({
    material: '',
    color: '',
    quantity: 1,
    designFile: null,
    designFileName: '',
  });
  const [showCustomization, setShowCustomization] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string>('');
  
  // Selected variant state
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);


  // Fetch product data
  const { data: product, isLoading, error } = useQuery({
    queryKey: ['product', id],
    queryFn: () => getProduct(id!),
    enabled: !!id,
  });

  // Set default material when product loads
  useEffect(() => {
    if (product?.productType === 'cotton' && product.cottonMaterial) {
      setCustomization(prev => ({ ...prev, material: product.cottonMaterial }));
    }
  }, [product]);

  // Set default variant when product loads
  useEffect(() => {
    if (product && product.hasVariants && product.variants && product.variants.length > 0) {
      setSelectedVariant(product.variants[0]);
    }
  }, [product]);

  // Update selected image whenever product or variant images change
  useEffect(() => {
    const images = getCurrentImages();
    if (images && images.length > 0) {
      setSelectedImage(images[0]);
    } else {
      setSelectedImage('');
    }
  }, [product, selectedVariant]);

  // Like mutation
  const likeMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post(`/api/likes/${id}/like`);
      return res.data;
    },
    onSuccess: (data) => {
      if (data.message === 'Product liked') {
        setIsLiked(true);
        toast.success('Product liked');
      } else {
        setIsLiked(false);
        toast.success('Product unliked');
      }
      queryClient.invalidateQueries({ queryKey: ['likes'] });
    },
    onError: (err: Error) => {
      toast.error(handleApiError(err));
    },
  });

  // Handle like click
  const handleLike = () => {
    if (!isAuthenticated) {
      navigate('/auth', { state: { from: location.pathname } });
      return;
    }
    likeMutation.mutate();
  };

  // Handle file upload
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const allowedTypes = ['image/png', 'image/jpeg', 'application/pdf'];
      if (!allowedTypes.includes(file.type)) {
        toast.error('Please upload a PNG, JPG, or PDF file');
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast.error('File size must be less than 10MB');
        return;
      }
      setCustomization(prev => ({
        ...prev,
        designFile: file,
        designFileName: file.name,
      }));
    }
  };

  // Handle variant selection
  const handleVariantSelect = (variant: ProductVariant) => {
    setSelectedVariant(variant);
  };

  // Calculate price based on selected variant or product
  const calculatePrice = () => {
    if (!product) return 0;
    
    // If variant selected, use variant price
    if (selectedVariant) {
      return selectedVariant.price * customization.quantity;
    }
    
    if (orderType === 'wholesale' && product.wholesalePrice) {
      return product.wholesalePrice * customization.quantity;
    }
    return product.price * customization.quantity;
  };

  // Get current stock (variant or product)
  const getCurrentStock = () => {
    if (selectedVariant) {
      return selectedVariant.stock;
    }
    return product?.stock || 0;
  };

  // Get current images (variant or product)
  const getCurrentImages = () => {
    if (selectedVariant && selectedVariant.images && selectedVariant.images.length > 0) {
      return selectedVariant.images;
    }
    return product?.images || [];
  };

  // Handle add to cart
  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      navigate('/auth', { state: { from: location.pathname } });
      return;
    }
    
    if (!product) return;

    // Get price - variant price takes priority
    const price = selectedVariant ? selectedVariant.price : (orderType === 'wholesale' && product.wholesalePrice ? product.wholesalePrice : product.price);

    const customizationData = {
      orderType,
      customization: {
        material: customization.material,
        color: selectedVariant?.color || customization.color,
        designFileName: customization.designFileName,
      },
      variantId: selectedVariant?._id,
      variantColor: selectedVariant?.color,
      variantColorCode: selectedVariant?.colorCode,
    };

    await addToCart(product._id, customization.quantity, price, customizationData);
    
    if (customization.designFile) {
      toast.success('Design file will be attached to your order');
    }
  };

  // Handle buy now - go directly to checkout
  const handleBuyNow = async () => {
    if (!isAuthenticated) {
      // remember the item details so we can add after login
      navigate('/auth', {
        state: {
          from: '/checkout',
          pendingBuy: {
            productId: product?._id,
            quantity: customization.quantity,
            price: selectedVariant ? selectedVariant.price : (orderType === 'wholesale' && product.wholesalePrice ? product.wholesalePrice : product?.price),
            customizationData: {
              orderType,
              customization: {
                material: customization.material,
                color: selectedVariant?.color || customization.color,
                designFileName: customization.designFileName,
              },
              variantId: selectedVariant?._id,
              variantColor: selectedVariant?.color,
              variantColorCode: selectedVariant?.colorCode,
            },
          },
        },
      });
      return;
    }
    
    if (!product) return;

    // Get price - variant price takes priority
    const price = selectedVariant ? selectedVariant.price : (orderType === 'wholesale' && product.wholesalePrice ? product.wholesalePrice : product.price);

    const customizationData = {
      orderType,
      customization: {
        material: customization.material,
        color: selectedVariant?.color || customization.color,
        designFileName: customization.designFileName,
      },
      variantId: selectedVariant?._id,
      variantColor: selectedVariant?.color,
      variantColorCode: selectedVariant?.colorCode,
    };

    await addToCart(product._id, customization.quantity, price, customizationData);
    
    if (customization.designFile) {
      toast.success('Design file will be attached to your order');
    }
    
    // Navigate to checkout instead of cart
    navigate('/checkout');
  };

  // Update quantity
  const handleQuantityChange = (value: number) => {
    const minQty = orderType === 'wholesale' ? 10 : 1;
    const qty = Math.max(minQty, value);
    setCustomization(prev => ({ ...prev, quantity: qty }));
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="animate-pulse">Loading...</div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 flex flex-col items-center justify-center">
          <p className="text-lg text-muted-foreground">Product not found</p>
          <Button asChild className="mt-4">
            <Link to="/products">Back to Products</Link>
          </Button>
        </main>
        <Footer />
      </div>
    );
  }

  const stock = getCurrentStock();
  const stockStatus = stock > 0 
    ? stock > 10 
      ? 'In Stock' 
      : `Only ${stock} left`
    : 'Out of Stock';

  const isOutOfStock = stock === 0;
  const isLungi = product.productType === 'lungi';
  const isCotton = product.productType === 'cotton';
  const isGadaa = product.productType === 'gadaa';
  const hasVariants = product.hasVariants && product.variants && product.variants.length > 0;

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 bg-background">
        <div className="container py-8">
          <Button variant="ghost" className="mb-6" onClick={() => navigate(-1)}>
            <ChevronLeft className="h-4 w-4 mr-2" />
            Back to Products
          </Button>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Product Images */}
            <div className="space-y-4">
              <div className="aspect-square overflow-hidden rounded-lg border border-border">
                <img
                  src={selectedImage || '/placeholder.svg'}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />

              </div>
              {getCurrentImages().length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {getCurrentImages().map((img) => (
                    <img
                      key={img}
                      src={img}
                      onClick={() => setSelectedImage(img)}
                      className={`flex-shrink-0 w-20 h-20 rounded-lg border-2 overflow-hidden cursor-pointer transition-all ${
                        img === selectedImage 
                          ? 'border-primary ring-2 ring-primary/50' 
                          : 'border-border hover:border-primary'
                      }`}
                      alt={`${product.name} thumbnail`}
                    />
                  ))}
                </div>
              )}

            </div>

            {/* Product Details */}
            <div className="space-y-6">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Badge variant="outline">
                    {isLungi && 'Lungi'}
                    {isCotton && 'Cotton Material'}
                    {isGadaa && 'Gadaa'}
                  </Badge>
                  {isCotton && product.allowCustomDesign && (
                    <Badge variant="secondary">Custom Design Available</Badge>
                  )}
                  {hasVariants && (
                    <Badge variant="secondary">Multiple Colors</Badge>
                  )}
                  {isOutOfStock && <Badge variant="destructive">Out of Stock</Badge>}
                </div>
                <h1 className="font-serif text-3xl md:text-4xl font-bold text-foreground">
                  {product.name}
                </h1>
                <div className="flex items-center gap-4 mt-2">
                  <div className="flex items-center gap-1">
                    <Star className="h-5 w-5 fill-primary text-primary" />
                    <span className="font-medium">{product.rating}</span>
                  </div>
                  <span className="text-muted-foreground">({product.reviews} reviews)</span>
                  <span className="text-muted-foreground">•</span>
                  <span className="text-muted-foreground">{stockStatus}</span>
                </div>
              </div>

              <div className="flex items-baseline gap-4">
                <span className="text-3xl font-bold text-foreground">
                  ₹{selectedVariant ? selectedVariant.price.toLocaleString() : product.price.toLocaleString()} / {product.productType === 'lungi' ? 'piece' : 'm'}
                </span>

                {isLungi && product.wholesalePrice && (
                  <span className="text-lg text-muted-foreground">
                    Wholesale: ₹{product.wholesalePrice.toLocaleString()}
                  </span>
                )}
              </div>

              {product.description && <p className="text-muted-foreground">{product.description}</p>}

              <Separator />

              {/* VARIANT SELECTION - Color Options */}
              {hasVariants && (
                <>
                  <div>
                    <Label className="text-base font-semibold">Select Color</Label>
                    <div className="mt-3 flex flex-wrap gap-3">
                      {product.variants?.map((variant) => (
                        <button
                          key={variant._id}
                          onClick={() => handleVariantSelect(variant)}
                          className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-all ${
                            selectedVariant?._id === variant._id
                              ? 'border-primary bg-primary/10 ring-2 ring-primary'
                              : 'border-border hover:border-primary/50'
                          }`}
                        >
                          {variant.colorCode && (
                            <span 
                              className="w-4 h-4 rounded-full border border-gray-300" 
                              style={{ backgroundColor: variant.colorCode }}
                            />
                          )}
                          <span className="text-sm font-medium">{variant.color}</span>
                          {selectedVariant?._id === variant._id && (
                            <Check className="h-4 w-4 text-primary" />
                          )}
                        </button>
                      ))}
                    </div>
                    {selectedVariant && (
                      <p className="text-sm text-muted-foreground mt-2">
                        {selectedVariant.stock > 0 
                          ? `${selectedVariant.stock} pieces available in ${selectedVariant.color}`
                          : `${selectedVariant.color} is out of stock`
                        }
                      </p>
                    )}
                  </div>
                  <Separator />
                </>
              )}

              {/* LUNGIS: Retail/Wholesale Selection */}
              {isLungi && (
                <>
                  <div>
                    <Label className="text-base font-semibold">Order Type</Label>
                    <div className="flex gap-4 mt-3">
                      <Card 
                        className={`flex-1 cursor-pointer transition-all ${orderType === 'retail' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}`}
                        onClick={() => setOrderType('retail')}
                      >
                        <CardContent className="p-4">
                          <div className="font-medium">Retail</div>
                          <div className="text-sm text-muted-foreground">Single piece orders</div>
                        </CardContent>
                      </Card>
                      <Card 
                        className={`flex-1 cursor-pointer transition-all ${orderType === 'wholesale' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}`}
                        onClick={() => { setOrderType('wholesale'); if (customization.quantity < 10) setCustomization(prev => ({ ...prev, quantity: 10 })); }}
                      >
                        <CardContent className="p-4">
                          <div className="font-medium">Wholesale</div>
                          <div className="text-sm text-muted-foreground">Bulk orders (min. 10)</div>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                  <Separator />
                </>
              )}

              {/* COTTON: Material, Colors, Optional Design */}
              {isCotton && (
                <>
                  <div>
                    <Label className="text-base font-semibold">Material Type</Label>
                    <Select value={customization.material || product.cottonMaterial || 'pure_cotton'} onValueChange={(value) => setCustomization(prev => ({ ...prev, material: value }))}>
                      <SelectTrigger className="mt-2">
                        <SelectValue placeholder="Select material type" />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(cottonMaterialLabels).map(([key, label]) => (
                          <SelectItem key={key} value={key}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {product.availableColors && product.availableColors.length > 0 && (
                    <div>
                      <Label className="text-base font-semibold">Available Colors</Label>
                      <Select value={customization.color} onValueChange={(value) => setCustomization(prev => ({ ...prev, color: value }))}>
                        <SelectTrigger className="mt-2">
                          <SelectValue placeholder="Select a color" />
                        </SelectTrigger>
                        <SelectContent>
                          {product.availableColors.map((color) => (
                            <SelectItem key={color} value={color}>{color}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {product.allowCustomDesign && (
                    <>
                      <Separator />
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <input type="checkbox" id="enableCustomization" checked={showCustomization} onChange={(e) => setShowCustomization(e.target.checked)} className="w-4 h-4" />
                          <Label htmlFor="enableCustomization" className="cursor-pointer">I want to upload my own design</Label>
                        </div>
                        {showCustomization && (
                          <div className="mt-4">
                            <Label className="text-base font-semibold">Upload Your Design</Label>
                            <div className="mt-2">
                              <div className="flex items-center gap-4">
                                <Label htmlFor="design-upload" className="flex items-center gap-2 cursor-pointer px-4 py-2 border border-dashed border-border rounded-lg hover:border-primary transition-colors">
                                  <Upload className="h-4 w-4" />
                                  <span>Choose File (PNG/JPG/PDF)</span>
                                </Label>
                                <Input id="design-upload" type="file" accept=".png,.jpg,.jpeg,.pdf" className="hidden" onChange={handleFileChange} />
                                {customization.designFileName && <span className="text-sm text-muted-foreground">{customization.designFileName}</span>}
                              </div>
                              <p className="text-xs text-muted-foreground mt-2">Maximum file size: 10MB</p>
                            </div>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                  <Separator />
                </>
              )}

              {/* GADA: Fixed price, no customization */}
              {isGadaa && (
                <>
                  <div className="bg-muted/50 p-4 rounded-lg">
                    <p className="text-muted-foreground">This is a fixed-price product with no customization options available.</p>
                  </div>
                  <Separator />
                </>
              )}

              {/* Quantity */}
              <div>
                <Label className="text-base font-semibold">Quantity</Label>
                <div className="flex items-center gap-4 mt-3">
                  <div className="flex items-center border border-border rounded-md">
                    <Button variant="ghost" size="icon" onClick={() => handleQuantityChange(customization.quantity - 1)} disabled={customization.quantity <= (orderType === 'wholesale' ? 10 : 1)}>-</Button>
                    <Input type="number" value={customization.quantity} onChange={(e) => handleQuantityChange(parseInt(e.target.value) || 1)} className="w-16 text-center border-0" min={orderType === 'wholesale' ? 10 : 1} />
                    <Button variant="ghost" size="icon" onClick={() => handleQuantityChange(customization.quantity + 1)}>+</Button>
                  </div>
                  {isLungi && orderType === 'wholesale' && <span className="text-sm text-muted-foreground">Min. order: 10 pieces</span>}
                </div>
              </div>

              {/* Total Price */}
              <div className="bg-muted/50 p-4 rounded-lg">
                <div className="flex justify-between items-center">
                  <span className="font-medium">Total Price:</span>
                  <span className="text-2xl font-bold">₹{calculatePrice().toLocaleString()}</span>
                </div>
                {isLungi && orderType === 'wholesale' && customization.quantity >= 10 && (
                  <p className="text-sm text-green-600 mt-1">Wholesale pricing applied!</p>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4">
                <Button variant="outline" size="lg" className="flex-1" onClick={handleLike}>
                  <Heart className={`h-5 w-5 mr-2 ${isLiked ? 'fill-current text-red-500' : ''}`} />
                  {isLiked ? 'Liked' : 'Like'}
                </Button>
                <Button variant="outline" size="lg" className="flex-1" onClick={handleAddToCart} disabled={isOutOfStock}>
                  <ShoppingCart className="h-5 w-5 mr-2" />
                  Add to Cart
                </Button>
                <Button size="lg" className="flex-1" onClick={handleBuyNow} disabled={isOutOfStock}>
                  <Zap className="h-5 w-5 mr-2" />
                  Buy Now
                </Button>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default ProductDetail;

