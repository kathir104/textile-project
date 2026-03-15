import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import heroImage from "@/assets/hero-textiles.jpg";

const HeroSection = () => {
  return (
    <section className="relative min-h-[85vh] flex items-center overflow-hidden">
      {/* Background Image */}
      <div className="absolute inset-0">
        <img
          src={heroImage}
          alt="Premium handcrafted textiles"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-foreground/80 via-foreground/50 to-transparent" />
      </div>

      {/* Content */}
      <div className="container relative z-10">
        <div className="max-w-2xl space-y-6">
          <span className="inline-block px-4 py-1.5 bg-primary/20 text-primary-foreground rounded-full text-sm font-medium backdrop-blur-sm">
            Handcrafted Excellence Since 1985
          </span>
          <h1 className="font-serif text-4xl md:text-5xl lg:text-6xl font-bold text-card leading-tight">
            Discover the Art of{" "}
            <span className="text-primary">Traditional Textiles</span>
          </h1>
          <p className="text-lg md:text-xl text-card/90 max-w-xl">
            Premium lungis, gaadas, and cotton products crafted with generations of expertise. 
            Experience the perfect blend of tradition and quality.
          </p>
          <div className="flex flex-wrap gap-4 pt-4">
            <Link to="/products?category=wholesale">
              <Button variant="heroOutline" size="xl" className="bg-card/10 backdrop-blur-sm border-card text-card hover:bg-card hover:text-foreground">
                Cotton Material
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Decorative Elements */}
      <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-background to-transparent" />
    </section>
  );
};

export default HeroSection;
