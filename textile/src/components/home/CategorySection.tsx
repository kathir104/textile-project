import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import lungisImage from "@/assets/category-lungis.jpg";
import gaadasImage from "@/assets/category-gaadas.jpg";
import cottonImage from "@/assets/category-wholesale.jpg";

const categories = [
  {
    name: "Lungis",
    description: "Traditional handwoven lungis with premium quality",
    image: lungisImage,
    link: "/products?productType=lungi",
  },
  {
    name: "Cotton Material",
    description: "Premium cotton fabrics with customization options",
    image: cottonImage,
    link: "/products?productType=cotton",
  },
  {
    name: "Gadaa",
    description: "Premium ceremonial fabrics with intricate designs",
    image: gaadasImage,
    link: "/products?productType=gadaa",
  },
];

const CategorySection = () => {
  return (
    <section className="py-16 md:py-24 bg-background">
      <div className="container">
        <div className="text-center mb-12">
          <h2 className="font-serif text-3xl md:text-4xl font-bold text-foreground mb-4">
            Shop by Category
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Explore our diverse collection of premium textiles, from traditional lungis 
            to modern cotton apparel.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {categories.map((category) => (
            <Link key={category.name} to={category.link}>
              <Card className="group overflow-hidden border-border hover:border-primary transition-all duration-300 hover:shadow-xl">
                <CardContent className="p-0">
                  <div className="relative aspect-square overflow-hidden">
                    <img
                      src={category.image}
                      alt={category.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-foreground/80 via-foreground/20 to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-6 text-card">
                      <h3 className="font-serif text-xl font-bold mb-1">
                        {category.name}
                      </h3>
                      <p className="text-sm text-card/80">
                        {category.description}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default CategorySection;
