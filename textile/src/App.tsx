import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import HomeRedirect from "./components/HomeRedirect";
import Products from "./pages/Products";
import ProductDetail from "./pages/ProductDetail";
import Checkout from "./pages/Checkout";
import Auth from "./pages/Auth";
import BusinessAuth from "./pages/BusinessAuth";
import Account from "./pages/Account";
import ProtectedRoute from "./components/ProtectedRoute";
import Unauthorized from "./pages/Unauthorized";
import ChangePassword from "./pages/ChangePassword";
import AdminDashboard from "./pages/dashboard/AdminDashboard";
import AdminProducts from "./pages/dashboard/AdminProducts";
import AdminOrders from "./pages/dashboard/AdminOrders";
import AdminDesigns from "./pages/dashboard/AdminDesigns";
import AdminReports from "./pages/dashboard/AdminReports";
import AdminManageStaff from "./pages/dashboard/AdminManageStaff";
import ManagerDashboard from "./pages/dashboard/ManagerDashboard";
import ManagerOrders from "./pages/dashboard/ManagerOrders";
import ManagerCompanyVerifications from "./pages/dashboard/ManagerCompanyVerifications";
import AccountantDashboard from "./pages/dashboard/AccountantDashboard";
import AccountantOrders from "./pages/dashboard/AccountantOrders";
import AccountantInvoices from "./pages/dashboard/AccountantInvoices";
import AccountantRevenue from "./pages/dashboard/AccountantRevenue";
import AccountantReports from "./pages/dashboard/AccountantReports";
import UserDashboard from "./pages/dashboard/UserDashboard";
import UserLikes from "./pages/dashboard/UserLikes";
import UserCart from "./pages/dashboard/UserCart";
import UserOrders from "./pages/dashboard/UserOrders";
import UserProfile from "./pages/dashboard/UserProfile";
import CompanyProfilePage from "./pages/CompanyProfile";
import VerifyCompany from "./pages/VerifyCompany";
import ManagerStock from "./pages/dashboard/ManagerStock";
import ManagerProducts from "./pages/dashboard/ManagerProducts";
import ManagerReports from "./pages/dashboard/ManagerReports";
import Inventory from "./pages/dashboard/Inventory";
import DyeingOrders from "./pages/dashboard/DyeingOrders";
import NotFound from "./pages/NotFound";
import { CartProvider } from "./context/CartContext";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <CartProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            {/* Index route - redirects authenticated users to role-specific dashboard */}
            <Route index element={<HomeRedirect />} />
            <Route path="/home" element={<HomeRedirect />} />
            
            <Route path="/index" element={<Index />} />
            <Route path="/products" element={<Products />} />
            <Route path="/products/:id" element={<ProductDetail />} />
            <Route path="/checkout" element={<Checkout />} />
            
            {/* Main Customer Login Page */}
            <Route path="/auth" element={<Auth />} />
            
            {/* Business Login Pages - explicit routes */}
            <Route path="/admin/login" element={<BusinessAuth />} />
            <Route path="/manager/login" element={<BusinessAuth />} />
            <Route path="/accountant/login" element={<BusinessAuth />} />
            {/* Legacy route support */}
            <Route path="/auth/:role" element={<BusinessAuth />} />
            
            {/* Unauthorized Page */}
            <Route path="/unauthorized" element={<Unauthorized />} />
            
            {/* Change Password Page (for staff first login) */}
            <Route path="/change-password" element={<ChangePassword />} />
            
            {/* Admin Routes - /admin/ prefix */}
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute role="admin">
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/manage-staff"
              element={
                <ProtectedRoute role="admin">
                  <AdminManageStaff />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/products"
              element={
                <ProtectedRoute role="admin">
                  <AdminProducts />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/orders"
              element={
                <ProtectedRoute role="admin">
                  <AdminOrders />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/inventory"
              element={
                <ProtectedRoute role="admin">
                  <Inventory />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/designs"
              element={
                <ProtectedRoute role="admin">
                  <AdminDesigns />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/reports"
              element={
                <ProtectedRoute role="admin">
                  <AdminReports />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/dyeing-orders"
              element={
                <ProtectedRoute role="admin">
                  <DyeingOrders />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/*"
              element={
                <ProtectedRoute role="admin">
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            {/* Manager Routes - /manager/ prefix */}
            <Route
              path="/manager/dashboard"
              element={
                <ProtectedRoute role="manager">
                  <ManagerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/manager/products"
              element={
                <ProtectedRoute role="manager">
                  <ManagerProducts />
                </ProtectedRoute>
              }
            />
            <Route
              path="/manager/orders"
              element={
                <ProtectedRoute role="manager">
                  <ManagerOrders />
                </ProtectedRoute>
              }
            />
            <Route
              path="/manager/inventory"
              element={
                <ProtectedRoute role="manager">
                  <Inventory />
                </ProtectedRoute>
              }
            />
            <Route
              path="/manager/company-verifications"
              element={
                <ProtectedRoute role="manager">
                  <ManagerCompanyVerifications />
                </ProtectedRoute>
              }
            />
            <Route
              path="/manager/reports"
              element={
                <ProtectedRoute role="manager">
              <ManagerReports />
                </ProtectedRoute>
              }
            />
            <Route
              path="/manager/dyeing-orders"
              element={
                <ProtectedRoute role="manager">
                  <DyeingOrders />
                </ProtectedRoute>
              }
            />
            <Route
              path="/manager/*"
              element={
                <ProtectedRoute role="manager">
                  <ManagerDashboard />
                </ProtectedRoute>
              }
            />
            {/* Accountant Routes - /accountant/ prefix */}
            <Route
              path="/accountant/dashboard"
              element={
                <ProtectedRoute role="accountant">
                  <AccountantDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/accountant/orders"
              element={
                <ProtectedRoute role="accountant">
                  <AccountantOrders />
                </ProtectedRoute>
              }
            />
            <Route
              path="/accountant/invoices"
              element={
                <ProtectedRoute role="accountant">
                  <AccountantInvoices />
                </ProtectedRoute>
              }
            />
            <Route
              path="/accountant/revenue"
              element={
                <ProtectedRoute role="accountant">
                  <AccountantRevenue />
                </ProtectedRoute>
              }
            />
            <Route
              path="/accountant/reports"
              element={
                <ProtectedRoute role="accountant">
                  <AccountantReports />
                </ProtectedRoute>
              }
            />
            <Route
              path="/accountant/*"
              element={
                <ProtectedRoute role="accountant">
                  <AccountantDashboard />
                </ProtectedRoute>
              }
            />
            {/* Customer-Only Routes - require customer role (user or business) */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute requireCustomer>
                  <UserDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/likes"
              element={
                <ProtectedRoute requireCustomer>
                  <UserLikes />
                </ProtectedRoute>
              }
            />
            {/* cart can now be accessed at /cart as well as /dashboard/cart for backwards compatibility */}
            <Route
              path="/cart"
              element={
                <ProtectedRoute requireCustomer>
                  <UserCart />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/cart"
              element={
                <ProtectedRoute requireCustomer>
                  <UserCart />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/orders"
              element={
                <ProtectedRoute requireCustomer>
                  <UserOrders />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/profile"
              element={
                <ProtectedRoute requireCustomer>
                  <UserProfile />
                </ProtectedRoute>
              }
            />
            <Route
              path="/company-profile"
              element={
                <ProtectedRoute>
                  <CompanyProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/verify-company"
              element={
                <ProtectedRoute>
                  <VerifyCompany />
                </ProtectedRoute>
              }
            />
            <Route
              path="/account"
              element={
                <ProtectedRoute>
                  <Account />
                </ProtectedRoute>
              }
            />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </CartProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;

