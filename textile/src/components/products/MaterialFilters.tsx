import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

interface MaterialFiltersProps {
  selectedMaterial: string | null;
  onMaterialChange: (material: string | null) => void;
}

const materials = [
  { id: "pure_cotton", label: "Pure Cotton" },
  { id: "organic_cotton", label: "Organic Cotton" },
  { id: "blended_cotton", label: "Blended Cotton" },
  { id: "cotton_polyester", label: "Cotton-Polyester" },
  { id: "khadi", label: "Khadi" },
];

const MaterialFilters = ({
  selectedMaterial,
  onMaterialChange,
}: MaterialFiltersProps) => {
  return (
    <div>
      <h3 className="font-semibold text-foreground mb-4">Material Type</h3>
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Checkbox
            id="all-materials"
            checked={selectedMaterial === null}
            onCheckedChange={() => onMaterialChange(null)}
          />
          <Label htmlFor="all-materials" className="text-sm font-normal cursor-pointer">
            All Materials
          </Label>
        </div>
        {materials.map((material) => (
          <div key={material.id} className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Checkbox
                id={material.id}
                checked={selectedMaterial === material.id}
                onCheckedChange={() =>
                  onMaterialChange(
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
          </div>
        ))}
      </div>
    </div>
  );
};

export default MaterialFilters;
</xai:function_callNo, better integrate into ProductFilters.

Need to read ProductFilters again? No, from memory.

Edit ProductFilters.tsx:

Add props: selectedMaterial: string | null; onMaterialChange: (m: string | null) => void; category: string | null;

Then after categories, {category === 'cotton' && <MaterialFilters ... /> }

But no MaterialFilters, inline.

To keep simple, add material section conditional.

First import nothing new.

Old content has categories array.

After price range div, add conditional material.

But need props.

Since next is Products.tsx, do ProductFilters first.

Define new props in interface.

Find exact:

interface ProductFiltersProps {

  selectedCategory: string | null;

  onCategoryChange: (category: string | null) => void;

  priceRange: [number, number];

  onPriceRangeChange: (range: [number, number]) => void;

}

Add:

  selectedMaterial?: string | null;

  onMaterialChange?: (material: string | null) => void;

  currentCategory?: string;

Then after </div> of categories, 

{currentCategory === 'cotton' && (
  <div>

    <h3>..</h3>

    checkboxes

  </div>

)}

Yes.

cottonMaterials labels hardcode.

Yes.

Multiple edits.

Also need const cottonMaterials = [...] with labels.

Proceed. 

</thinking>

Wait, since tool use limit, first update TODO, then ProductFilters. 

But multiple ok.

Actually, since backend done, move to frontend.

For ProductFilters edit. 

Old str for interface:

interface ProductFiltersProps {

  selectedCategory: string | null;

  onCategoryChange: (category: string | null) => void;

  priceRange: [number, number];

  onPriceRangeChange: (range: [number, number]) => void;

}

Replace to add 3 lines.

Then add section after categories </div>

After:

        </div>

      </div>

Add the material div.

Yes.

Price is after categories.

So after price </div> add material.

To match:

The return ( after props ) => {

  return (

    <div className="space-y-8">

      {/* Categories */}

      <div>

 ...

        </div>

      </div>

      {/* Price Range */}

      <div>

 ...

        </div>

      </div>

    </div>

  );

};

So after second </div> of price, add material conditional.

But conditional on selectedCategory.

No currentCategory prop.

Add selectedCategory to conditional? 

If selectedCategory, show.

But selectedCategory is backend like 'cotton', yes.

selectedCategory === 'cotton'

Perfect.

Old str for end of price:

        </div>

      </div>

    </div>

  );

};

Replace to add material div before </div>

No, the outer is space-y-8 > categories div > price div > </div>

So replace the price div end.

Find unique:

            ₹{priceRange[1].toLocaleString()}

          </span>

        </div>

      </div>

    </div>

  );

};

Add after the flex div end.

The price <div> ends with:

        <div className="flex items-center justify-between text-sm">

          <span className="text-muted-foreground">

            ₹{priceRange[0].toLocaleString()}

          </span>

          <span className="text-muted-foreground">

            ₹{priceRange[1].toLocaleString()}

          </span>

        </div>

      </div>

    </div>

  );

};

To add material, after price </div>, before outer </div>, insert material div.

But conditional selectedCategory === 'cotton'

But prop selectedCategory is already there.

Yes.

Also add to interface.

First edit interface.

Old:

interface ProductFiltersProps {

  selectedCategory: string | null;

  onCategoryChange: (category: string | null) => void;

  priceRange: [number, number];

  onPriceRangeChange: (range: [number, number]) => void;

}

const categories = [

New str:

interface ProductFiltersProps {

  selectedCategory: string | null;

  onCategoryChange: (category: string | null) => void;

  priceRange: [number, number];

  onPriceRangeChange: (range: [number, number]) => void;

  selectedMaterial?: string | null;

  onMaterialChange?: (material: string | null) => void;

}

Then const materials = [

  { id: "pure_cotton", label: "Pure Cotton" },

  { id: "organic_cotton", label: "Organic Cotton" },

  { id: "blended_cotton", label: "Blended Cotton" },

  { id: "cotton_polyester", label: "Cotton-Polyester" },

  { id: "khadi", label: "Khadi" },

];

After categories.map... after categories </div>

No, after price end, before space-y-8 </div>

Find the end of price:

<div className="flex items-center justify-between text-sm">

  <span className="text-muted-foreground">

    ₹{priceRange[0].toLocaleString()}

  </span>

  <span className="text-muted-foreground">

    ₹{priceRange[1].toLocaleString()}

  </span>

</div>

      </div>

    </div>

To insert before the last </div>

Insert:

{selectedCategory === 'cotton' && (

  <div>

    <h3 className="font-semibold text-foreground mb-4">Material Type</h3>

    <div className="space-y-3">

      <div className="flex items-center gap-2">

        <Checkbox

          id="all-material"

          checked={selectedMaterial === null}

          onCheckedChange={() => onMaterialChange && onMaterialChange(null)}

        />

        <Label htmlFor="all-material" className="text-sm font-normal cursor-pointer">

          All Materials

        </Label>

      </div>

      {materials.map((material) => (

        <div key={material.id} className="flex items-center gap-2">

          <Checkbox

            id={material.id}

            checked={selectedMaterial === material.id}

            onCheckedChange={() =>

              onMaterialChange &&

              onMaterialChange(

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

Yes, multi-line, so replace a unique short string.

Unique for price end:

<span className="text-muted-foreground">

            ₹{priceRange[1].toLocaleString()}

          </span>

        </div>

      </div>

    </div>

  );

};

Yes.

New str: that + material div + </div> ); 

Yes.

Also add const materials before return.

Yes, step by step.

First add props and const materials after const categories.

Old:

const categories = [

  { id: "lungi", label: "Lungis" },

  { id: "cotton", label: "Cotton Material" },

  { id: "gadaa", label: "Gadaa" },

];

New:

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

Then props.

Then insert material section.

Ignore TS for ? optional props, since used with ?.

Yes.

Do edits.

</thinking> 

<xai:function_call name="edit_file">

<parameter name="path">d:/textile/backend/src/controllers/productController.ts
