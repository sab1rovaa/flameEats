import { useEffect, useState, useCallback } from 'react';
import {
  LayoutDashboard, UtensilsCrossed, ShoppingBag, TrendingUp, LogOut, Flame,
  Plus, Edit2, Trash2, CheckCircle, Clock, Truck, XCircle, DollarSign,
  Save, X, RefreshCw, Package, BarChart3, ImagePlus, Upload
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from '../../hooks/useRouter';
import { Restaurant, MenuItem, Order, Transaction } from '../../types';
import LoadingSpinner from '../../components/LoadingSpinner';

type Tab = 'overview' | 'profile' | 'menu' | 'orders' | 'sales';

const ORDER_STATUSES = ['pending', 'accepted', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'] as const;
const STATUS_LABELS: Record<string, string> = {
  pending: 'Pending', accepted: 'Accepted', preparing: 'Preparing',
  out_for_delivery: 'Out for Delivery', delivered: 'Delivered', cancelled: 'Cancelled',
};
const STATUS_NEXT: Record<string, string> = {
  pending: 'accepted', accepted: 'preparing', preparing: 'out_for_delivery', out_for_delivery: 'delivered',
};
const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700', accepted: 'bg-blue-100 text-blue-700',
  preparing: 'bg-orange-100 text-orange-700', out_for_delivery: 'bg-purple-100 text-purple-700',
  delivered: 'bg-green-100 text-green-700', cancelled: 'bg-red-100 text-red-700',
};

interface MenuForm { name: string; description: string; price: string; category: string; image_url: string; available: boolean; featured: boolean; imageFile: File | null; }
const EMPTY_FORM: MenuForm = { name: '', description: '', price: '', category: '', image_url: '', available: true, featured: false, imageFile: null };

export default function RestaurantDashboard() {
  const { user, profile, signOut } = useAuth();
  const { navigate } = useRouter();
  const [tab, setTab] = useState<Tab>('overview');
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Profile form
  const [profileForm, setProfileForm] = useState<Partial<Restaurant>>({});
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [creatingRestaurant, setCreatingRestaurant] = useState(false);

  // Menu form
  const [showMenuForm, setShowMenuForm] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [menuForm, setMenuForm] = useState<MenuForm>(EMPTY_FORM);
  const [menuSaving, setMenuSaving] = useState(false);
  const [menuFilter, setMenuFilter] = useState('all');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data: r } = await supabase.from('restaurants').select('*').eq('owner_id', user.id).maybeSingle();
    if (r) {
      setRestaurant(r as Restaurant);
      setProfileForm(r as Restaurant);
      const [{ data: m }, { data: o }, { data: t }] = await Promise.all([
        supabase.from('menu_items').select('*').eq('restaurant_id', r.id).order('category'),
        supabase.from('orders').select('*, order_items(*)').eq('restaurant_id', r.id).order('created_at', { ascending: false }),
        supabase.from('transactions').select('*').eq('restaurant_id', r.id).order('created_at', { ascending: false }),
      ]);
      if (m) setMenuItems(m as MenuItem[]);
      if (o) setOrders(o as unknown as Order[]);
      if (t) setTransactions(t as Transaction[]);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => { load(); }, [load]);

  const createRestaurant = async () => {
    if (!user) return;
    setCreatingRestaurant(true);
    const { data } = await supabase.from('restaurants').insert({
      owner_id: user.id,
      name: profile?.full_name ? `${profile.full_name}'s Restaurant` : 'My Restaurant',
      status: 'pending',
    }).select().single();
    if (data) { setRestaurant(data as Restaurant); setProfileForm(data as Restaurant); }
    setCreatingRestaurant(false);
  };

  const saveProfile = async () => {
    if (!restaurant) return;
    setProfileSaving(true);
    const { error } = await supabase.from('restaurants').update({
      name: profileForm.name, description: profileForm.description, cuisine_type: profileForm.cuisine_type,
      address: profileForm.address, city: profileForm.city, phone: profileForm.phone, email: profileForm.email,
      logo_url: profileForm.logo_url, banner_url: profileForm.banner_url,
      delivery_fee: profileForm.delivery_fee, delivery_time: profileForm.delivery_time, min_order: profileForm.min_order,
      updated_at: new Date().toISOString(),
    }).eq('id', restaurant.id);
    setProfileMsg(error ? 'Failed to save.' : 'Saved successfully!');
    setTimeout(() => setProfileMsg(''), 3000);
    if (!error) await load();
    setProfileSaving(false);
  };

  const openMenuForm = (item?: MenuItem) => {
    if (item) {
      setEditingItem(item);
      setMenuForm({ name: item.name, description: item.description ?? '', price: String(item.price), category: item.category, image_url: item.image_url ?? '', available: item.available, featured: item.featured, imageFile: null });
      setImagePreview(item.image_url ?? null);
    } else {
      setEditingItem(null);
      setMenuForm(EMPTY_FORM);
      setImagePreview(null);
    }
    setShowMenuForm(true);
  };

  const saveMenuItem = async () => {
    if (!restaurant || !menuForm.name || !menuForm.price || !menuForm.category) return;
    setMenuSaving(true);
    setUploading(true);

    let imageUrl = menuForm.image_url;

    if (menuForm.imageFile) {
      const ext = menuForm.imageFile.name.split('.').pop() ?? 'jpg';
      const filePath = `${restaurant.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from('menu-images')
        .upload(filePath, menuForm.imageFile, { cacheControl: '3600', upsert: false });
      if (uploadErr) {
        setMenuSaving(false);
        setUploading(false);
        return;
      }
      const { data: urlData } = supabase.storage.from('menu-images').getPublicUrl(filePath);
      imageUrl = urlData.publicUrl;
    }

    setUploading(false);
    const payload = { restaurant_id: restaurant.id, name: menuForm.name, description: menuForm.description || null, price: parseFloat(menuForm.price), category: menuForm.category, image_url: imageUrl || null, available: menuForm.available, featured: menuForm.featured, updated_at: new Date().toISOString() };
    if (editingItem) {
      await supabase.from('menu_items').update(payload).eq('id', editingItem.id);
    } else {
      await supabase.from('menu_items').insert(payload);
    }
    await load();
    setShowMenuForm(false);
    setImagePreview(null);
    setMenuSaving(false);
  };

  const deleteMenuItem = async (id: string) => {
    if (!window.confirm('Delete this menu item?')) return;
    setActionLoading(id);
    await supabase.from('menu_items').delete().eq('id', id);
    setMenuItems(prev => prev.filter(i => i.id !== id));
    setActionLoading(null);
  };

  const updateOrderStatus = async (orderId: string, status: string) => {
    setActionLoading(orderId);
    await supabase.from('orders').update({ status, updated_at: new Date().toISOString() }).eq('id', orderId);
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: status as Order['status'] } : o));
    setActionLoading(null);
  };

  const totalRevenue = transactions.filter(t => t.status === 'completed').reduce((s, t) => s + t.net_amount, 0);
  const totalCommission = transactions.filter(t => t.status === 'completed').reduce((s, t) => s + t.commission_amount, 0);
  const weeklyData = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const ds = d.toISOString().slice(0, 10);
    return transactions.filter(t => t.created_at?.startsWith(ds) && t.status === 'completed').reduce((s, t) => s + t.net_amount, 0);
  });
  const categories = ['all', ...new Set(menuItems.map(i => i.category))];
  const filteredMenu = menuFilter === 'all' ? menuItems : menuItems.filter(i => i.category === menuFilter);
  const pendingOrders = orders.filter(o => ['pending', 'accepted', 'preparing', 'out_for_delivery'].includes(o.status));

  const TABS: { id: Tab; label: string; icon: React.ElementType; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'profile', label: 'Profile', icon: Flame },
    { id: 'menu', label: 'Menu', icon: UtensilsCrossed },
    { id: 'orders', label: 'Orders', icon: ShoppingBag, badge: pendingOrders.length },
    { id: 'sales', label: 'Sales', icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-gray-900 text-white flex flex-col fixed h-full z-40">
        <div className="p-6 border-b border-gray-800">
          <button onClick={() => navigate('/')} className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-red-500 rounded-lg flex items-center justify-center">
              <Flame className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold">Flame<span className="text-orange-400">Eats</span></span>
          </button>
          <div className="mt-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-orange-500 rounded-full flex items-center justify-center text-sm font-bold">
                {profile?.full_name?.[0]?.toUpperCase() ?? 'R'}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{restaurant?.name ?? 'My Restaurant'}</p>
                <p className="text-xs text-gray-400">{restaurant?.status === 'approved' ? '✓ Active' : restaurant?.status === 'pending' ? '⏳ Pending' : restaurant ? '✗ Rejected' : 'No restaurant'}</p>
              </div>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {TABS.map(({ id, label, icon: Icon, badge }) => (
            <button key={id} onClick={() => setTab(id)} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${tab === id ? 'bg-orange-500 text-white' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`}>
              <Icon className="w-5 h-5" />{label}
              {badge ? <span className="ml-auto bg-red-500 text-white text-xs font-bold px-1.5 py-0.5 rounded-full">{badge}</span> : null}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-gray-800">
          <button onClick={() => load()} className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm text-gray-400 hover:bg-gray-800 hover:text-white transition-all mb-1">
            <RefreshCw className="w-4 h-4" />Refresh
          </button>
          <button onClick={async () => { await signOut(); navigate('/'); }} className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm text-gray-400 hover:bg-gray-800 hover:text-red-400 transition-all">
            <LogOut className="w-4 h-4" />Sign Out
          </button>
        </div>
      </aside>

      <main className="ml-64 flex-1 p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-black text-gray-900">{TABS.find(t => t.id === tab)?.label}</h1>
            <p className="text-sm text-gray-500 mt-0.5">Restaurant Owner Dashboard</p>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>
        ) : !restaurant ? (
          <div className="max-w-md mx-auto text-center py-20">
            <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-5">
              <UtensilsCrossed className="w-10 h-10 text-orange-500" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">No Restaurant Yet</h2>
            <p className="text-gray-500 mb-6">Create your restaurant profile to start receiving orders</p>
            <button onClick={createRestaurant} disabled={creatingRestaurant} className="px-8 py-4 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-2xl transition-colors disabled:opacity-60">
              {creatingRestaurant ? 'Creating...' : 'Create My Restaurant'}
            </button>
          </div>
        ) : (
          <>
            {/* OVERVIEW */}
            {tab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { icon: DollarSign, label: 'Net Revenue', value: `$${totalRevenue.toFixed(2)}`, color: 'bg-green-500' },
                    { icon: ShoppingBag, label: 'Total Orders', value: orders.length, color: 'bg-blue-500' },
                    { icon: CheckCircle, label: 'Delivered', value: orders.filter(o => o.status === 'delivered').length, color: 'bg-orange-500' },
                    { icon: Clock, label: 'Active Orders', value: pendingOrders.length, color: 'bg-purple-500' },
                  ].map(s => (
                    <div key={s.label} className="bg-white rounded-2xl p-5 shadow-sm">
                      <div className={`w-10 h-10 ${s.color} rounded-xl flex items-center justify-center mb-3`}><s.icon className="w-5 h-5 text-white" /></div>
                      <p className="text-2xl font-black text-gray-900">{s.value}</p>
                      <p className="text-sm text-gray-500">{s.label}</p>
                    </div>
                  ))}
                </div>

                {/* Recent orders */}
                <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                    <h3 className="font-bold text-gray-900">Recent Orders</h3>
                    <button onClick={() => setTab('orders')} className="text-sm text-orange-500 font-medium hover:text-orange-600">View all</button>
                  </div>
                  {orders.length === 0 ? (
                    <div className="py-12 text-center text-gray-400"><Package className="w-10 h-10 mx-auto mb-2 text-gray-200" /><p>No orders yet</p></div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead><tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                          <th className="px-6 py-3 text-left">Customer</th>
                          <th className="px-6 py-3 text-left">Items</th>
                          <th className="px-6 py-3 text-left">Total</th>
                          <th className="px-6 py-3 text-left">Status</th>
                          <th className="px-6 py-3 text-left">Time</th>
                        </tr></thead>
                        <tbody className="divide-y divide-gray-50">
                          {orders.slice(0, 6).map(o => (
                            <tr key={o.id} className="hover:bg-gray-50 transition-colors">
                              <td className="px-6 py-4"><p className="text-sm font-medium text-gray-900">{o.customer_name}</p></td>
                              <td className="px-6 py-4 text-xs text-gray-500">{(o.order_items ?? []).length} item(s)</td>
                              <td className="px-6 py-4 text-sm font-bold text-gray-900">${o.total.toFixed(2)}</td>
                              <td className="px-6 py-4"><span className={`inline-flex px-2 py-1 rounded-full text-xs font-semibold ${STATUS_COLORS[o.status]}`}>{STATUS_LABELS[o.status]}</span></td>
                              <td className="px-6 py-4 text-xs text-gray-400">{new Date(o.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* PROFILE */}
            {tab === 'profile' && (
              <div className="max-w-2xl">
                {restaurant.status === 'pending' && (
                  <div className="mb-6 px-4 py-3 bg-yellow-50 border border-yellow-200 rounded-2xl flex items-center gap-3">
                    <Clock className="w-5 h-5 text-yellow-500 flex-shrink-0" />
                    <p className="text-sm text-yellow-700">Your restaurant is pending admin approval. Once approved it will be visible to customers.</p>
                  </div>
                )}
                {restaurant.status === 'rejected' && (
                  <div className="mb-6 px-4 py-3 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-3">
                    <XCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
                    <p className="text-sm text-red-700">Your restaurant was rejected. Please update your details and contact support.</p>
                  </div>
                )}
                <div className="bg-white rounded-3xl p-6 shadow-sm space-y-5">
                  <h2 className="text-lg font-bold text-gray-900">Restaurant Information</h2>
                  <div className="grid sm:grid-cols-2 gap-4">
                    {[
                      { label: 'Restaurant Name', key: 'name', placeholder: 'e.g. The Tasty Place' },
                      { label: 'Cuisine Type', key: 'cuisine_type', placeholder: 'e.g. Italian' },
                      { label: 'Phone', key: 'phone', placeholder: '+1 555-0100' },
                      { label: 'Email', key: 'email', placeholder: 'restaurant@example.com' },
                      { label: 'Address', key: 'address', placeholder: '123 Main St' },
                      { label: 'City', key: 'city', placeholder: 'New York' },
                    ].map(({ label, key, placeholder }) => (
                      <div key={key}>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">{label}</label>
                        <input type="text" value={(profileForm as any)[key] ?? ''} onChange={e => setProfileForm(p => ({ ...p, [key]: e.target.value }))} placeholder={placeholder} className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 transition-all" />
                      </div>
                    ))}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Description</label>
                    <textarea value={profileForm.description ?? ''} onChange={e => setProfileForm(p => ({ ...p, description: e.target.value }))} rows={3} placeholder="Tell customers about your restaurant..." className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 resize-none transition-all" />
                  </div>
                  <div className="grid sm:grid-cols-3 gap-4">
                    {[
                      { label: 'Delivery Fee ($)', key: 'delivery_fee', type: 'number', placeholder: '2.99' },
                      { label: 'Delivery Time', key: 'delivery_time', type: 'text', placeholder: '30-45 min' },
                      { label: 'Min Order ($)', key: 'min_order', type: 'number', placeholder: '15' },
                    ].map(({ label, key, type, placeholder }) => (
                      <div key={key}>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">{label}</label>
                        <input type={type} value={(profileForm as any)[key] ?? ''} onChange={e => setProfileForm(p => ({ ...p, [key]: type === 'number' ? parseFloat(e.target.value) : e.target.value }))} placeholder={placeholder} className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 transition-all" />
                      </div>
                    ))}
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">Logo URL</label>
                      <input type="url" value={profileForm.logo_url ?? ''} onChange={e => setProfileForm(p => ({ ...p, logo_url: e.target.value }))} placeholder="https://..." className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 transition-all" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">Banner URL</label>
                      <input type="url" value={profileForm.banner_url ?? ''} onChange={e => setProfileForm(p => ({ ...p, banner_url: e.target.value }))} placeholder="https://..." className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 transition-all" />
                    </div>
                  </div>
                  <div className="flex items-center gap-3 pt-2">
                    <button onClick={saveProfile} disabled={profileSaving} className="flex items-center gap-2 px-6 py-3 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-xl transition-colors disabled:opacity-60">
                      <Save className="w-4 h-4" />{profileSaving ? 'Saving...' : 'Save Changes'}
                    </button>
                    {profileMsg && <span className={`text-sm font-medium ${profileMsg.includes('success') ? 'text-green-600' : 'text-red-500'}`}>{profileMsg}</span>}
                  </div>
                </div>
              </div>
            )}

            {/* MENU */}
            {tab === 'menu' && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="flex gap-2 overflow-x-auto">
                    {categories.map(cat => (
                      <button key={cat} onClick={() => setMenuFilter(cat)} className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${menuFilter === cat ? 'bg-orange-500 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'}`}>
                        {cat === 'all' ? `All (${menuItems.length})` : cat}
                      </button>
                    ))}
                  </div>
                  <button onClick={() => openMenuForm()} className="flex items-center gap-2 px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-xl transition-colors text-sm">
                    <Plus className="w-4 h-4" />Add Item
                  </button>
                </div>

                {filteredMenu.length === 0 ? (
                  <div className="text-center py-20 bg-white rounded-2xl">
                    <UtensilsCrossed className="w-12 h-12 mx-auto mb-3 text-gray-200" />
                    <p className="text-gray-500 font-medium">No menu items yet</p>
                    <button onClick={() => openMenuForm()} className="mt-4 px-6 py-3 bg-orange-500 text-white rounded-xl font-medium text-sm hover:bg-orange-600 transition-colors">Add Your First Item</button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredMenu.map(item => (
                      <div key={item.id} className="bg-white rounded-2xl shadow-sm overflow-hidden group">
                        <div className="relative h-36">
                          <img src={item.image_url ?? 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=400&h=200'} alt={item.name} className="w-full h-full object-cover" />
                          <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => openMenuForm(item)} className="w-8 h-8 bg-white rounded-lg flex items-center justify-center shadow-md hover:bg-orange-50 transition-colors"><Edit2 className="w-3.5 h-3.5 text-orange-500" /></button>
                            <button onClick={() => deleteMenuItem(item.id)} disabled={actionLoading === item.id} className="w-8 h-8 bg-white rounded-lg flex items-center justify-center shadow-md hover:bg-red-50 transition-colors"><Trash2 className="w-3.5 h-3.5 text-red-500" /></button>
                          </div>
                          {item.featured && <span className="absolute top-2 left-2 bg-yellow-400 text-gray-900 text-xs font-bold px-2 py-0.5 rounded-full">Popular</span>}
                        </div>
                        <div className="p-4">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="font-semibold text-gray-900 text-sm">{item.name}</h4>
                              <p className="text-xs text-gray-400 mt-0.5">{item.category}</p>
                            </div>
                            <span className="text-base font-black text-orange-500">${item.price.toFixed(2)}</span>
                          </div>
                          <p className="text-xs text-gray-500 mt-1 line-clamp-2">{item.description}</p>
                          <div className="flex items-center justify-between mt-3">
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${item.available ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>{item.available ? 'Available' : 'Unavailable'}</span>
                            <div className="flex gap-1">
                              <button onClick={() => openMenuForm(item)} className="p-1.5 text-gray-400 hover:text-orange-500 hover:bg-orange-50 rounded-lg transition-colors"><Edit2 className="w-3.5 h-3.5" /></button>
                              <button onClick={() => deleteMenuItem(item.id)} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Menu form modal */}
                {showMenuForm && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowMenuForm(false)} />
                    <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-y-auto max-h-[90vh]">
                      <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
                        <h3 className="text-lg font-bold text-gray-900">{editingItem ? 'Edit Item' : 'Add Menu Item'}</h3>
                        <button onClick={() => setShowMenuForm(false)} className="p-2 hover:bg-gray-100 rounded-xl transition-colors"><X className="w-5 h-5 text-gray-500" /></button>
                      </div>
                      <div className="px-6 py-5 space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">Item Name *</label>
                            <input type="text" value={menuForm.name} onChange={e => setMenuForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Margherita Pizza" className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" required />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">Price ($) *</label>
                            <input type="number" step="0.01" min="0" value={menuForm.price} onChange={e => setMenuForm(p => ({ ...p, price: e.target.value }))} placeholder="12.99" className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" required />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">Category *</label>
                            <input type="text" value={menuForm.category} onChange={e => setMenuForm(p => ({ ...p, category: e.target.value }))} placeholder="e.g. Pizzas, Mains" className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" required />
                          </div>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1.5">Description</label>
                          <textarea value={menuForm.description} onChange={e => setMenuForm(p => ({ ...p, description: e.target.value }))} rows={2} placeholder="Describe your dish..." className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 resize-none" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1.5">Dish Image</label>
                          <div
                            className={`relative border-2 border-dashed rounded-2xl transition-all cursor-pointer ${
                              dragActive ? 'border-orange-500 bg-orange-50' : 'border-gray-200 hover:border-orange-300 hover:bg-gray-50'
                            }`}
                            onDragOver={e => { e.preventDefault(); setDragActive(true); }}
                            onDragLeave={() => setDragActive(false)}
                            onDrop={e => {
                              e.preventDefault();
                              setDragActive(false);
                              const file = e.dataTransfer.files?.[0];
                              if (file && file.type.startsWith('image/')) {
                                setMenuForm(p => ({ ...p, imageFile: file, image_url: '' }));
                                setImagePreview(URL.createObjectURL(file));
                              }
                            }}
                            onClick={() => {
                              const input = document.createElement('input');
                              input.type = 'file';
                              input.accept = 'image/*';
                              input.onchange = (e: any) => {
                                const file = e.target.files?.[0] as File | undefined;
                                if (file) {
                                  setMenuForm(p => ({ ...p, imageFile: file, image_url: '' }));
                                  setImagePreview(URL.createObjectURL(file));
                                }
                              };
                              input.click();
                            }}
                          >
                            {imagePreview ? (
                              <div className="relative group">
                                <img src={imagePreview} alt="Preview" className="w-full h-48 object-cover rounded-2xl" />
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl flex items-center justify-center">
                                  <div className="flex items-center gap-2 text-white text-sm font-medium">
                                    <Upload className="w-4 h-4" /> Replace image
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={e => {
                                    e.stopPropagation();
                                    setMenuForm(p => ({ ...p, imageFile: null, image_url: '' }));
                                    setImagePreview(null);
                                  }}
                                  className="absolute top-2 right-2 w-7 h-7 bg-red-500 hover:bg-red-600 text-white rounded-lg flex items-center justify-center shadow-md transition-colors"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <div className="flex flex-col items-center justify-center py-8 px-4">
                                <div className="w-12 h-12 bg-orange-100 rounded-2xl flex items-center justify-center mb-3">
                                  <ImagePlus className="w-6 h-6 text-orange-500" />
                                </div>
                                <p className="text-sm font-semibold text-gray-700 mb-1">Drop an image here or click to upload</p>
                                <p className="text-xs text-gray-400">PNG, JPG, WebP up to 5MB</p>
                              </div>
                            )}
                          </div>
                          <div className="mt-3">
                            <p className="text-xs text-gray-400 mb-1.5">Or paste an image URL:</p>
                            <input
                              type="url"
                              value={menuForm.image_url}
                              onChange={e => {
                                const url = e.target.value;
                                setMenuForm(p => ({ ...p, image_url: url, imageFile: null }));
                                setImagePreview(url || null);
                              }}
                              placeholder="https://images.pexels.com/..."
                              className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                            />
                          </div>
                        </div>
                        <div className="flex gap-6">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input type="checkbox" checked={menuForm.available} onChange={e => setMenuForm(p => ({ ...p, available: e.target.checked }))} className="w-4 h-4 accent-orange-500" />
                            <span className="text-sm text-gray-700 font-medium">Available</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input type="checkbox" checked={menuForm.featured} onChange={e => setMenuForm(p => ({ ...p, featured: e.target.checked }))} className="w-4 h-4 accent-orange-500" />
                            <span className="text-sm text-gray-700 font-medium">Featured (Popular)</span>
                          </label>
                        </div>
                        <button onClick={saveMenuItem} disabled={menuSaving || !menuForm.name || !menuForm.price || !menuForm.category} className="w-full py-3.5 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-xl transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2">
                          {uploading ? <><Upload className="w-4 h-4 animate-pulse" />Uploading image...</> : menuSaving ? 'Saving...' : editingItem ? 'Save Changes' : 'Add Item'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ORDERS */}
            {tab === 'orders' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {ORDER_STATUSES.slice(0, 4).map(s => (
                    <div key={s} className="bg-white rounded-2xl p-4 shadow-sm text-center">
                      <p className="text-2xl font-black text-gray-900">{orders.filter(o => o.status === s).length}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{STATUS_LABELS[s]}</p>
                    </div>
                  ))}
                </div>

                {orders.length === 0 ? (
                  <div className="bg-white rounded-2xl py-16 text-center">
                    <Package className="w-12 h-12 mx-auto mb-3 text-gray-200" />
                    <p className="text-gray-500">No orders yet</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {orders.map(o => (
                      <div key={o.id} className="bg-white rounded-2xl p-5 shadow-sm">
                        <div className="flex items-start justify-between gap-4 flex-wrap">
                          <div>
                            <div className="flex items-center gap-3 mb-1">
                              <span className="text-xs font-mono text-gray-400">#{o.id.slice(0, 8).toUpperCase()}</span>
                              <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_COLORS[o.status]}`}>{STATUS_LABELS[o.status]}</span>
                            </div>
                            <p className="font-bold text-gray-900">{o.customer_name}</p>
                            {o.customer_phone && <p className="text-xs text-gray-400">{o.customer_phone}</p>}
                            <p className="text-xs text-gray-400 mt-0.5">{o.customer_address}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-xl font-black text-gray-900">${o.total.toFixed(2)}</p>
                            <p className="text-xs text-gray-400">{o.payment_method?.toUpperCase()} · {new Date(o.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                          </div>
                        </div>

                        <div className="mt-3 pt-3 border-t border-gray-100">
                          <p className="text-xs font-medium text-gray-500 mb-2">Items:</p>
                          <div className="flex flex-wrap gap-2">
                            {(o.order_items ?? []).map(item => (
                              <span key={item.id} className="text-xs bg-gray-50 text-gray-700 px-2.5 py-1 rounded-lg">{item.item_name} x{item.quantity}</span>
                            ))}
                          </div>
                        </div>

                        {o.notes && <p className="mt-2 text-xs text-gray-500 italic">Note: {o.notes}</p>}

                        <div className="mt-4 flex items-center gap-2 flex-wrap">
                          {STATUS_NEXT[o.status] && (
                            <button
                              onClick={() => updateOrderStatus(o.id, STATUS_NEXT[o.status])}
                              disabled={actionLoading === o.id}
                              className="flex items-center gap-1.5 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold rounded-xl transition-colors disabled:opacity-60"
                            >
                              {o.status === 'pending' && <><CheckCircle className="w-4 h-4" />Accept Order</>}
                              {o.status === 'accepted' && <><Clock className="w-4 h-4" />Start Preparing</>}
                              {o.status === 'preparing' && <><Truck className="w-4 h-4" />Out for Delivery</>}
                              {o.status === 'out_for_delivery' && <><CheckCircle className="w-4 h-4" />Mark Delivered</>}
                            </button>
                          )}
                          {['pending', 'accepted'].includes(o.status) && (
                            <button
                              onClick={() => updateOrderStatus(o.id, 'cancelled')}
                              disabled={actionLoading === o.id}
                              className="flex items-center gap-1.5 px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 text-sm font-semibold rounded-xl transition-colors disabled:opacity-60"
                            >
                              <XCircle className="w-4 h-4" />Cancel
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* SALES */}
            {tab === 'sales' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-white rounded-2xl p-5 shadow-sm">
                    <DollarSign className="w-6 h-6 text-green-500 mb-3" />
                    <p className="text-2xl font-black text-gray-900">${totalRevenue.toFixed(2)}</p>
                    <p className="text-sm text-gray-500">Net Revenue (after commission)</p>
                  </div>
                  <div className="bg-white rounded-2xl p-5 shadow-sm">
                    <TrendingUp className="w-6 h-6 text-orange-500 mb-3" />
                    <p className="text-2xl font-black text-gray-900">${transactions.reduce((s, t) => s + t.gross_amount, 0).toFixed(2)}</p>
                    <p className="text-sm text-gray-500">Gross Revenue</p>
                  </div>
                  <div className="bg-white rounded-2xl p-5 shadow-sm">
                    <BarChart3 className="w-6 h-6 text-red-500 mb-3" />
                    <p className="text-2xl font-black text-gray-900">${totalCommission.toFixed(2)}</p>
                    <p className="text-sm text-gray-500">Platform Commission (10%)</p>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-6 shadow-sm">
                  <h3 className="font-bold text-gray-900 mb-5">Net Revenue — Last 7 Days</h3>
                  <div className="flex items-end gap-2 h-24">
                    {weeklyData.map((v, i) => {
                      const max = Math.max(...weeklyData, 1);
                      const d = new Date(); d.setDate(d.getDate() - (6 - i));
                      return (
                        <div key={i} className="flex-1 flex flex-col items-center gap-1">
                          <span className="text-[10px] text-gray-400 font-medium">${v.toFixed(0)}</span>
                          <div className="w-full bg-orange-500 hover:bg-orange-600 rounded-t-sm transition-colors" style={{ height: `${(v / max) * 60}px`, minHeight: v > 0 ? '4px' : '0' }} />
                          <span className="text-[10px] text-gray-400">{d.toLocaleDateString('en', { weekday: 'short' })}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100">
                    <h3 className="font-bold text-gray-900">Transaction History</h3>
                  </div>
                  {transactions.length === 0 ? (
                    <div className="py-12 text-center text-gray-400"><p>No transactions yet</p></div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead><tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                          <th className="px-6 py-3 text-left">Order</th>
                          <th className="px-6 py-3 text-right">Gross</th>
                          <th className="px-6 py-3 text-right">Commission</th>
                          <th className="px-6 py-3 text-right">Net</th>
                          <th className="px-6 py-3 text-left">Status</th>
                          <th className="px-6 py-3 text-left">Date</th>
                        </tr></thead>
                        <tbody className="divide-y divide-gray-50">
                          {transactions.map(t => (
                            <tr key={t.id} className="hover:bg-gray-50 transition-colors">
                              <td className="px-6 py-4 text-xs font-mono text-gray-400">#{t.order_id?.slice(0, 8).toUpperCase()}</td>
                              <td className="px-6 py-4 text-sm text-right text-gray-700">${t.gross_amount.toFixed(2)}</td>
                              <td className="px-6 py-4 text-sm text-right text-red-500">-${t.commission_amount.toFixed(2)}</td>
                              <td className="px-6 py-4 text-sm text-right font-bold text-green-600">${t.net_amount.toFixed(2)}</td>
                              <td className="px-6 py-4"><span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${t.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>{t.status}</span></td>
                              <td className="px-6 py-4 text-xs text-gray-400">{new Date(t.created_at).toLocaleDateString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
