import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { apiClient, handleApiError } from '@/utils/apiclient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Package, AlertTriangle, Edit2, Save, X } from 'lucide-react';

// Fetch all products with their stock info
const fetchInventory = async () => {
  const res = await apiClient.get('/api/products?limit=100');
  return res.data.data.items;
};

// Fetch low stock products
const fetchLowStock = async () => {
  const res = await apiClient.get('/api/products/low-stock');
  return res.data.data;
};

interface InventoryItem {
  _id: string;
  name: string;
  stock: number;
  stockThreshold: number;
  price: number;
  productType: string;
}

const Inventory = () => {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ stock: 0, stockThreshold: 0 });
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);

  const { data: allProducts = [], isLoading } = useQuery({
    queryKey: ['inventory'],
    queryFn: fetchInventory,
  });

  const { data: rawLowStockProducts } = useQuery({
    queryKey: ['lowStock'],
    queryFn: fetchLowStock,
  });

  const lowStockProducts: any[] =
    Array.isArray(rawLowStockProducts) ? rawLowStockProducts : [];

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: { stock: number; stockThreshold: number } }) =>
      apiClient.put(`/api/products/${id}`, data),
    onSuccess: () => {
      toast.success('Stock updated successfully');
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['lowStock'] });
      setEditingId(null);
    },
    onError: (err: any) => toast.error(handleApiError(err)),
  });

  const products = showLowStockOnly ? lowStockProducts : allProducts;

  const handleEdit = (product: InventoryItem) => {
    setEditingId(product._id);
    setEditForm({
      stock: product.stock,
      stockThreshold: product.stockThreshold || 10,
    });
  };

  const handleSave = (id: string) => {
    updateMutation.mutate({ id, data: editForm });
  };

  const handleCancel = () => {
    setEditingId(null);
  };

  const getStockStatus = (stock: number, threshold: number) => {
    if (stock === 0) return { color: 'text-red-600', bg: 'bg-red-100', label: 'Out of Stock' };
    if (stock <= threshold) return { color: 'text-yellow-600', bg: 'bg-yellow-100', label: 'Low Stock' };
    return { color: 'text-green-600', bg: 'bg-green-100', label: 'In Stock' };
  };

  // Calculate stats
  const stats = {
    total: allProducts.length,
    lowStock: lowStockProducts.length,
    outOfStock: allProducts.filter((p: any) => p.stock === 0).length,
  };

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Inventory Management</h1>
            <p className="text-muted-foreground">
              Monitor stock levels and manage low stock alerts
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant={showLowStockOnly ? 'default' : 'outline'}
              onClick={() => setShowLowStockOnly(!showLowStockOnly)}
            >
              <AlertTriangle className="h-4 w-4 mr-2" />
              Low Stock ({stats.lowStock})
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-4">
              <div className="text-center">
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-sm text-muted-foreground">Total Products</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-yellow-500">
            <CardContent className="pt-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-yellow-600">{stats.lowStock}</p>
                <p className="text-sm text-muted-foreground">Low Stock Items</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-red-500">
            <CardContent className="pt-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-red-600">{stats.outOfStock}</p>
                <p className="text-sm text-muted-foreground">Out of Stock</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Inventory Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              {showLowStockOnly ? 'Low Stock Products' : 'All Products'} ({products.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-center py-8">Loading inventory...</p>
            ) : products.length === 0 ? (
              <p className="text-center py-8 text-muted-foreground">
                {showLowStockOnly 
                  ? 'No low stock products. All items are well-stocked!' 
                  : 'No products found.'}
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Stock (meters)</TableHead>
                    <TableHead>Threshold</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.map((product: any) => {
                    const status = getStockStatus(product.stock, product.stockThreshold || 10);
                    const isEditing = editingId === product._id;
                    
                    return (
                      <TableRow key={product._id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            {product.images?.[0] ? (
                              <img
                                src={product.images[0]}
                                alt={product.name}
                                className="w-10 h-10 object-cover rounded"
                              />
                            ) : (
                              <div className="w-10 h-10 bg-muted rounded flex items-center justify-center">
                                <Package className="h-5 w-5 text-muted-foreground" />
                              </div>
                            )}
                            <div>
                              <p className="font-medium">{product.name}</p>
                              <p className="text-xs text-muted-foreground">
                                ₹{product.price?.toLocaleString()}/m
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize">
                            {product.productType}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {isEditing ? (
                            <Input
                              type="number"
                              value={editForm.stock}
                              onChange={(e) => setEditForm({ 
                                ...editForm, 
                                stock: parseInt(e.target.value) || 0 
                              })}
                              className="w-24"
                              min="0"
                            />
                          ) : (
                            <span className={`font-medium ${status.color}`}>
                              {product.stock} m
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          {isEditing ? (
                            <Input
                              type="number"
                              value={editForm.stockThreshold}
                              onChange={(e) => setEditForm({ 
                                ...editForm, 
                                stockThreshold: parseInt(e.target.value) || 0 
                              })}
                              className="w-24"
                              min="0"
                            />
                          ) : (
                            <span className="text-muted-foreground">
                              {product.stockThreshold || 10} m
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge className={`${status.bg} ${status.color} border-0`}>
                            {status.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {isEditing ? (
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => handleSave(product._id)}
                                disabled={updateMutation.isPending}
                              >
                                <Save className="h-4 w-4 text-green-600" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={handleCancel}
                              >
                                <X className="h-4 w-4 text-red-600" />
                              </Button>
                            </div>
                          ) : (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEdit(product)}
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Inventory;

