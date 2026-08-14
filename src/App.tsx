import { useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';
import { useRouter } from './hooks/useRouter';
import LoadingSpinner from './components/LoadingSpinner';
import HomePage from './pages/HomePage';
import DiscoveryPage from './pages/DiscoveryPage';
import RestaurantMenuPage from './pages/RestaurantMenuPage';
import CheckoutPage from './pages/CheckoutPage';
import OrderSuccessPage from './pages/OrderSuccessPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import RestaurantDashboard from './pages/restaurant/RestaurantDashboard';

function Router() {
  const { path, matchRoute, navigate } = useRouter();
  const { profile, loading } = useAuth();

  // Ensure hash is set on initial load
  useEffect(() => {
    if (!window.location.hash) window.location.hash = '/';
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl flex items-center justify-center">
            <span className="text-white text-2xl">🔥</span>
          </div>
          <LoadingSpinner size="md" />
        </div>
      </div>
    );
  }

  // Protected route guard
  const requireAuth = (role: string, element: JSX.Element) => {
    if (!profile) { navigate('/'); return <HomePage />; }
    if (profile.role !== role) { navigate('/'); return <HomePage />; }
    return element;
  };

  // Match /restaurant/:id
  const restaurantMatch = matchRoute('/restaurant/:id');
  if (restaurantMatch) return <RestaurantMenuPage restaurantId={restaurantMatch.id} />;

  // Match /order-success/:id
  const orderMatch = matchRoute('/order-success/:id');
  if (orderMatch) return <OrderSuccessPage orderId={orderMatch.id} />;

  switch (path) {
    case '/':
    case '':
      return <HomePage />;
    case '/discovery':
      return <DiscoveryPage />;
    case '/checkout':
      return <CheckoutPage />;
    case '/admin/dashboard':
      return requireAuth('admin', <AdminDashboard />);
    case '/restaurant-owner/dashboard':
      return requireAuth('restaurant_owner', <RestaurantDashboard />);
    default:
      return <HomePage />;
  }
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <Router />
      </CartProvider>
    </AuthProvider>
  );
}
