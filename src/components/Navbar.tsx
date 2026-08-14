import { useState } from 'react';
import { ShoppingCart, Flame, Menu, X, User, LogOut, LayoutDashboard, ChevronDown } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { useRouter } from '../hooks/useRouter';
import AuthModal from './AuthModal';

export default function Navbar() {
  const { profile, signOut } = useAuth();
  const { totalItems } = useCart();
  const { navigate } = useRouter();
  const [showAuth, setShowAuth] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const getDashboardPath = () => {
    if (!profile) return '/';
    if (profile.role === 'admin') return '/admin/dashboard';
    if (profile.role === 'restaurant_owner') return '/restaurant-owner/dashboard';
    return '/orders';
  };

  const handleSignOut = async () => {
    await signOut();
    setShowDropdown(false);
    navigate('/');
  };

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <button onClick={() => navigate('/')} className="flex items-center gap-2 group">
              <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-red-500 rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform">
                <Flame className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-gray-900">Flame<span className="text-orange-500">Eats</span></span>
            </button>

            <div className="hidden md:flex items-center gap-8">
              <button onClick={() => navigate('/discovery')} className="text-gray-600 hover:text-orange-500 font-medium transition-colors">Restaurants</button>
              <button onClick={() => navigate('/discovery')} className="text-gray-600 hover:text-orange-500 font-medium transition-colors">Cuisines</button>
              {profile?.role === 'admin' && (
                <button onClick={() => navigate('/admin/dashboard')} className="text-gray-600 hover:text-orange-500 font-medium transition-colors">Admin</button>
              )}
              {profile?.role === 'restaurant_owner' && (
                <button onClick={() => navigate('/restaurant-owner/dashboard')} className="text-gray-600 hover:text-orange-500 font-medium transition-colors">My Restaurant</button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate('/checkout')}
                className="relative p-2 text-gray-600 hover:text-orange-500 hover:bg-orange-50 rounded-xl transition-all"
              >
                <ShoppingCart className="w-5 h-5" />
                {totalItems > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-orange-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                    {totalItems}
                  </span>
                )}
              </button>

              {profile ? (
                <div className="relative">
                  <button
                    onClick={() => setShowDropdown(v => !v)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-gray-50 transition-colors"
                  >
                    <div className="w-8 h-8 bg-gradient-to-br from-orange-400 to-red-400 rounded-full flex items-center justify-center">
                      <span className="text-white text-sm font-semibold">
                        {profile.full_name?.[0]?.toUpperCase() ?? 'U'}
                      </span>
                    </div>
                    <span className="hidden sm:block text-sm font-medium text-gray-700 max-w-[100px] truncate">
                      {profile.full_name ?? 'User'}
                    </span>
                    <ChevronDown className="w-4 h-4 text-gray-400" />
                  </button>

                  {showDropdown && (
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-gray-100 py-1 z-50">
                      <div className="px-4 py-2 border-b border-gray-50">
                        <p className="text-xs text-gray-400 uppercase tracking-wide">{profile.role.replace('_', ' ')}</p>
                        <p className="text-sm font-medium text-gray-800 truncate">{profile.full_name}</p>
                      </div>
                      <button
                        onClick={() => { navigate(getDashboardPath()); setShowDropdown(false); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-orange-50 hover:text-orange-600 transition-colors"
                      >
                        <LayoutDashboard className="w-4 h-4" />
                        Dashboard
                      </button>
                      <button
                        onClick={handleSignOut}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  onClick={() => setShowAuth(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-xl transition-colors shadow-sm"
                >
                  <User className="w-4 h-4" />
                  Sign In
                </button>
              )}

              <button
                className="md:hidden p-2 text-gray-600 hover:text-orange-500"
                onClick={() => setMobileOpen(v => !v)}
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-gray-100 bg-white px-4 py-3 space-y-1">
            <button onClick={() => { navigate('/discovery'); setMobileOpen(false); }} className="w-full text-left px-3 py-2 text-gray-700 hover:text-orange-500 hover:bg-orange-50 rounded-lg transition-colors font-medium">Restaurants</button>
            {profile?.role === 'admin' && (
              <button onClick={() => { navigate('/admin/dashboard'); setMobileOpen(false); }} className="w-full text-left px-3 py-2 text-gray-700 hover:text-orange-500 hover:bg-orange-50 rounded-lg transition-colors font-medium">Admin</button>
            )}
            {profile?.role === 'restaurant_owner' && (
              <button onClick={() => { navigate('/restaurant-owner/dashboard'); setMobileOpen(false); }} className="w-full text-left px-3 py-2 text-gray-700 hover:text-orange-500 hover:bg-orange-50 rounded-lg transition-colors font-medium">My Restaurant</button>
            )}
          </div>
        )}
      </nav>

      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}

      {showDropdown && (
        <div className="fixed inset-0 z-30" onClick={() => setShowDropdown(false)} />
      )}
    </>
  );
}
