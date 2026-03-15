import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { useAuth } from "@/hooks/use-auth";
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/utils/apiclient';
import { Link } from 'react-router-dom';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Heart, ShoppingCart, Package, ArrowRight } from 'lucide-react';

interface Product {
  _id: string;
  name: string;
  price: number;
  images?: string[];
  category?: string;
}

interface CartItem {
  _id: string;
  product?: Product;
  quantity: number;
  price: number;
}

interface CartData {
  items: CartItem[];
  total: number;
}

interface Order {
  _id: string;
  orderNumber?: string;
  items?: CartItem[];
  totalAmount: number;
  status?: string;
  createdAt?: string;
}

const UserDashboard = () => {
  const { user } = useAuth();
  
  const { data: likes = [] } = useQuery<Product[]>({
    queryKey: ['likes'],
    queryFn: async () => {
      const res = await apiClient.get('/api/likes/user');
      return res.data.data || [];
    },
  });
  
  const { data: cart = { items: [], total: 0 } } = useQuery<CartData>({
    queryKey: ['cart'],
    queryFn: async () => {
      const res = await apiClient.get('/api/cart');
      return res.data.data || { items: [], total: 0 };
    },
  });
  
  const { data: orders = [] } = useQuery<Order[]>({
    queryKey: ['orders'],
    queryFn: async () => {
      const res = await apiClient.get('/api/orders/user');
      return res.data.data || [];
    },
  });

  return (
    <DashboardLayout role="user">
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Welcome, {user?.firstName}!</h1>
          <p className="text-muted-foreground">
            This is your personal dashboard. Use the links on the left to navigate.
          </p>
        </div>

        {/* Quick Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link to="/dashboard/likes" className="block">
            <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Liked Items</p>
                    <p className="text-3xl font-bold">{likes.length}</p>
                  </div>
                  <div className="h-12 w-12 bg-red-100 rounded-full flex items-center justify-center">
                    <Heart className="h-6 w-6 text-red-500" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
          
          <Link to="/cart" className="block">
            <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Cart Items</p>
                    <p className="text-3xl font-bold">{cart.items.length}</p>
                  </div>
                  <div className="h-12 w-12 bg-blue-100 rounded-full flex items-center justify-center">
                    <ShoppingCart className="h-6 w-6 text-blue-500" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
          
          <Link to="/dashboard/orders" className="block">
            <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Orders</p>
                    <p className="text-3xl font-bold">{orders.length}</p>
                  </div>
                  <div className="h-12 w-12 bg-green-100 rounded-full flex items-center justify-center">
                    <Package className="h-6 w-6 text-green-500" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>

        {/* Recent Likes Section */}
        {likes.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">Recent Liked Products</h2>
              <Button variant="ghost" asChild>
                <Link to="/dashboard/likes">
                  View All <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {likes.slice(0, 4).map((product) => (
                <Link key={product._id} to={`/products/${product._id}`}>
                  <Card className="overflow-hidden hover:shadow-md transition-shadow">
                    <div className="aspect-square overflow-hidden">
                      <img 
                        src={product.images?.[0] || '/placeholder.svg'} 
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <CardContent className="p-3">
                      <p className="font-medium text-sm line-clamp-2">{product.name}</p>
                      <p className="text-sm font-bold mt-1">₹{product.price?.toLocaleString()}</p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Cart Items Section */}
        {cart.items.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">Your Cart ({cart.items.length} items)</h2>
              <Button variant="ghost" asChild>
                <Link to="/cart">
                  View Cart <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
            <div className="space-y-3">
              {cart.items.slice(0, 3).map((item) => (
                <Card key={item._id} className="p-4">
                  <div className="flex gap-4">
                    <div className="w-16 h-16 flex-shrink-0 rounded overflow-hidden border">
                      <img 
                        src={item.product?.images?.[0] || '/placeholder.svg'} 
                        alt={item.product?.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{item.product?.name || 'Product'}</p>
                      <p className="text-sm text-muted-foreground">
                        ₹{item.price} × {item.quantity}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">₹{(item.price * item.quantity).toLocaleString()}</p>
                    </div>
                  </div>
                </Card>
              ))}
              {cart.items.length > 3 && (
                <p className="text-sm text-muted-foreground text-center">
                  +{cart.items.length - 3} more items in cart
                </p>
              )}
            </div>
            <div className="text-right">
              <p className="text-lg font-bold">Total: ₹{cart.total?.toLocaleString()}</p>
            </div>
          </div>
        )}

        {/* Recent Orders Section */}
        {orders.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">Recent Orders</h2>
              <Button variant="ghost" asChild>
                <Link to="/dashboard/orders">
                  View All <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
            <div className="space-y-3">
              {orders.slice(0, 3).map((order) => (
                <Card key={order._id} className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Order #{order.orderNumber || order._id.slice(-6)}</p>
                      <p className="text-sm text-muted-foreground">
                        {order.items?.length || 0} items • {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : 'N/A'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">₹{order.totalAmount?.toLocaleString()}</p>
                      <span className={`text-xs px-2 py-1 rounded ${
                        order.status === 'delivered' ? 'bg-green-100 text-green-800' :
                        order.status === 'shipped' ? 'bg-blue-100 text-blue-800' :
                        order.status === 'processing' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {order.status || 'Processing'}
                      </span>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {likes.length === 0 && cart.items.length === 0 && orders.length === 0 && (
          <div className="text-center py-12">
            <p className="text-lg text-muted-foreground mb-4">You haven't added any items yet.</p>
            <Button asChild>
              <Link to="/products">Browse Products</Link>
            </Button>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default UserDashboard;

