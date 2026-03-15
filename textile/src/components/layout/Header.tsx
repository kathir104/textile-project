import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Menu, ShoppingCart, User, Heart } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useCart } from "@/context/CartContext";

const Header = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();

  const navLinks = [
    { to: "/products", label: "Products" },
    { to: "/products?category=lungi", label: "Lungis" },
    { to: "/products?category=gaada", label: "Gaadas" },
    { to: "/products?category=wholesale", label: "Cotton Material" },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
      <div className="container flex h-16 items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2">
          <span className="font-serif text-2xl font-bold text-primary">Easwar Textile</span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-6">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="text-sm font-medium text-foreground/80 transition-colors hover:text-primary"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <Link to={isAuthenticated ? "/dashboard/likes" : "/auth"}>
            <Button variant="ghost" size="icon">
              <Heart className="h-5 w-5" />
            </Button>
          </Link>
          <Link to={isAuthenticated ? "/cart" : "/auth"}>
            <Button variant="ghost" size="icon" className="relative">
              <ShoppingCart className="h-5 w-5" />
              {cart.itemCount > 0 && (
                <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-primary text-xs text-primary-foreground flex items-center justify-center">
                  {cart.itemCount > 99 ? '99+' : cart.itemCount}
                </span>
              )}
            </Button>
          </Link>
          {isAuthenticated && user ? (
            <>
              <Link to="/dashboard">
                <Button variant="ghost" size="sm" className="hidden sm:block">
                  Dashboard
                </Button>
              </Link>
              <span className="hidden sm:block text-sm font-medium">
                {user.firstName} {user.lastName}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={async () => {
                  console.log('Logging out');
                  await logout();
                  navigate('/auth');
                }}
              >
                Logout
              </Button>
            </>
          ) : (
            <>
              <Link to="/auth">
                <Button variant="ghost" size="icon" className="hidden sm:flex">
                  <User className="h-5 w-5" />
                </Button>
              </Link>
              <Link to="/auth" className="hidden sm:block">
                <Button variant="default" size="sm">
                  Login
                </Button>
              </Link>
            </>
          )}

          {/* Mobile Menu */}
          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild className="md:hidden">
              <Button variant="ghost" size="icon">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[300px] sm:w-[400px]">
              <nav className="flex flex-col gap-4 mt-8">
                {navLinks.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setIsOpen(false)}
                    className="text-lg font-medium text-foreground transition-colors hover:text-primary py-2"
                  >
                    {link.label}
                  </Link>
                ))}
                {isAuthenticated && user && (
                  <>
                    <hr className="my-4 border-border" />
                    <Link to="/dashboard" onClick={() => setIsOpen(false)}>
                      <Button className="w-full" size="lg">
                        Dashboard
                      </Button>
                    </Link>
                    <Link to="/dashboard/likes" onClick={() => setIsOpen(false)}>
                      <Button className="w-full" size="lg">Likes</Button>
                    </Link>
                    <Link to="/cart" onClick={() => setIsOpen(false)}>
                      <Button className="w-full" size="lg">Cart ({cart.itemCount})</Button>
                    </Link>
                    <Link to="/dashboard/orders" onClick={() => setIsOpen(false)}>
                      <Button className="w-full" size="lg">Orders</Button>
                    </Link>
                    <Link to="/dashboard/profile" onClick={() => setIsOpen(false)}>
                      <Button className="w-full" size="lg">Profile</Button>
                    </Link>
                  </>
                )}
                <hr className="my-4 border-border" />
                {isAuthenticated && user ? (
                  <>
                    <p className="px-4">{user.firstName} {user.lastName}</p>
                    <Button
                      className="w-full"
                      size="lg"
                      onClick={async () => {
                        await logout();
                        setIsOpen(false);
                        navigate('/auth');
                      }}
                    >
                      Logout
                    </Button>
                  </>
                ) : (
                  <Link to="/auth" onClick={() => setIsOpen(false)}>
                    <Button className="w-full" size="lg">
                      Login / Sign Up
                    </Button>
                  </Link>
                )}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
};

export default Header;

