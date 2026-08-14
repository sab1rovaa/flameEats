import { useEffect, useState, useMemo } from 'react';
import { Search, Star, Clock, Truck, SlidersHorizontal, X, ChevronDown } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Restaurant } from '../types';
import { useRouter } from '../hooks/useRouter';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import LoadingSpinner from '../components/LoadingSpinner';

const CUISINE_FILTERS = ['All', 'Italian', 'American', 'Indian', 'Japanese', 'Thai'];
const SORT_OPTIONS = [
  { value: 'rating', label: 'Top Rated' },
  { value: 'delivery_time', label: 'Fastest Delivery' },
  { value: 'delivery_fee', label: 'Lowest Delivery Fee' },
];

export default function DiscoveryPage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [cuisine, setCuisine] = useState('All');
  const [sortBy, setSortBy] = useState('rating');
  const [maxFee, setMaxFee] = useState(10);
  const [minRating, setMinRating] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const { navigate } = useRouter();

  useEffect(() => {
    supabase.from('restaurants').select('*').eq('status', 'approved')
      .then(({ data }) => { if (data) setRestaurants(data as Restaurant[]); setLoading(false); });
  }, []);

  const filtered = useMemo(() => {
    let list = restaurants.filter(r => {
      const matchSearch = !search || r.name.toLowerCase().includes(search.toLowerCase()) || r.cuisine_type?.toLowerCase().includes(search.toLowerCase());
      const matchCuisine = cuisine === 'All' || r.cuisine_type === cuisine;
      const matchFee = r.delivery_fee <= maxFee;
      const matchRating = r.rating >= minRating;
      return matchSearch && matchCuisine && matchFee && matchRating;
    });
    if (sortBy === 'rating') list = [...list].sort((a, b) => b.rating - a.rating);
    else if (sortBy === 'delivery_fee') list = [...list].sort((a, b) => a.delivery_fee - b.delivery_fee);
    else if (sortBy === 'delivery_time') list = [...list].sort((a, b) => parseInt(a.delivery_time) - parseInt(b.delivery_time));
    return list;
  }, [restaurants, search, cuisine, sortBy, maxFee, minRating]);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="pt-16">
        {/* Header */}
        <div className="bg-gradient-to-r from-orange-500 to-red-500 py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h1 className="text-3xl font-black text-white mb-6">Restaurants Near You</h1>
            <div className="flex gap-3 flex-wrap">
              <div className="flex-1 min-w-64 relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search restaurants or cuisines..."
                  className="w-full pl-12 pr-4 py-3 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400 shadow-sm"
                />
                {search && (
                  <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={e => setSortBy(e.target.value)}
                  className="appearance-none pl-4 pr-10 py-3 bg-white rounded-2xl text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-yellow-400 shadow-sm cursor-pointer"
                >
                  {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
              <button
                onClick={() => setShowFilters(v => !v)}
                className={`flex items-center gap-2 px-4 py-3 rounded-2xl text-sm font-medium shadow-sm transition-colors ${showFilters ? 'bg-gray-800 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
              >
                <SlidersHorizontal className="w-4 h-4" /> Filters
              </button>
            </div>

            {showFilters && (
              <div className="mt-4 bg-white rounded-2xl p-5 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <p className="text-sm font-semibold text-gray-700 mb-3">Max Delivery Fee: ${maxFee.toFixed(2)}</p>
                  <input type="range" min={0} max={10} step={0.5} value={maxFee} onChange={e => setMaxFee(Number(e.target.value))} className="w-full accent-orange-500" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-700 mb-3">Minimum Rating: {minRating === 0 ? 'Any' : `${minRating}+`}</p>
                  <div className="flex gap-2">
                    {[0, 3.5, 4.0, 4.5].map(v => (
                      <button key={v} onClick={() => setMinRating(v)} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${minRating === v ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                        {v === 0 ? 'Any' : `${v}+`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Cuisine tabs */}
        <div className="bg-white border-b border-gray-100 sticky top-16 z-30 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex gap-1 overflow-x-auto py-3 scrollbar-hide">
              {CUISINE_FILTERS.map(c => (
                <button
                  key={c}
                  onClick={() => setCuisine(c)}
                  className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${cuisine === c ? 'bg-orange-500 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'}`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {loading ? (
            <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-5xl mb-4">🍽️</p>
              <h3 className="text-xl font-bold text-gray-700 mb-2">No restaurants found</h3>
              <p className="text-gray-500">Try adjusting your search or filters</p>
              <button onClick={() => { setSearch(''); setCuisine('All'); setMinRating(0); setMaxFee(10); }} className="mt-4 px-6 py-3 bg-orange-500 text-white rounded-xl font-medium hover:bg-orange-600 transition-colors">
                Clear Filters
              </button>
            </div>
          ) : (
            <>
              <p className="text-sm text-gray-500 mb-6">{filtered.length} restaurant{filtered.length !== 1 ? 's' : ''} found</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filtered.map(r => (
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
                      <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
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
                        <span className="flex items-center gap-1"><Truck className="w-3.5 h-3.5" />${r.delivery_fee}</span>
                        <span className="text-orange-500 font-medium">Min: ${r.min_order}</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
}
