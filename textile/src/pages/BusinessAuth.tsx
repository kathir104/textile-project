import { useState, useEffect } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";

const BusinessAuth = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<string>("");

  // Extract role from URL path
  useEffect(() => {
    const path = location.pathname;
    if (path.startsWith("/admin/login")) {
      setRole("admin");
    } else if (path.startsWith("/manager/login")) {
      setRole("manager");
    } else if (path.startsWith("/accountant/login")) {
      setRole("accountant");
    }
  }, [location.pathname]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await login(email, password, role);
    if (result.success) {
      // Check if user has the correct role
      const userRole = result.data?.role;
      
      if (userRole !== role) {
        // User has wrong role - block login
        toast({ 
          title: "Access Denied", 
          description: `This account is not an ${role} account. Please use the correct login method.`, 
          variant: "destructive" 
        });
        return;
      }
      
      toast({ title: "Logged in", description: `Welcome, ${role}` });
      // Redirect to role-specific dashboards
      if (role === 'admin') {
        navigate('/admin/dashboard');
      } else if (role === 'manager') {
        navigate('/manager/dashboard');
      } else if (role === 'accountant') {
        navigate('/accountant/dashboard');
      } else {
        navigate('/');
      }
    } else {
      let errorMsg = result.error || "Request failed";
      if (role !== 'admin' && (errorMsg.includes('Contact Admin') || errorMsg.includes('deactivated') || errorMsg.includes('first password') || errorMsg.includes('No default'))) {
        errorMsg = "No default account exists. Please contact the Admin or login as Admin (admin@textile.com / admin123) to create staff accounts.";
      }
      toast({ title: "Login error", description: errorMsg, variant: "destructive" });
    }
  };

  const title = role ? role.charAt(0).toUpperCase() + role.slice(1) : "Business";

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 flex items-center justify-center py-12 px-4 bg-background">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="font-serif text-2xl">{title} Login</CardTitle>
            <CardDescription>Use your existing credentials</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              {/* error messages shown via toast */}
              <div className="space-y-2">
                <Label htmlFor="login-email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="login-email"
                    type="email"
                    placeholder="name@example.com"
                    className="pl-10"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="login-password">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    className="pl-10 pr-10"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" className="w-full" size="lg">
                Sign In
              </Button>
            </form>
          </CardContent>
          <div className="p-4 text-center">
            <Link to="/auth" className="text-sm text-primary hover:underline">
              Back to customer login/signup
            </Link>
          </div>
        </Card>
      </main>
      <Footer />
    </div>
  );
};

export default BusinessAuth;
