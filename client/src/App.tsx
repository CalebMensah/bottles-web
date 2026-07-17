import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ProtectedRoute } from './components/ProtectedRoute';

import StaffLogin from './pages/auth/Login';
import Unauthorized from './pages/auth/Unauthorized';

import AdminDashboardLayout from './layouts/AdminDashboardLayout.tsx';
import StaffDashboardLayout from './layouts/StaffDashboardLayout';

import AdminOverview from './pages/dashboard/AdminOverview';
import StaffManagement from './pages/dashboard/StaffManagement';
import ProductsPage from './pages/dashboard/ProductsPage';
import AddProductPage from './pages/dashboard/AddProductPage';
import EditProductPage from './pages/dashboard/EditProductPage';
import VariantsPage from './pages/dashboard/VariantsPage';
import OrdersPage from './pages/dashboard/OrdersPage';
import ReceiptsPage from './pages/dashboard/ReceiptPage';

import PublicLayout from './layouts/PublicLayout';
import HomePage from './pages/public/Homepage.tsx';
import ProductListPage from './pages/public/ProductListPage';
import ProductDetailPage from './pages/public/ProductDetailPage';
import CartPage from './pages/public/CartPage';
import CheckoutPage from './pages/public/CheckoutPage';
import OrderConfirmationPage from './pages/public/OrderConfirmationPage';
import OrderLookupPage from './pages/public/OrderLookupPage.tsx'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <Routes>
            {/* Public storefront */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/products" element={<ProductListPage />} />
              <Route path="/products/:id" element={<ProductDetailPage />} />
              {/* /cart lands here once built */}
              <Route path="/cart" element={<CartPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
<Route path="/order-confirmation" element={<OrderConfirmationPage />} />
<Route path="/track-order" element={<OrderLookupPage />} />
            </Route>

            {/* Staff auth */}
            <Route path="/staff/login" element={<StaffLogin />} />
            <Route path="/unauthorized" element={<Unauthorized />} />

            {/* Admin shell */}
            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
              <Route element={<AdminDashboardLayout />}>
                <Route path="/admin/dashboard" element={<AdminOverview />} />
                <Route path="/admin/products" element={<ProductsPage />} />
                <Route path="/admin/products/new" element={<AddProductPage />} />
                <Route path="/admin/products/:id/edit" element={<EditProductPage />} />
                <Route path="/admin/variants" element={<VariantsPage />} />
                <Route path="/admin/staff" element={<StaffManagement />} />
                <Route path="/admin/orders" element={<OrdersPage />} />
                <Route path="/admin/receipts" element={<ReceiptsPage />} />
              </Route>
            </Route>

            {/* Staff shell */}
            <Route element={<ProtectedRoute allowedRoles={['staff']} />}>
              <Route element={<StaffDashboardLayout />}>
                <Route path="/staff/dashboard" element={<Navigate to="/staff/orders" replace />} />
                <Route path="/staff/products" element={<ProductsPage />} />
                <Route path="/staff/products/new" element={<AddProductPage />} />
                <Route path="/staff/products/:id/edit" element={<EditProductPage />} />
                <Route path="/staff/variants" element={<VariantsPage />} />
                <Route path="/staff/orders" element={<OrdersPage />} />
                <Route path="/staff/receipts" element={<ReceiptsPage />} />
              </Route>
            </Route>

            {/* Fallback — unmatched routes go to the public homepage, not staff login */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}