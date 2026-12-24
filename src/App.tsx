import { Suspense, lazy } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '@/components/providers/ThemeProvider';
import { AuthProvider } from '@/components/providers/AuthProvider';
import { CartProvider } from '@/components/providers/CartProvider';
import { WishlistProvider } from '@/components/providers/WishlistProvider';
import { UIOverlayProvider } from '@/components/layout/UIOverlayContext';
import { RootLayout } from '@/components/layout/RootLayout';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { AdminRoute } from '@/components/auth/AdminRoute';
import { HomePage } from '@/pages/HomePage';
import { AboutPage } from '@/pages/AboutPage';
import { FAQPage } from '@/pages/FAQPage';
import { PrivacyPolicyPage } from '@/pages/PrivacyPolicyPage';
import { TermsPage } from '@/pages/TermsPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { ShopPage } from '@/pages/ShopPage';
import { CategoriesPage } from '@/pages/CategoriesPage';
import { SearchResultsPage } from '@/pages/SearchResultsPage';
import { ProductDetailsPage } from '@/pages/ProductDetailsPage';
import { WishlistPage } from '@/pages/WishlistPage';
import { CartPage } from '@/pages/CartPage';
import { CheckoutPage } from '@/pages/CheckoutPage';
import { PaymentSuccessPage } from '@/pages/PaymentSuccessPage';
import { OrderHistoryPage } from '@/pages/OrderHistoryPage';
import { OrderTrackingPage } from '@/pages/OrderTrackingPage';
import { ContactPage } from '@/pages/ContactPage';

const LazyAdminRoutes = lazy(() => import('@/pages/admin/AdminRoutes'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <CartProvider>
            <WishlistProvider>
              <MotionConfig reducedMotion="user">
              <BrowserRouter>
                <UIOverlayProvider>
                  <Routes>
                  <Route element={<RootLayout />}>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/shop" element={<ShopPage />} />
                    <Route path="/categories" element={<CategoriesPage />} />
                    <Route path="/categories/:slug" element={<ShopPage />} />
                    <Route path="/search" element={<SearchResultsPage />} />
                    <Route path="/product/:slug" element={<ProductDetailsPage />} />
                    <Route path="/cart" element={<CartPage />} />
                    <Route path="/wishlist" element={<WishlistPage />} />

                    {/* Authentication */}
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                    <Route path="/reset-password" element={<ResetPasswordPage />} />

                    {/* Customer Protected Routes */}
                    <Route
                      path="/profile"
                      element={
                        <ProtectedRoute>
                          <ProfilePage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/checkout"
                      element={
                        <ProtectedRoute>
                          <CheckoutPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/orders"
                      element={
                        <ProtectedRoute>
                          <OrderHistoryPage />
                        </ProtectedRoute>
                      }
                    />

                    <Route
                      path="/order/success/:orderNumber"
                      element={<PaymentSuccessPage />}
                    />
                    <Route path="/track-order" element={<OrderTrackingPage />} />
                    <Route
                      path="/orders/:orderNumber/track"
                      element={<OrderTrackingPage />}
                    />

                    {/* Editorial & Legal */}
                    <Route path="/about" element={<AboutPage />} />
                    <Route path="/contact" element={<ContactPage />} />
                    <Route path="/faq" element={<FAQPage />} />
                    <Route path="/privacy" element={<PrivacyPolicyPage />} />
                    <Route path="/terms" element={<TermsPage />} />

                    {/* Role-Protected Admin Route */}
                    <Route
                      path="/admin/*"
                      element={
                        <AdminRoute>
                          <Suspense fallback={null}>
                            <LazyAdminRoutes />
                          </Suspense>
                        </AdminRoute>
                      }
                    />
                    <Route path="*" element={<NotFoundPage />} />
                  </Route>
                  </Routes>
                </UIOverlayProvider>
              </BrowserRouter>
            </MotionConfig>
            </WishlistProvider>
          </CartProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
