import { useEffect, useState } from 'react';
import { ArrowRight, Star, Clock, Truck, ChevronRight, Search, Flame } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Restaurant } from '../types';
import { useRouter } from '../hooks/useRouter';
import Footer from '../components/Footer';
import LoadingSpinner from '../components/LoadingSpinner';

const CATEGORIES = [
  { name: 'Pizza', emoji: '🍕', color: 'from-red-400 to-orange-400' },
  { name: 'Burgers', emoji: '🍔', color: 'from-yellow-400 to-orange-400' },
  { name: 'Indian', emoji: '🍛', color: 'from-orange-400 to-red-400' },
  { name: 'Japanese', emoji: '🍣', color: 'from-pink-400 to-red-400' },
  { name: 'Italian', emoji: '🍝', color: 'from-green-400 to-emerald-400' },
  { name: 'Thai', emoji: '🌶️', color: 'from-red-400 to-pink-400' },
];

const STEPS = [
  { icon: '📍', title: 'Choose Location', desc: 'Enter your delivery address to see nearby restaurants.' },
  { icon: '🍽️', title: 'Pick Your Food', desc: 'Browse menus, filter by cuisine, and add items to cart.' },
  { icon: '⚡', title: 'Fast Delivery', desc: 'Sit back and track your order in real-time.' },
];

export default function HomePage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const { navigate } = useRouter();

  useEffect(() => {
    supabase.from('restaurants').select('*').eq('status', 'approved').order('rating', { ascending: false }).limit(6)
      .then(({ data }) => { if (data) setRestaurants(data as Restaurant[]); setLoading(false); });
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate('/discovery');
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Hero */}
      <section className="relative min-h-[85vh] flex items-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-orange-600 via-orange-500 to-red-500" />
        <div className="absolute inset-0" style={{ backgroundImage: "url('https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=1920&h=1080&dpr=1')", backgroundSize: 'cover', backgroundPosition: 'center', opacity: 0.15 }} />
        <div className="absolute inset-0 bg-gradient-to-r from-orange-900/40 to-transparent" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-flex items-center gap-2 bg-white/20 text-white px-4 py-2 rounded-full text-sm font-medium mb-6">
              <Flame className="w-4 h-4" /> Delivered in 30 mins or less
            </div>
            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black text-white leading-tight mb-6">
              Food that <span className="text-yellow-300">ignites</span> your cravings
            </h1>
            <p className="text-xl text-orange-100 mb-10 max-w-lg leading-relaxed">
              Discover the best restaurants near you. Order in seconds, delivered at your door.
            </p>

            <form onSubmit={handleSearch} className="flex gap-3 max-w-lg">
              <div className="flex-1 relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search cuisine or restaurant..."
                  className="w-full pl-12 pr-4 py-4 rounded-2xl text-gray-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-yellow-400 shadow-lg"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-4 bg-yellow-400 hover:bg-yellow-500 text-gray-900 font-bold rounded-2xl shadow-lg transition-all hover:scale-105 flex items-center gap-2"
              >
                Find Food <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="flex items-center gap-6 mt-8">
              {[{ n: '500+', l: 'Restaurants' }, { n: '50k+', l: 'Happy Customers' }, { n: '4.8', l: 'App Rating' }].map(s => (
                <div key={s.l} className="text-center">
                  <p className="text-2xl font-black text-white">{s.n}</p>
                  <p className="text-xs text-orange-200">{s.l}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="hidden lg:grid grid-cols-2 gap-4">
            {[
              'https://images.pexels.com/photos/1633578/pexels-photo-1633578.jpeg?auto=compress&cs=tinysrgb&w=400&h=300',
              'https://images.pexels.com/photos/2098085/pexels-photo-2098085.jpeg?auto=compress&cs=tinysrgb&w=400&h=300',
              'https://images.pexels.com/photos/2673353/pexels-photo-2673353.jpeg?auto=compress&cs=tinysrgb&w=400&h=300',
              'https://images.pexels.com/photos/315755/pexels-photo-315755.jpeg?auto=compress&cs=tinysrgb&w=400&h=300',
            ].map((src, i) => (
              <div key={i} className={`rounded-3xl overflow-hidden shadow-2xl ${i === 0 ? 'row-span-2' : ''}`}>
                <img src={src} alt="food" className="w-full h-full object-cover" style={{ height: i === 0 ? '100%' : '180px' }} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-3xl font-black text-gray-900">Browse by Cuisine</h2>
              <p className="text-gray-500 mt-1">Find your favorite food</p>
            </div>
            <button onClick={() => navigate('/discovery')} className="flex items-center gap-1 text-orange-500 font-semibold hover:text-orange-600 transition-colors text-sm">
              View all <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-4">
            {CATEGORIES.map(cat => (
              <button
                key={cat.name}
                onClick={() => navigate('/discovery')}
                className="group flex flex-col items-center gap-3 p-4 bg-white rounded-2xl shadow-sm hover:shadow-md transition-all hover:-translate-y-1"
              >
                <div className={`w-14 h-14 bg-gradient-to-br ${cat.color} rounded-2xl flex items-center justify-center text-2xl shadow-sm group-hover:scale-110 transition-transform`}>
                  {cat.emoji}
                </div>
                <span className="text-sm font-semibold text-gray-700">{cat.name}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Restaurants */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-3xl font-black text-gray-900">Featured Restaurants</h2>
              <p className="text-gray-500 mt-1">Top picks in your area</p>
            </div>
            <button onClick={() => navigate('/discovery')} className="flex items-center gap-1 text-orange-500 font-semibold hover:text-orange-600 transition-colors text-sm">
              View all <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {loading ? (
            <div className="flex justify-center py-12"><LoadingSpinner size="lg" /></div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {restaurants.map(r => (
                <button
                  key={r.id}
                  onClick={() => navigate(`/restaurant/${r.id}`)}
                  className="group bg-white rounded-3xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden text-left hover:-translate-y-1"
                >
                  <div className="relative h-48 overflow-hidden">
                    <img
                      src={r.banner_url ?? r.logo_url ?? 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=800&h=400'}
                      alt={r.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                    <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-2.5 py-1 rounded-full flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
                      <span className="text-xs font-bold text-gray-800">{r.rating}</span>
                    </div>
                    <div className="absolute bottom-3 left-3">
                      <span className="bg-orange-500 text-white text-xs font-semibold px-3 py-1 rounded-full">{r.cuisine_type}</span>
                    </div>
                  </div>
                  <div className="p-5">
                    <h3 className="text-lg font-bold text-gray-900 group-hover:text-orange-500 transition-colors">{r.name}</h3>
                    <p className="text-sm text-gray-500 mt-1 line-clamp-2">{r.description}</p>
                    <div className="flex items-center gap-4 mt-4 text-xs text-gray-500">
                      <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{r.delivery_time}</span>
                      <span className="flex items-center gap-1"><Truck className="w-3.5 h-3.5" />${r.delivery_fee} delivery</span>
                      <span className="flex items-center gap-1"><Star className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />{r.review_count} reviews</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          <div className="text-center mt-10">
            <button
              onClick={() => navigate('/discovery')}
              className="inline-flex items-center gap-2 px-8 py-4 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-2xl transition-colors shadow-md"
            >
              Explore All Restaurants <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-16 bg-gradient-to-br from-gray-900 to-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-black text-white mb-3">How FlameEats Works</h2>
            <p className="text-gray-400 max-w-xl mx-auto">Getting your favorite food delivered has never been easier</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {STEPS.map((step, i) => (
              <div key={i} className="text-center group">
                <div className="w-20 h-20 bg-orange-500/20 rounded-3xl flex items-center justify-center text-4xl mx-auto mb-5 group-hover:bg-orange-500/30 transition-colors">
                  {step.icon}
                </div>
                <div className="w-7 h-7 bg-orange-500 text-white text-sm font-bold rounded-full flex items-center justify-center mx-auto mb-4">{i + 1}</div>
                <h3 className="text-lg font-bold text-white mb-2">{step.title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
