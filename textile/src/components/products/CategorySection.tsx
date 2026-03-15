import { cn } from '@/lib/utils';

export type CategoryTab = 'all' | 'lungi' | 'cotton' | 'gadaa';

interface CategorySectionProps {
  selectedCategory: CategoryTab;
  onCategoryChange: (category: CategoryTab) => void;
  productCounts?: Record<CategoryTab, number>;
}

// Map frontend categories to backend categories
export const categoryMap: Record<CategoryTab, string | undefined> = {
  all: undefined,
  lungi: 'lungi',
  cotton: 'cotton',
  gadaa: 'gadaa',
};

const categoryLabels: Record<CategoryTab, string> = {
  all: 'All',
  lungi: 'Lungis',
  cotton: 'Cotton Material',
  gadaa: 'Gadaa',
};

const CategorySection = ({ 
  selectedCategory, 
  onCategoryChange,
  productCounts 
}: CategorySectionProps) => {
  const categories: CategoryTab[] = ['all', 'lungi', 'cotton', 'gadaa'];

  return (
    <div className="w-full overflow-x-auto pb-2 mb-6">
      <div className="flex gap-2 min-w-max">
        {categories.map((category) => {
          const isActive = selectedCategory === category;
          const count = productCounts?.[category];

          return (
            <button
              key={category}
              onClick={() => onCategoryChange(category)}
              className={cn(
                'px-4 py-2 rounded-full text-sm font-medium transition-colors whitespace-nowrap',
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              )}
            >
              {categoryLabels[category]}
              {count !== undefined && (
                <span className="ml-2 text-xs opacity-70">({count})</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default CategorySection;

