import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from './AdminLayout';
import { AdminOverviewView } from './AdminOverviewView';
import {
  AdminCategoriesView,
  AdminInventoryView,
  AdminProductsView,
} from './AdminCatalogViews';
import {
  AdminCouponsView,
  AdminCustomersView,
  AdminMessagesView,
  AdminOrdersView,
  AdminReviewsView,
} from './AdminOperationsViews';
import { AdminShippingView } from './AdminShippingView';

export default function AdminRoutes() {
  return (
    <Routes>
      <Route element={<AdminLayout />}>
        <Route index element={<AdminOverviewView />} />
        <Route path="products" element={<AdminProductsView />} />
        <Route path="categories" element={<AdminCategoriesView />} />
        <Route path="inventory" element={<AdminInventoryView />} />
        <Route path="orders" element={<AdminOrdersView />} />
        <Route path="shipping" element={<AdminShippingView />} />
        <Route path="customers" element={<AdminCustomersView />} />
        <Route path="coupons" element={<AdminCouponsView />} />
        <Route path="reviews" element={<AdminReviewsView />} />
        <Route path="messages" element={<AdminMessagesView />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  );
}
