import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ShieldX } from "lucide-react";

const Unauthorized = () => {
  const { user } = useAuth();

  // Get the appropriate redirect path based on user role
  const getRedirectPath = () => {
    if (!user) return "/auth";
    
    switch (user.role) {
      case "admin":
        return "/admin/dashboard";
      case "manager":
        return "/manager/dashboard";
      case "accountant":
        return "/accountant/dashboard";
      case "user":
      case "business":
        return "/dashboard";
      default:
        return "/";
    }
  };

  // Get button text based on role
  const getButtonText = () => {
    if (!user) return "Go to Login";
    
    switch (user.role) {
      case "admin":
        return "Go to Admin Dashboard";
      case "manager":
        return "Go to Manager Dashboard";
      case "accountant":
        return "Go to Accountant Dashboard";
      case "user":
      case "business":
        return "Go to Dashboard";
      default:
        return "Go Home";
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 flex items-center justify-center py-12 px-4 bg-background">
        <Card className="w-full max-w-md text-center">
          <CardHeader className="space-y-4">
            <div className="mx-auto w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
              <ShieldX className="h-8 w-8 text-destructive" />
            </div>
            <CardTitle className="text-2xl font-serif">Access Denied</CardTitle>
            <CardDescription className="text-base">
              You do not have permission to access this page.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              This area is reserved for {user?.role === "user" || user?.role === "customer" || user?.role === "business"
                ? "customers"
                : user?.role === "admin" 
                  ? "administrators" 
                  : user?.role === "manager"
                    ? "managers"
                    : "accountants"
              } only.
            </p>
            <div className="pt-4">
              <Button asChild className="w-full">
                <Link to={getRedirectPath()}>
                  {getButtonText()}
                </Link>
              </Button>
            </div>
            {!user && (
              <div className="pt-2">
                <Button variant="outline" asChild className="w-full">
                  <Link to="/auth">
                    Go to Login
                  </Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
};

export default Unauthorized;

