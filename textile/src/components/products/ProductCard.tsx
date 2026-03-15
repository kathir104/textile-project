import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Heart, ShoppingCart, Star, Sparkles, Zap } from 'lucide-react';
import type { Product } from '@/pages/Products';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, handleApiError } from '@/utils/apiclient';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/use-auth';
import { useCart } from '@/context/CartContext';

interface ProductCardProps {
  product: Product;
  viewMode?: 'grid' | 'list';
}

// Product type labels
const productTypeLabels: Record<string, string> = {
  lungi: 'Lungi',
  cotton: 'Cotton',
  gadaa: 'Gadaa',
};

const ProductCard = ({ product, viewMode = 'grid' }: ProductCardProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const { addToCart } = useCart();
  const queryClient = useQueryClient();
  
  const [isLiked, setIsLiked] = useState(false);

  // API like mutation
  const likeMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post(`/api/likes/${product._id}/like`);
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

  // Handle like click - require authentication
  const handleLike = () => {
    if (!isAuthenticated) {
      navigate('/auth', { state: { from: location.pathname } });
      return;
    }
    likeMutation.mutate();
  };

  // Handle add to cart
  const handleAddToCart = () => {
    if (!isAuthenticated) {
      navigate('/auth', { state: { from: location.pathname } });
      return;
    }
    addToCart(product._id, 1, product.price);
  };

  // Handle buy now
  const handleBuyNow = () => {
    if (!isAuthenticated) {
      navigate('/auth', {
        state: {
          from: '/checkout',
          pendingBuy: {
            productId: product._id,
            quantity: 1,
            price: product.price,
          },
        },
      });
      return;
    }
    addToCart(product._id, 1, product.price);
    navigate('/checkout');
  };

  // Determine stock status
  const stockStatus = product.stock > 0 
    ? product.stock > 10 
      ? 'In Stock' 
      : `Only ${product.stock} left`
    : 'Out of Stock';

  const isOutOfStock = product.stock === 0;
  
  // Get product type badge
  const productTypeBadge = productTypeLabels[product.productType];

  // List View
  if (viewMode === 'list') {
    return (
      <Card className="overflow-hidden hover:shadow-lg transition-shadow">
        <CardContent className="p-0">
          <div className="flex flex-col sm:flex-row">
            <div className="relative w-full sm:w-48 h-48 flex-shrink-0">
              <div className="relative">
                <img
                  src={
                    product.images && product.images.length > 0
                      ? product.images[0]
                      : '/placeholder.svg'
                  }
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
                {product.images && product.images.length > 1 && (
                  <Badge className="absolute top-2 right-2">{product.images.length} imgs</Badge>
                )}
              </div>

              {isOutOfStock && (
                <Badge className="absolute top-2 left-2 bg-destructive">
                  Out of Stock
                </Badge>
              )}
            </div>
            <div className="flex-1 p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-semibold text-foreground text-lg">
                      {product.name}
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="flex items-center gap-1">
                        <Star className="h-4 w-4 fill-primary text-primary" />
                        <span className="text-sm font-medium">{product.rating}</span>
                      </div>
                      <span className="text-sm text-muted-foreground">
                        ({product.reviews} reviews)
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      {stockStatus}
                    </p>
                  </div>
                  <Button
                    variant={isLiked ? 'default' : 'ghost'}
                    size="icon"
                    onClick={handleLike}
                  >
                    <Heart className={`h-5 w-5 ${isLiked ? 'fill-current' : ''}`} />
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2 mt-3">
                  <Badge variant="outline" className="text-xs">
                    {productTypeBadge}
                  </Badge>
                  {product.productType === 'cotton' && product.allowCustomDesign && (
                    <Badge variant="outline" className="text-xs">
                      <Sparkles className="h-3 w-3 mr-1" />
                      Custom Design
                    </Badge>
                  )}
                </div>
              </div>
              <div className="flex items-end justify-between mt-4">
                <div>
                  <span className="text-2xl font-bold text-foreground">
                    ₹{product.price.toLocaleString()} / {product.productType === 'lungi' ? 'piece' : 'm'}
                  </span>

                </div>
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    onClick={handleAddToCart}
                    disabled={isOutOfStock}
                  >
                    <ShoppingCart className="h-4 w-4 mr-2" />
                    Add to Cart
                  </Button>
                  <Button 
                    onClick={handleBuyNow}
                    disabled={isOutOfStock}
                  >
                    <Zap className="h-4 w-4 mr-2" />
                    Buy Now
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Grid View
  return (
    <Card className="group overflow-hidden hover:shadow-lg transition-shadow">
      <CardContent className="p-0">
        <div className="relative">
          <Link to={`/products/${product._id}`}>
            <div className="aspect-square overflow-hidden">
              <div className="relative">
                <img
                  src={
                    product.images && product.images.length > 0
                      ? product.images[0]
                      : '/placeholder.svg'
                  }
                  alt={product.name}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                {product.images && product.images.length > 1 && (
                  <Badge className="absolute top-3 right-3">{product.images.length} imgs</Badge>
                )}
              </div>

            </div>
          </Link>
          {isOutOfStock && (
            <Badge className="absolute top-3 left-3 bg-destructive">
              Out of Stock
            </Badge>
          )}
          <Button
            variant={isLiked ? 'default' : 'secondary'}
            size="icon"
            className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={handleLike}
          >
            <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
          </Button>
          <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-foreground/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="flex gap-2">
              <Button 
                className="flex-1" 
                size="sm" 
                onClick={handleAddToCart}
                disabled={isOutOfStock}
              >
                <ShoppingCart className="h-4 w-4 mr-1" />
                Add
              </Button>
              <Button 
                className="flex-1" 
                size="sm" 
                variant="secondary"
                onClick={handleBuyNow}
                disabled={isOutOfStock}
              >
                <Zap className="h-4 w-4 mr-1" />
                Buy
              </Button>
            </div>
          </div>
        </div>
        <div className="p-4">
          <div className="flex flex-wrap gap-1.5 mb-2">
            <Badge variant="outline" className="text-xs">
              {productTypeBadge}
            </Badge>
            {product.productType === 'cotton' && product.allowCustomDesign && (
              <Badge variant="outline" className="text-xs">
                <Sparkles className="h-3 w-3 mr-1" />
                Custom
              </Badge>
            )}
          </div>
          <Link to={`/products/${product._id}`}>
            <h3 className="font-medium text-foreground line-clamp-2 min-h-[2.5rem] hover:text-primary">
              {product.name}
            </h3>
          </Link>
          <div className="flex items-center gap-1 mt-2">
            <Star className="h-4 w-4 fill-primary text-primary" />
            <span className="text-sm font-medium">{product.rating}</span>
            <span className="text-xs text-muted-foreground">
              ({product.reviews})
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {stockStatus}
          </p>
          <div className="mt-3">
            <span className="text-xl font-bold text-foreground">
              ₹{product.price.toLocaleString()} / {product.productType === 'lungi' ? 'piece' : 'm'}
            </span>
          </div>
        </div>

      </CardContent>
    </Card>
  );
};

export default ProductCard;

