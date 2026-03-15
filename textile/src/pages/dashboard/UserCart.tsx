import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { apiClient, handleApiError } from '@/utils/apiclient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';
import { ShoppingCart, Trash2, Plus, Minus } from 'lucide-react';

interface CartProduct {
  _id: string;
  product: {
    _id: string;
    name: string;
    images?: string[];
    price: number;
    category?: string;
    customizable?: boolean;
  };
  quantity: number;
  price: number;
  orderType?: 'retail' | 'wholesale';
  customization?: {
    pattern?: string;
    color?: string;
    fabric?: string;
    size?: string;
  };
}

const fetchCart = async () => {
  const res = await apiClient.get('/api/cart');
  return res.data.data as { items: CartProduct[]; total: number };
};

const UserCart = () => {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['cart'],
    queryFn: fetchCart,
  });

  const removeMutation = useMutation({
    mutationFn: async (itemId: string) => {
      const res = await apiClient.delete(`/api/cart/${itemId}`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      toast.success('Removed from cart');
    },
    onError: (err: any) => {
      toast.error(handleApiError(err));
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ productId, quantity, price }: { productId: string; quantity: number; price: number }) => {
      const res = await apiClient.post('/api/cart/add', { productId, quantity, price });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
    onError: (err: any) => {
      toast.error(handleApiError(err));
    },
  });

  const cartItems = data?.items || [];
  const cartTotal = data?.total || 0;

  return (
    <DashboardLayout role="user">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold">Shopping Cart</h2>
          {cartItems.length > 0 && (
            <span className="text-muted-foreground">
              {cartItems.length} item{cartItems.length !== 1 ? 's' : ''}
            </span>
          )}
        </div>

        {isLoading && (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading cart...</p>
          </div>
        )}

        {!isLoading && cartItems.length === 0 && (
          <div className="text-center py-12">
            <ShoppingCart className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
            <p className="text-muted-foreground text-lg">Your cart is empty.</p>
            <p className="text-sm text-muted-foreground mt-2">Add products to your cart to see them here.</p>
            <Button asChild className="mt-4">
              <Link to="/products">Browse Products</Link>
            </Button>
          </div>
        )}

        {cartItems.length > 0 && (
          <>
            {/* Cart Items Grid - Similar to Likes page */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {cartItems.map((item: CartProduct) => (
                <Card key={item._id} className="overflow-hidden hover:shadow-lg transition-shadow">
                  <Link to={`/products/${item.product._id}`}>
                    <div className="aspect-square overflow-hidden">
                      <img 
                        src={item.product.images?.[0] || '/placeholder.svg'} 
                        alt={item.product.name}
                        className="w-full h-full object-cover transition-transform hover:scale-105"
                      />
                    </div>
                  </Link>
                  <CardContent className="p-4">
                    <Link to={`/products/${item.product._id}`}>
                      <h3 className="font-medium line-clamp-2 hover:text-primary">
                        {item.product.name}
                      </h3>
                    </Link>
                    
                    <p className="text-lg font-bold mt-2">
                      ₹{item.price?.toLocaleString()} × {item.quantity}
                    </p>
                    
                    {item.orderType && (
                      <span className={`inline-block text-xs px-2 py-0.5 rounded mt-1 ${
                        item.orderType === 'wholesale' 
                          ? 'bg-purple-100 text-purple-800' 
                          : 'bg-blue-100 text-blue-800'
                      }`}>
                        {item.orderType === 'wholesale' ? 'Wholesale' : 'Retail'}
                      </span>
                    )}

                    {item.product.category && (
                      <p className="text-xs text-muted-foreground capitalize mt-1">
                        {item.product.category}
                      </p>
                    )}

                    {/* Quantity Controls */}
                    <div className="flex items-center justify-between gap-2 mt-4">
                      <div className="flex items-center border rounded">
                        <Button 
                          size="sm" 
                          variant="ghost"
                          disabled={item.quantity <= (item.orderType === 'wholesale' ? 10 : 1)}
                          onClick={() => updateMutation.mutate({ 
                            productId: item.product._id, 
                            quantity: item.quantity - 1, 
                            price: item.price 
                          })}
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="px-3 text-sm">{item.quantity}</span>
                        <Button 
                          size="sm" 
                          variant="ghost"
                          onClick={() => updateMutation.mutate({ 
                            productId: item.product._id, 
                            quantity: item.quantity + 1, 
                            price: item.price 
                          })}
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>
                      <Button 
                        size="sm" 
                        variant="destructive"
                        onClick={() => removeMutation.mutate(item._id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="mt-2 text-sm font-semibold">
                      Subtotal: ₹{(item.price * item.quantity).toLocaleString()}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Cart Summary */}
            <div className="border-t pt-6 mt-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <p className="text-lg font-semibold">Total: ₹{cartTotal.toLocaleString()}</p>
                  <p className="text-sm text-muted-foreground">Proceed to checkout to complete your order</p>
                </div>
                <div className="flex gap-2">
                  <Button 
                    variant="outline"
                    onClick={() => {
                      cartItems.forEach((item: CartProduct) => removeMutation.mutate(item._id));
                    }}
                  >
                    Clear Cart
                  </Button>
                  <Button asChild>
                    <Link to="/checkout">Proceed to Checkout</Link>
                  </Button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default UserCart;
