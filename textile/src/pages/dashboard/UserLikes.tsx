import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { apiClient, handleApiError } from '@/utils/apiclient';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';
import { ShoppingCart, Trash2 } from 'lucide-react';

interface LikedProduct {
  _id: string;
  name: string;
  price: number;
  images?: string[];
  category?: string;
}

const fetchLikes = async (): Promise<LikedProduct[]> => {
  const res = await apiClient.get('/api/likes/user');
  return res.data.data as LikedProduct[];
};

const toggleLike = async (productId: string) => {
  const res = await apiClient.post(`/api/likes/${productId}/like`);
  return res.data;
};

const UserLikes = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: likes = [], isLoading } = useQuery<LikedProduct[]>({
    queryKey: ['likes'],
    queryFn: fetchLikes,
  });

  const mutation = useMutation({
    mutationFn: (id: string) => toggleLike(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['likes'] });
      toast.success('Removed from likes');
    },
    onError: (err: any) => {
      toast.error(handleApiError(err));
    },
  });

  return (
    <DashboardLayout role="user">
      <div className="space-y-6">
        <h2 className="text-2xl font-semibold">Liked Products</h2>
        {isLoading && <p>Loading...</p>}
        {!isLoading && likes.length === 0 && (
          <div className="text-center py-12">
            <p className="text-muted-foreground text-lg">No liked products yet.</p>
            <Button asChild className="mt-4">
              <Link to="/products">Browse Products</Link>
            </Button>
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {likes.map((prod: any) => (
            <Card key={prod._id} className="overflow-hidden hover:shadow-lg transition-shadow">
              <Link to={`/products/${prod._id}`}>
                <div className="aspect-square overflow-hidden">
                  <img 
                    src={prod.images?.[0] || '/placeholder.svg'} 
                    alt={prod.name}
                    className="w-full h-full object-cover transition-transform hover:scale-105"
                  />
                </div>
              </Link>
              <CardContent className="p-4">
                <Link to={`/products/${prod._id}`}>
                  <h3 className="font-medium line-clamp-2 hover:text-primary">
                    {prod.name}
                  </h3>
                </Link>
                <p className="text-lg font-bold mt-2">₹{prod.price?.toLocaleString()}</p>
                {prod.category && (
                  <p className="text-xs text-muted-foreground capitalize mt-1">
                    {prod.category}
                  </p>
                )}
                <div className="flex gap-2 mt-4">
                  <Button 
                    size="sm" 
                    variant="outline"
                    className="flex-1"
                    onClick={() => mutation.mutate(prod._id)}
                  >
                    <Trash2 className="h-4 w-4 mr-1" />
                    Remove
                  </Button>
                  <Button size="sm" className="flex-1" asChild>
                    <Link to={`/products/${prod._id}`}>
                      <ShoppingCart className="h-4 w-4 mr-1" />
                      View
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default UserLikes;
