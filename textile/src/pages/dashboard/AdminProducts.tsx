import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { apiClient, handleApiError } from '@/utils/apiclient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
  DialogTrigger,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Plus, Edit2, Trash2, Image as ImageIcon, Package } from 'lucide-react';

// Product Types (Categories)
const PRODUCT_TYPES = [
  { value: 'lungi', label: 'Lungis' },
  { value: 'cotton', label: 'Cotton Material' },
  { value: 'gadaa', label: 'Gadaa' },
];

// Selling Types
const SELLING_TYPES = [
  { value: 'piece', label: 'By Piece' },
  { value: 'meter', label: 'By Meter' },
];

// Cotton Material Types
const COTTON_MATERIALS = [
  { value: 'pure_cotton', label: 'Pure Cotton' },
  { value: 'organic_cotton', label: 'Organic Cotton' },
  { value: 'blended_cotton', label: 'Blended Cotton' },
  { value: 'cotton_polyester', label: 'Cotton-Polyester' },
  { value: 'khadi', label: 'Khadi' },
];

// Common colors for cotton
const COMMON_COLORS = [
  'White', 'Black', 'Navy Blue', 'Red', 'Green', 'Blue', 'Yellow', 'Pink', 
  'Purple', 'Orange', 'Brown', 'Grey', 'Beige', 'Cream', 'Maroon'
];

type ProductType = 'lungi' | 'cotton' | 'gadaa' | 'fabric' | 'wholesale';
type SellingType = 'piece' | 'meter';

interface ProductForm {
  name: string;
  description: string;
  price: number;
  wholesalePrice: number;
  gst: number;
  productType: ProductType;
  sellingType: SellingType;
  minimumMeters?: number;
  stock: number;
  stockThreshold: number;
  images: string[];
  isPublished: boolean;
  // Cotton-specific
  cottonMaterial?: string;
  availableColors?: string[];
  allowCustomDesign?: boolean;
}

const defaultForm: ProductForm = {
  name: '',
  description: '',
  price: 0,
  wholesalePrice: 0,
  gst: 5,
  productType: 'lungi',
  sellingType: 'piece',
  minimumMeters: 10,
  stock: 0,
  stockThreshold: 10,
  images: [],
  isPublished: true,
  cottonMaterial: 'pure_cotton',
  availableColors: [],
  allowCustomDesign: false,
};

const fetchProducts = async () => {
  const res = await apiClient.get('/api/products?limit=100');
  return res.data.data.items;
};

const AdminProducts = () => {
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductForm | null>(null);
  const [form, setForm] = useState<ProductForm>(defaultForm);
  const [imageUrl, setImageUrl] = useState('');
  const [colorInput, setColorInput] = useState('');

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['adminProducts'],
    queryFn: fetchProducts,
  });

  const createMutation = useMutation({
    mutationFn: (data: ProductForm) => apiClient.post('/api/products', data),
    onSuccess: () => {
      toast.success('Product created successfully');
      queryClient.invalidateQueries({ queryKey: ['adminProducts'] });
      setIsDialogOpen(false);
      setForm(defaultForm);
    },
    onError: (err: any) => toast.error(handleApiError(err)),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: ProductForm }) =>
      apiClient.put(`/api/products/${id}`, data),
    onSuccess: () => {
      toast.success('Product updated successfully');
      queryClient.invalidateQueries({ queryKey: ['adminProducts'] });
      setIsDialogOpen(false);
      setEditingProduct(null);
      setForm(defaultForm);
    },
    onError: (err: any) => toast.error(handleApiError(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/api/products/${id}`),
    onSuccess: () => {
      toast.success('Product deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['adminProducts'] });
    },
    onError: (err: any) => toast.error(handleApiError(err)),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // basic client validation to avoid backend errors
    if (!form.name.trim() || form.name.length < 3) {
      toast.error('Product name must be at least 3 characters');
      return;
    }
    if (!form.description.trim() || form.description.length < 10) {
      toast.error('Description must be at least 10 characters');
      return;
    }
    if (form.price <= 0) {
      toast.error('Price must be greater than zero');
      return;
    }
    if (form.sellingType === 'meter' && form.minimumMeters < 1) {
      toast.error('Minimum meters must be at least 1');
      return;
    }

    if (editingProduct) {
      updateMutation.mutate({ id: (editingProduct as any)._id, data: form });
    } else {
      createMutation.mutate(form);
    }
  };

  const handleEdit = (product: any) => {
    setEditingProduct(product);
    setForm({
      name: product.name,
      description: product.description,
      price: product.price,
      wholesalePrice: product.wholesalePrice || 0,
      gst: product.gst ?? 5,
      productType: product.productType || 'lungi',
      sellingType: product.sellingType || 'piece',
      minimumMeters: product.minimumMeters || 10,
      stock: product.stock,
      stockThreshold: product.stockThreshold || 10,
      images: product.images || [],
      isPublished: product.isPublished ?? true,
      cottonMaterial: product.cottonMaterial || 'pure_cotton',
      availableColors: product.availableColors || [],
      allowCustomDesign: product.allowCustomDesign || false,
    });
    setIsDialogOpen(true);
  };

  const handleAddImage = () => {
    if (imageUrl.trim()) {
      setForm({ ...form, images: [...form.images, imageUrl.trim()] });
      setImageUrl('');
    }
  };

  const handleRemoveImage = (index: number) => {
    setForm({
      ...form,
      images: form.images.filter((_, i) => i !== index),
    });
  };

  const handleAddColor = (color: string) => {
    if (color && !form.availableColors?.includes(color)) {
      setForm({
        ...form,
        availableColors: [...(form.availableColors || []), color],
      });
    }
    setColorInput('');
  };

  const handleRemoveColor = (color: string) => {
    setForm({
      ...form,
      availableColors: form.availableColors?.filter(c => c !== color) || [],
    });
  };

  const getProductTypeLabel = (value: string) => {
    return PRODUCT_TYPES.find((c) => c.value === value)?.label || value;
  };

  // Render dynamic form fields based on product type
  const renderDynamicFields = () => {
    switch (form.productType) {
      case 'lungi':
        return (
          <div className="space-y-2">
            <Label className="text-muted-foreground">
              Lungis are fixed design products with no customization options.
            </Label>
          </div>
        );

      case 'cotton':
        return (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="cottonMaterial">Cotton Material Type</Label>
              <Select
                value={form.cottonMaterial}
                onValueChange={(value) => setForm({ ...form, cottonMaterial: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select material type" />
                </SelectTrigger>
                <SelectContent>
                  {COTTON_MATERIALS.map((material) => (
                    <SelectItem key={material.value} value={material.value}>
                      {material.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Available Colors</Label>
              <div className="flex flex-wrap gap-2 mb-2">
                {form.availableColors?.map((color) => (
                  <Badge key={color} variant="secondary" className="gap-1">
                    {color}
                    <button
                      type="button"
                      onClick={() => handleRemoveColor(color)}
                      className="ml-1 hover:text-destructive"
                    >
                      ×
                    </button>
                  </Badge>
                ))}
              </div>
              <div className="flex gap-2">
                <Select
                  value={colorInput}
                  onValueChange={(value) => {
                    if (value === 'custom') {
                      // Keep dropdown open for custom input
                    } else if (value) {
                      handleAddColor(value);
                    }
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select colors" />
                  </SelectTrigger>
                  <SelectContent>
                    {COMMON_COLORS.map((color) => (
                      <SelectItem key={color} value={color}>
                        {color}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  placeholder="Or add custom"
                  value={colorInput}
                  onChange={(e) => setColorInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddColor(colorInput))}
                  className="w-40"
                />
                <Button type="button" variant="secondary" onClick={() => handleAddColor(colorInput)}>
                  Add
                </Button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="allowCustomDesign"
                checked={form.allowCustomDesign}
                onChange={(e) => setForm({ ...form, allowCustomDesign: e.target.checked })}
                className="w-4 h-4"
              />
              <Label htmlFor="allowCustomDesign" className="cursor-pointer">
                Allow customers to upload custom design (PNG/JPG/PDF)
              </Label>
            </div>
          </div>
        );

      case 'gadaa':
        return (
          <div className="space-y-2">
            <Label className="text-muted-foreground">
              Gadaa products have fixed rates with no customization options.
            </Label>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Products</h1>
            <p className="text-muted-foreground">
              Manage your product inventory and catalog
            </p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={(open) => {
            setIsDialogOpen(open);
            if (!open) {
              setEditingProduct(null);
              setForm(defaultForm);
            }
          }}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Product
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingProduct ? 'Edit Product' : 'Add New Product'}
                </DialogTitle>
                <DialogDescription>
                  {editingProduct
                    ? 'Update the product details below'
                    : 'Fill in the product details to create a new listing'}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Product Name</Label>
                    <Input
                      id="name"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Enter product name"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="productType">Product Type</Label>
                    <Select
                      value={form.productType}
                      onValueChange={(value) => setForm({ ...form, productType: value as ProductType })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select product type" />
                      </SelectTrigger>
                      <SelectContent>
                        {PRODUCT_TYPES.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Enter product description"
                    rows={3}
                    required
                  />
                </div>

                  <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="price">Price (₹)</Label>
                    <Input
                      id="price"
                      type="number"
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: parseFloat(e.target.value) || 0 })}
                      placeholder="0"
                      min="0"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="gst">GST Rate (%)</Label>
                    <Select
                      value={form.gst.toString()}
                      onValueChange={(value) => setForm({ ...form, gst: parseFloat(value) })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="5%" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0">0%</SelectItem>
                        <SelectItem value="5">5%</SelectItem>
                        <SelectItem value="12">12%</SelectItem>
                        <SelectItem value="18">18%</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sellingType">Selling Type</Label>
                    <Select
                      value={form.sellingType}
                      onValueChange={(value) => setForm({ ...form, sellingType: value as SellingType })}
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select selling type" />
                      </SelectTrigger>
                      <SelectContent>
                        {SELLING_TYPES.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {form.sellingType === 'meter' && (
                    <div className="space-y-2">
                      <Label htmlFor="minimumMeters">Min. Meters</Label>
                      <Input
                        id="minimumMeters"
                        type="number"
                        value={form.minimumMeters || 0}
                        onChange={(e) => setForm({ ...form, minimumMeters: parseInt(e.target.value) || 0 })}
                        placeholder="10"
                        min="1"
                      />
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label htmlFor="wholesalePrice">Wholesale Price (₹)</Label>
                    <Input
                      id="wholesalePrice"
                      type="number"
                      value={form.wholesalePrice}
                      onChange={(e) => setForm({ ...form, wholesalePrice: parseFloat(e.target.value) || 0 })}
                      placeholder="0"
                      min="0"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="stock">Stock {form.sellingType === 'meter' ? '(meters)' : ''}</Label>
                    <Input
                      id="stock"
                      type="number"
                      value={form.stock}
                      onChange={(e) => setForm({ ...form, stock: parseInt(e.target.value) || 0 })}
                      placeholder="0"
                      min="0"
                    />
                  </div>
                </div>

                {/* Dynamic fields based on product type */}
                <div className="border-t pt-4">
                  <Label className="text-base font-semibold mb-2 block">
                    {form.productType === 'lungi' && 'Lungi Options'}
                    {form.productType === 'cotton' && 'Cotton Options'}
                    {form.productType === 'gadaa' && 'Gadaa Options'}
                  </Label>
                  {renderDynamicFields()}
                </div>

                <div className="space-y-2">
                  <Label>Product Images</Label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Enter image URL"
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddImage())}
                    />
                    <Button type="button" variant="secondary" onClick={handleAddImage}>
                      Add
                    </Button>
                  </div>
                  {form.images.length > 0 && (
                    <div className="grid grid-cols-4 gap-2 mt-2">
                      {form.images.map((img, index) => (
                        <div key={index} className="relative group">
                          <img
                            src={img}
                            alt={`Product ${index + 1}`}
                            className="w-full h-20 object-cover rounded"
                          />
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            className="absolute top-1 right-1 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => handleRemoveImage(index)}
                          >
                            ×
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                    <input
                      type="checkbox"
                      id="isPublished"
                      checked={form.isPublished}
                      onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                      className="w-4 h-4 rounded"
                    />
                    <Label htmlFor="isPublished" className="text-sm font-medium cursor-pointer flex-1">
                      Publish to store (visible to all users)
                    </Label>
                  </div>
                  
                  <div className="flex justify-end gap-2 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setIsDialogOpen(false);
                        setEditingProduct(null);
                        setForm(defaultForm);
                      }}
                    >
                      Cancel
                    </Button>
                    <Button type="submit">
                      {editingProduct ? 'Update Product' : 'Create Product'}
                    </Button>
                  </div>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Products Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              All Products ({products.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-center py-8">Loading products...</p>
            ) : products.length === 0 ? (
              <p className="text-center py-8 text-muted-foreground">
                No products found. Add your first product to get started.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Wholesale</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>Options</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.map((product: any) => (
                    <TableRow key={product._id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {product.images?.[0] ? (
                            <img
                              src={product.images[0]}
                              alt={product.name}
                              className="w-12 h-12 object-cover rounded"
                            />
                          ) : (
                            <div className="w-12 h-12 bg-muted rounded flex items-center justify-center">
                              <ImageIcon className="h-6 w-6 text-muted-foreground" />
                            </div>
                          )}
                          <div>
                            <p className="font-medium">{product.name}</p>
                            <p className="text-sm text-muted-foreground line-clamp-1">
                              {product.description?.substring(0, 50)}...
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {getProductTypeLabel(product.productType)}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-medium">
                        ₹{product.price?.toLocaleString()}
                      </TableCell>
                      <TableCell>
                        {product.wholesalePrice ? `₹${product.wholesalePrice.toLocaleString()}` : '-'}
                      </TableCell>
                      <TableCell>
                        <span
                          className={
                            product.stock === 0
                              ? 'text-red-500'
                              : product.stock < 10
                              ? 'text-yellow-500'
                              : ''
                          }
                        >
                          {product.stock}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {product.productType === 'cotton' && product.cottonMaterial && (
                            <Badge variant="secondary" className="text-xs">
                              {product.cottonMaterial.replace('_', ' ')}
                            </Badge>
                          )}
                          {product.allowCustomDesign && (
                            <Badge variant="default" className="text-xs">Custom</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(product)}
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => {
                              if (confirm('Are you sure you want to delete this product?')) {
                                deleteMutation.mutate(product._id);
                              }
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default AdminProducts;

