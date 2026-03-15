import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Package,
  Users,
  ShoppingCart,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  FileText,
  DollarSign,
  TrendingUp,
  Calculator,
  Heart,
  User,
  Store,
  UserPlus,
  CreditCard,
  Receipt,
  AlertTriangle,
  Palette,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useNavigate } from "react-router-dom";
import { toast } from "@/hooks/use-toast";

type UserRole = "admin" | "manager" | "accountant" | "user" | "customer" | "business";

interface DashboardLayoutProps {
  children: React.ReactNode;
  role: UserRole;
}

const roleConfig = {
  admin: {
    title: "Admin Dashboard",
    color: "text-primary",
    navItems: [
      { icon: LayoutDashboard, label: "Dashboard", href: "/admin/dashboard" },
      { icon: UserPlus, label: "Manage Staff", href: "/admin/manage-staff" },
      { icon: Users, label: "Users", href: "/admin/users" },
      { icon: Package, label: "Products", href: "/admin/products" },
      { icon: ShoppingCart, label: "Orders", href: "/admin/orders" },
      { icon: AlertTriangle, label: "Inventory", href: "/admin/inventory" },
      { icon: Palette, label: "Dyeing Orders", href: "/admin/dyeing-orders" },
      { icon: FileText, label: "Reports", href: "/admin/reports" },
    ],
  },
  manager: {
    title: "Manager Dashboard",
    color: "text-chart-2",
    navItems: [
      { icon: LayoutDashboard, label: "Dashboard", href: "/manager/dashboard" },
      { icon: ShoppingCart, label: "Orders Approval", href: "/manager/orders" },
      { icon: Users, label: "Company Verification", href: "/manager/company-verifications" },
      { icon: Package, label: "Wholesale Orders", href: "/manager/products" },
      { icon: AlertTriangle, label: "Inventory", href: "/manager/inventory" },
      { icon: Palette, label: "Dyeing Orders", href: "/manager/dyeing-orders" },
      { icon: FileText, label: "Reports", href: "/manager/reports" },
    ],
  },
  accountant: {
    title: "Accountant Dashboard",
    color: "text-chart-3",
    navItems: [
      { icon: LayoutDashboard, label: "Dashboard", href: "/accountant/dashboard" },
      { icon: ShoppingCart, label: "Orders", href: "/accountant/orders" },
      { icon: Receipt, label: "Invoices", href: "/accountant/invoices" },
      { icon: CreditCard, label: "Payments", href: "/accountant/payments" },
      { icon: DollarSign, label: "Revenue", href: "/accountant/revenue" },
      { icon: FileText, label: "Reports", href: "/accountant/reports" },
      { icon: Calculator, label: "GST Reports", href: "/accountant/gst-reports" },
    ],
  },
  user: {
    title: "My Dashboard",
    color: "text-primary",
    navItems: [
      { icon: LayoutDashboard, label: "Home", href: "/dashboard" },
      { icon: Heart, label: "Likes", href: "/dashboard/likes" },
      { icon: ShoppingCart, label: "Cart", href: "/cart" },
      { icon: Package, label: "Orders", href: "/dashboard/orders" },
      { icon: User, label: "Profile", href: "/dashboard/profile" },
    ],
  },
  customer: {
    title: "My Dashboard",
    color: "text-primary",
    navItems: [
      { icon: LayoutDashboard, label: "Home", href: "/dashboard" },
      { icon: Heart, label: "Likes", href: "/dashboard/likes" },
      { icon: ShoppingCart, label: "Cart", href: "/cart" },
      { icon: Package, label: "Orders", href: "/dashboard/orders" },
      { icon: User, label: "Profile", href: "/dashboard/profile" },
    ],
  },
  business: {
    title: "Business Dashboard",
    color: "text-primary",
    navItems: [
      { icon: LayoutDashboard, label: "Home", href: "/dashboard" },
      { icon: Heart, label: "Likes", href: "/dashboard/likes" },
      { icon: ShoppingCart, label: "Cart", href: "/cart" },
      { icon: Package, label: "Orders", href: "/dashboard/orders" },
      { icon: User, label: "Profile", href: "/dashboard/profile" },
      { icon: Users, label: "Company", href: "/dashboard/company" },
    ],
  },
};


const DashboardLayout = ({ children, role }: DashboardLayoutProps) => {
  const location = useLocation();
  const config = roleConfig[role];
  const [mobileOpen, setMobileOpen] = useState(false);
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    const result = await logout();
    if (result.success) {
      toast({ title: "Logged out", description: "You have been logged out successfully" });
      navigate("/");
    } else {
      toast({ title: "Logout failed", description: "Please try again", variant: "destructive" });
    }
  };

  const NavContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="p-6 border-b border-sidebar-border">
        <Link to="/" className="flex items-center gap-2">
          <span className="font-serif text-xl font-bold text-sidebar-foreground">
            Easwar Textile
          </span>
        </Link>
        <p className={cn("text-sm font-medium mt-1", config.color)}>
          {config.title}
        </p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {config.navItems.map((item) => {
          const isActive = location.pathname === item.href;
          return (
            <Link
              key={item.href}
              to={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                isActive
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
              )}
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Footer with role-based buttons */}
      <div className="p-4 border-t border-sidebar-border space-y-2">
        {/* For Admin, Manager, Accountant: Go to Store + Logout */}
        {(role === "admin" || role === "manager" || role === "accountant") && (
          <>
            <Link to="/index">
              <Button variant="ghost" className="w-full justify-start text-sidebar-foreground/70">
                <Store className="h-5 w-5 mr-3" />
                Go to Store
              </Button>
            </Link>
            <Button 
              variant="ghost" 
              className="w-full justify-start text-sidebar-foreground/70"
              onClick={handleLogout}
            >
              <LogOut className="h-5 w-5 mr-3" />
              Logout
            </Button>
          </>
        )}
        
        {/* For User, Customer, Business: Back to Store */}
        {(role === "user" || role === "customer" || role === "business") && (
          <Link to="/">
            <Button variant="ghost" className="w-full justify-start text-sidebar-foreground/70">
              <LogOut className="h-5 w-5 mr-3" />
              Back to Store
            </Button>
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-50 lg:block lg:w-64 lg:bg-sidebar lg:border-r lg:border-sidebar-border">
        <NavContent />
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-40 flex items-center justify-between h-16 px-4 border-b border-border bg-card">
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-64 bg-sidebar">
            <NavContent />
          </SheetContent>
        </Sheet>
        <span className="font-serif font-bold text-foreground">Easwar Textile</span>
        <div className="w-10" /> {/* Spacer for centering */}
      </header>

      {/* Main Content */}
      <main className="lg:pl-64">
        <div className="p-4 lg:p-8">{children}</div>
      </main>
    </div>
  );
};

export default DashboardLayout;
