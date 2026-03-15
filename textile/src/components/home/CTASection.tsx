import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const CTASection = () => {
  return (
    <section className="py-16 md:py-24 bg-primary">
      <div className="container text-center">
        <h2 className="font-serif text-3xl md:text-4xl font-bold text-primary-foreground mb-4">
          Ready to Experience Premium Textiles?
        </h2>
        <p className="text-primary-foreground/90 max-w-2xl mx-auto mb-8">
          Join thousands of satisfied customers. Get exclusive access to new collections, 
          special offers, and wholesale pricing.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <Link to="/products">
            <Button size="xl" className="bg-card text-card-foreground hover:bg-card/90 shadow-lg">
              Browse Collection
            </Button>
          </Link>
          <Link to="/auth">
            <Button size="xl" variant="outline" className="border-2 border-primary-foreground text-primary-foreground hover:bg-primary-foreground hover:text-primary">
              Create Account
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default CTASection;
