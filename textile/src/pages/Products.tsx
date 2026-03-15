import { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import ProductGrid from '@/components/products/ProductGrid';
import CategorySection, { categoryMap, type CategoryTab } from '@/components/products/CategorySection';
import ProductFilters from '@/components/products/ProductFilters';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { SlidersHorizontal, Grid, List } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/utils/apiclient';

export interface ProductVariant {
  _id: string;
  color: string;
  colorCode?: string;
  images: string[];
  stock: number;
  price: number;
}

export interface Product {
  _id: string;
  name: string;
  description?: string;
  productType: 'lungi' | 'cotton' | 'gadaa' | 'fabric' | 'wholesale';
  sellingType?: 'piece' | 'meter';
  price: number;
  wholesalePrice?: number;
  images?: string[];
  stock: number;
  cottonMaterial?: string;
  cottonMaterialPrices?: Record<string, number>;
  availableColors?: string[];
  allowCustomDesign?: boolean;
  rating: number;
  reviews: number;
  hasVariants?: boolean;
  variants?: ProductVariant[];
}

const getProducts = async (params: Record<string, string | number | undefined> = {}): Promise<Product[]> => {
  const cleanParams: Record<string, string> = {};
  Object.keys(params).forEach((key) => {
    if (params[key] !== undefined && params[key] !== null && params[key] !== '') {
      cleanParams[key] = String(params[key]);
    }
  });
  const query = new URLSearchParams(cleanParams).toString();
  const res = await apiClient.get(`/api/products?${query}`);
  return res.data.data.items as Product[];
};

const Products = () => {
  const [searchParams] = useSearchParams();
  const categoryParam = searchParams.get("category");
  
  // Map URL param to our category tabs
  const getInitialCategory = (): CategoryTab => {
    if (!categoryParam) return 'all';
    if (categoryParam === 'lungi') return 'lungi';
    if (categoryParam === 'gaada') return 'gadaa';
    if (categoryParam === 'cotton') return 'cotton';
    if (categoryParam === 'wholesale') return 'cotton';
    return 'all';
  };

  const [selectedCategory, setSelectedCategory] = useState<CategoryTab>(getInitialCategory());
  const [selectedMaterial, setSelectedMaterial] = useState<string | null>(null);
const [priceRange, setPriceRange] = useState<[number, number]>([0, 2000]);

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState('featured');


  // Map selected category to backend category
  const backendCategory = categoryMap[selectedCategory];

  const filterParams: Record<string, any> = {};
  if (backendCategory) filterParams.productType = backendCategory;
  if (selectedMaterial) filterParams.cottonMaterial = selectedMaterial;
  if (priceRange[0] > 0) filterParams.minPrice = priceRange[0];
  if (priceRange[1] < 50000) filterParams.maxPrice = priceRange[1];

  const {
    data: products = [],
    isLoading,
  } = useQuery<Product[]>({
    queryKey: ['products', filterParams],
    queryFn: () => getProducts({ ...filterParams, limit: 50 }),
  });


  const filteredProducts = useMemo(() => {
    let items = [...products];

    // No client-side price filter - now backend driven


    switch (sortBy) {
      case "price-low":
        items.sort((a, b) => a.price - b.price);
        break;
      case "price-high":
        items.sort((a, b) => b.price - a.price);
        break;
      case "rating":
        items.sort((a, b) => b.rating - a.rating);
        break;
    }

    return items;
  }, [products, priceRange, sortBy]);

  // Calculate product counts per category
  const productCounts = useMemo(() => {
    const counts: Record<CategoryTab, number> = {
      all: products.length,
      lungi: products.filter(p => p.productType === 'lungi').length,
      cotton: products.filter(p => p.productType === 'cotton').length,
      gadaa: products.filter(p => p.productType === 'gadaa').length,
    };
    return counts;
  }, [products]);

  const categoryTitles: Record<CategoryTab, string> = {
    all: 'All Products',
    lungi: 'Traditional Lungis',
    cotton: 'Premium Cotton Material',
    gadaa: 'Premium Gadaa',
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 bg-background">
        {/* Header */}
        <div className="bg-card border-b border-border py-8">
          <div className="container">
            <h1 className="font-serif text-3xl md:text-4xl font-bold text-foreground">
              {categoryTitles[selectedCategory]}
            </h1>
            <p className="text-muted-foreground mt-2">
              {filteredProducts.length} products available
            </p>
          </div>
        </div>

        <div className="container py-8">
          {/* Category Tabs */}
          <CategorySection 
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            productCounts={productCounts}
          />

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Filters - Desktop */}
            <aside className="hidden lg:block w-64 flex-shrink-0">
              <ProductFilters
                selectedCategory={selectedCategory === 'all' ? null : categoryMap[selectedCategory]}
                onCategoryChange={(cat) => {
                  const entry = Object.entries(categoryMap).find(([, v]) => v === cat);
                  if (entry) {
                    setSelectedCategory(entry[0] as CategoryTab);
                  }
                }}
                priceRange={priceRange}
                onPriceRangeChange={setPriceRange}
                selectedMaterial={selectedMaterial}
                onMaterialChange={setSelectedMaterial}
              />

            </aside>

            {/* Products */}
            <div className="flex-1">
              {/* Toolbar */}
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-border">
                {/* Mobile Filter Button */}
                <Sheet>
                  <SheetTrigger asChild className="lg:hidden">
                    <Button variant="outline" size="sm">
                      <SlidersHorizontal className="h-4 w-4 mr-2" />
                      Filters
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="left" className="w-[300px]">
                    <div className="mt-8">
                      <ProductFilters
                        selectedCategory={selectedCategory === 'all' ? null : categoryMap[selectedCategory]}
                        onCategoryChange={(cat) => {
                          const entry = Object.entries(categoryMap).find(([, v]) => v === cat);
                          if (entry) {
                            setSelectedCategory(entry[0] as CategoryTab);
                          }
                        }}
                        priceRange={priceRange}
                        onPriceRangeChange={setPriceRange}
                        selectedMaterial={selectedMaterial}
                        onMaterialChange={setSelectedMaterial}
                      />

                    </div>
                  </SheetContent>
                </Sheet>

                <div className="hidden lg:block" />

                <div className="flex items-center gap-4">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="h-9 px-3 rounded-md border border-input bg-background text-sm"
                  >
                    <option value="featured">Featured</option>
                    <option value="price-low">Price: Low to High</option>
                    <option value="price-high">Price: High to Low</option>
                    <option value="rating">Top Rated</option>
                  </select>

                  <div className="flex border border-border rounded-md">
                    <Button
                      variant={viewMode === "grid" ? "secondary" : "ghost"}
                      size="icon"
                      className="h-9 w-9 rounded-none rounded-l-md"
                      onClick={() => setViewMode("grid")}
                    >
                      <Grid className="h-4 w-4" />
                    </Button>
                    <Button
                      variant={viewMode === "list" ? "secondary" : "ghost"}
                      size="icon"
                      className="h-9 w-9 rounded-none rounded-r-md"
                      onClick={() => setViewMode("list")}
                    >
                      <List className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>

              {/* Product Grid */}
              <ProductGrid
                products={filteredProducts}
                viewMode={viewMode}
                isLoading={isLoading}
              />

              {filteredProducts.length === 0 && !isLoading && (
                <div className="text-center py-16">
                  <p className="text-muted-foreground text-lg">
                    No products found matching your criteria.
                  </p>
                    <Button
                      variant="outline"
                      className="mt-4"
                      onClick={() => {
                        setSelectedCategory('all');
                        setSelectedMaterial(null);
                        setPriceRange([0, 50000]);
                      }}
                    >
                      Clear Filters
                    </Button>

                </div>
              )}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Products;

