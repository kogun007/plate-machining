import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import NewOrderPage from './pages/NewOrderPage';
import AdminOrdersPage from './pages/AdminOrdersPage';

function Protected({ children }) {
  const { user, loading } = useAuth();

  if (loading) return <div className="page-loading">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function AdminOnly({ children }) {
  const { user } = useAuth();
  if (user?.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/"
            element={
              <Protected>
                <DashboardPage />
              </Protected>
            }
          />
          <Route
            path="/order/new"
            element={
              <Protected>
                <NewOrderPage />
              </Protected>
            }
          />
          <Route
            path="/order/:id"
            element={
              <Protected>
                <NewOrderPage />
              </Protected>
            }
          />
          <Route path="/admin" element={<Navigate to="/admin/orders" replace />} />
          <Route
            path="/admin/orders"
            element={
              <Protected>
                <AdminOnly>
                  <AdminOrdersPage />
                </AdminOnly>
              </Protected>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
