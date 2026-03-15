import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";

interface ProductFiltersProps {
  selectedCategory: string | null;
  onCategoryChange: (category: string | null) => void;
  priceRange: [number, number];
  onPriceRangeChange: (range: [number, number]) => void;
  selectedMaterial?: string | null;
  onMaterialChange?: (material: string | null) => void;
}


const categories = [
  { id: "lungi", label: "Lungis" },
  { id: "cotton", label: "Cotton Material" },
  { id: "gadaa", label: "Gadaa" },
];

const materials = [
  { id: "pure_cotton", label: "Pure Cotton" },
  { id: "organic_cotton", label: "Organic Cotton" },
  { id: "blended_cotton", label: "Blended Cotton" },
  { id: "cotton_polyester", label: "Cotton-Polyester" },
  { id: "khadi", label: "Khadi" },
];

const ProductFilters = ({
  selectedCategory,
  onCategoryChange,
  priceRange,
  onPriceRangeChange,
  selectedMaterial = null,
  onMaterialChange,
}: ProductFiltersProps) => {
  return (
    <div className="space-y-8">
      {/* Categories */}
      <div>
        <h3 className="font-semibold text-foreground mb-4">Categories</h3>
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Checkbox
              id="all"
              checked={selectedCategory === null}
              onCheckedChange={() => onCategoryChange(null)}
            />
            <Label htmlFor="all" className="text-sm font-normal cursor-pointer">
              All Products
            </Label>
          </div>
          {categories.map((category) => (
            <div key={category.id} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Checkbox
                  id={category.id}
                  checked={selectedCategory === category.id}
                  onCheckedChange={() =>
                    onCategoryChange(
                      selectedCategory === category.id ? null : category.id
                    )
                  }
                />
                <Label
                  htmlFor={category.id}
                  className="text-sm font-normal cursor-pointer"
                >
                  {category.label}
                </Label>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <h3 className="font-semibold text-foreground mb-4">Price Range</h3>
        <Slider
          min={0}
          max={2000}
          step={50}
          value={[priceRange[0], priceRange[1]]}
          onValueChange={(value) =>
            onPriceRangeChange(value as [number, number])
          }
          className="mb-4"
        />

        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            ₹{priceRange[0].toLocaleString()}
          </span>
          <span className="text-muted-foreground">
            ₹{priceRange[1].toLocaleString()}
          </span>
        </div>
      </div>

      {/* Material Type */}
      {selectedCategory === 'cotton' && (
        <div>
          <h3 className="font-semibold text-foreground mb-4">Material Type</h3>
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Checkbox
                id="all-materials"
checked={!selectedMaterial}

                onCheckedChange={() => onMaterialChange?.(null)}


              />
              <Label htmlFor="all-materials" className="text-sm font-normal cursor-pointer">
                All Materials
              </Label>
            </div>
            {materials.map((material) => (
              <div key={material.id} className="flex items-center gap-2">
                <Checkbox
                  id={material.id}
checked={selectedMaterial === material.id}
onCheckedChange={() =>
                    onMaterialChange?.(
                      selectedMaterial === material.id ? null : material.id
                    )
                  }



                />
                <Label
                  htmlFor={material.id}
                  className="text-sm font-normal cursor-pointer"
                >
                  {material.label}
                </Label>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};


export default ProductFilters;
