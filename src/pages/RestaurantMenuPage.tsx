import { useEffect, useState } from 'react';
import { Star, Clock, Truck, Plus, Minus, ShoppingCart, ArrowLeft, Phone, MapPin } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Restaurant, MenuItem } from '../types';
import { useRouter } from '../hooks/useRouter';
import { useCart } from '../contexts/CartContext';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import LoadingSpinner from '../components/LoadingSpinner';
import CartOverlay from '../components/CartOverlay';

export default function RestaurantMenuPage({ restaurantId }: { restaurantId: string }) {
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('');
  const [showCart, setShowCart] = useState(false);
  const { navigate } = useRouter();
  const { items, addItem, updateQuantity, totalItems } = useCart();

  const getQty = (id: string) => items.find(i => i.menuItem.id === id)?.quantity ?? 0;

  useEffect(() => {
    const load = async () => {
      const [{ data: r }, { data: m }] = await Promise.all([
        supabase.from('restaurants').select('*').eq('id', restaurantId).maybeSingle(),
        supabase.from('menu_items').select('*').eq('restaurant_id', restaurantId).eq('available', true).order('category'),
      ]);
      if (r) setRestaurant(r as Restaurant);
      if (m) { setMenuItems(m as MenuItem[]); if (m.length > 0) setActiveCategory((m as MenuItem[])[0].category); }
      setLoading(false);
    };
    load();
  }, [restaurantId]);

  const categories = [...new Set(menuItems.map(i => i.category))];
  const filtered = activeCategory ? menuItems.filter(i => i.category === activeCategory) : menuItems;

  if (loading) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <LoadingSpinner size="lg" />
    </div>
  );

  if (!restaurant) return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-4">
      <p className="text-xl font-bold text-gray-700">Restaurant not found</p>
      <button onClick={() => navigate('/discovery')} className="px-6 py-3 bg-orange-500 text-white rounded-xl font-medium hover:bg-orange-600 transition-colors">
        Browse Restaurants
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="pt-16">
        {/* Banner */}
        <div className="relative h-64 sm:h-80 overflow-hidden">
          <img
            src={restaurant.banner_url ?? restaurant.logo_url ?? 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=1200&h=400'}
            alt={restaurant.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
          <button onClick={() => navigate('/discovery')} className="absolute top-6 left-6 flex items-center gap-2 bg-white/20 backdrop-blur-sm text-white px-4 py-2 rounded-xl hover:bg-white/30 transition-colors text-sm font-medium">
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <div className="absolute bottom-0 left-0 right-0 p-6">
            <div className="max-w-7xl mx-auto flex items-end justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="bg-orange-500 text-white text-xs font-semibold px-3 py-1 rounded-full">{restaurant.cuisine_type}</span>
                  <span className="bg-green-500 text-white text-xs font-semibold px-3 py-1 rounded-full">Open Now</span>
                </div>
                <h1 className="text-3xl font-black text-white">{restaurant.name}</h1>
                <p className="text-gray-300 mt-1 text-sm max-w-xl">{restaurant.description}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Info bar */}
        <div className="bg-white border-b border-gray-100 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex flex-wrap items-center gap-6 text-sm">
              <span className="flex items-center gap-1.5 text-gray-600"><Star className="w-4 h-4 text-yellow-400 fill-yellow-400" /><strong className="text-gray-900">{restaurant.rating}</strong> ({restaurant.review_count} reviews)</span>
              <span className="flex items-center gap-1.5 text-gray-600"><Clock className="w-4 h-4 text-orange-500" />{restaurant.delivery_time}</span>
              <span className="flex items-center gap-1.5 text-gray-600"><Truck className="w-4 h-4 text-orange-500" />${restaurant.delivery_fee} delivery fee</span>
              {restaurant.address && <span className="flex items-center gap-1.5 text-gray-600"><MapPin className="w-4 h-4 text-orange-500" />{restaurant.address}</span>}
              {restaurant.phone && <span className="flex items-center gap-1.5 text-gray-600"><Phone className="w-4 h-4 text-orange-500" />{restaurant.phone}</span>}
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex gap-8">
            {/* Sidebar categories */}
            <div className="hidden lg:block w-48 flex-shrink-0">
              <div className="sticky top-32 space-y-1">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Menu</p>
                {categories.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`w-full text-left px-3 py-2 rounded-xl text-sm font-medium transition-colors ${activeCategory === cat ? 'bg-orange-500 text-white' : 'text-gray-600 hover:bg-gray-100'}`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 min-w-0">
              {/* Category tabs (mobile) */}
              <div className="lg:hidden flex gap-2 overflow-x-auto pb-4 scrollbar-hide mb-6">
                {categories.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${activeCategory === cat ? 'bg-orange-500 text-white' : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'}`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <h2 className="text-xl font-bold text-gray-900 mb-6">{activeCategory || 'All Items'}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filtered.map(item => {
                  const qty = getQty(item.id);
                  return (
                    <div key={item.id} className="bg-white rounded-2xl shadow-sm hover:shadow-md transition-shadow flex gap-4 p-4">
                      {item.image_url && (
                        <img src={item.image_url} alt={item.name} className="w-24 h-24 object-cover rounded-xl flex-shrink-0" />
                      )}
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-semibold text-gray-900 text-sm leading-tight">{item.name}</h3>
                            {item.featured && <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full font-medium flex-shrink-0">Popular</span>}
                          </div>
                          <p className="text-xs text-gray-500 mt-1 line-clamp-2">{item.description}</p>
                        </div>
                        <div className="flex items-center justify-between mt-3">
                          <span className="text-base font-bold text-gray-900">${item.price.toFixed(2)}</span>
                          {qty === 0 ? (
                            <button
                              onClick={() => addItem(item, restaurant.id, restaurant.name)}
                              className="flex items-center gap-1.5 px-3 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold rounded-xl transition-colors"
                            >
                              <Plus className="w-4 h-4" /> Add
                            </button>
                          ) : (
                            <div className="flex items-center gap-2 bg-orange-50 rounded-xl p-1">
                              <button onClick={() => updateQuantity(item.id, qty - 1)} className="w-7 h-7 flex items-center justify-center bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors">
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="w-5 text-center font-bold text-orange-600 text-sm">{qty}</span>
                              <button onClick={() => addItem(item, restaurant.id, restaurant.name)} className="w-7 h-7 flex items-center justify-center bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors">
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {totalItems > 0 && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40">
            <button
              onClick={() => setShowCart(true)}
              className="flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-bold rounded-2xl shadow-2xl transition-all hover:scale-105"
            >
              <span className="bg-white/30 rounded-lg w-7 h-7 flex items-center justify-center text-sm font-black">{totalItems}</span>
              <ShoppingCart className="w-5 h-5" />
              View Cart
            </button>
          </div>
        )}
      </div>
      <Footer />
      {showCart && <CartOverlay onClose={() => setShowCart(false)} />}
    </div>
  );
}
