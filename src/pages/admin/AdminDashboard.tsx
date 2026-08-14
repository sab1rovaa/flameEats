import { useEffect, useState, useCallback } from 'react';
import {
  LayoutDashboard, Store, Users, ShoppingBag, TrendingUp, CheckCircle,
  XCircle, Clock, DollarSign, BarChart3, AlertCircle, LogOut, Flame,
  RefreshCw, Eye, Ban
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from '../../hooks/useRouter';
import { Restaurant, Order, Profile, Transaction } from '../../types';
import LoadingSpinner from '../../components/LoadingSpinner';

type Tab = 'overview' | 'restaurants' | 'orders' | 'users';

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  accepted: 'bg-blue-100 text-blue-700',
  preparing: 'bg-orange-100 text-orange-700',
  out_for_delivery: 'bg-purple-100 text-purple-700',
  delivered: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
};

function StatCard({ icon: Icon, label, value, sub, color }: { icon: React.ElementType; label: string; value: string | number; sub?: string; color: string }) {
  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm">
      <div className="flex items-start justify-between mb-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
        <TrendingUp className="w-4 h-4 text-green-400" />
      </div>
      <p className="text-2xl font-black text-gray-900">{value}</p>
      <p className="text-sm font-medium text-gray-600">{label}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  );
}

function MiniBarChart({ data, label }: { data: number[]; label: string }) {
  const max = Math.max(...data, 1);
  return (
    <div>
      <p className="text-xs text-gray-500 font-medium mb-2">{label}</p>
      <div className="flex items-end gap-1 h-20">
        {data.map((v, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-0.5">
            <div className="w-full bg-orange-500 rounded-t-sm transition-all hover:bg-orange-600" style={{ height: `${(v / max) * 64}px` }} title={`$${v.toFixed(0)}`} />
          </div>
        ))}
      </div>
      <div className="flex justify-between text-[10px] text-gray-400 mt-1">
        <span>7d ago</span><span>Today</span>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const { profile, signOut } = useAuth();
  const { navigate } = useRouter();
  const [tab, setTab] = useState<Tab>('overview');
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<Profile[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const [{ data: r }, { data: o }, { data: u }, { data: t }] = await Promise.all([
      supabase.from('restaurants').select('*').order('created_at', { ascending: false }),
      supabase.from('orders').select('*, restaurants(name), order_items(*)').order('created_at', { ascending: false }).limit(50),
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('transactions').select('*').order('created_at', { ascending: false }),
    ]);
    if (r) setRestaurants(r as Restaurant[]);
    if (o) setOrders(o as unknown as Order[]);
    if (u) setUsers(u as Profile[]);
    if (t) setTransactions(t as Transaction[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const updateRestaurantStatus = async (id: string, status: 'approved' | 'rejected') => {
    setActionLoading(id);
    await supabase.from('restaurants').update({ status }).eq('id', id);
    setRestaurants(prev => prev.map(r => r.id === id ? { ...r, status } : r));
    setActionLoading(null);
  };

  const totalRevenue = transactions.filter(t => t.status === 'completed').reduce((s, t) => s + t.gross_amount, 0);
  const totalCommission = transactions.filter(t => t.status === 'completed').reduce((s, t) => s + t.commission_amount, 0);
  const pendingRestaurants = restaurants.filter(r => r.status === 'pending').length;
  const deliveredOrders = orders.filter(o => o.status === 'delivered').length;

  // Build weekly revenue data (last 7 days buckets)
  const weeklyData = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const dayStr = d.toISOString().slice(0, 10);
    return transactions.filter(t => t.created_at?.startsWith(dayStr) && t.status === 'completed')
      .reduce((s, t) => s + t.gross_amount, 0);
  });

  const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'restaurants', label: 'Restaurants', icon: Store },
    { id: 'orders', label: 'Orders', icon: ShoppingBag },
    { id: 'users', label: 'Users', icon: Users },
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
          <div className="mt-4 flex items-center gap-3">
            <div className="w-9 h-9 bg-orange-500 rounded-full flex items-center justify-center text-sm font-bold">
              {profile?.full_name?.[0]?.toUpperCase() ?? 'A'}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">{profile?.full_name ?? 'Admin'}</p>
              <p className="text-xs text-gray-400">Platform Admin</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setTab(id)} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${tab === id ? 'bg-orange-500 text-white' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`}>
              <Icon className="w-5 h-5" />{label}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-gray-800">
          <button onClick={() => load()} className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm text-gray-400 hover:bg-gray-800 hover:text-white transition-all mb-1">
            <RefreshCw className="w-4 h-4" />Refresh Data
          </button>
          <button onClick={async () => { await signOut(); navigate('/'); }} className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm text-gray-400 hover:bg-gray-800 hover:text-red-400 transition-all">
            <LogOut className="w-4 h-4" />Sign Out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="ml-64 flex-1 p-8 min-h-screen">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-black text-gray-900">
              {TABS.find(t => t.id === tab)?.label}
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">FlameEats Admin Panel</p>
          </div>
          {pendingRestaurants > 0 && (
            <button onClick={() => setTab('restaurants')} className="flex items-center gap-2 bg-yellow-50 border border-yellow-200 text-yellow-700 px-4 py-2 rounded-xl text-sm font-medium hover:bg-yellow-100 transition-colors">
              <AlertCircle className="w-4 h-4" />
              {pendingRestaurants} pending approval
            </button>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>
        ) : (
          <>
            {/* OVERVIEW */}
            {tab === 'overview' && (
              <div className="space-y-8">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard icon={DollarSign} label="Total Revenue" value={`$${totalRevenue.toFixed(2)}`} sub="All time" color="bg-green-500" />
                  <StatCard icon={BarChart3} label="Platform Commission" value={`$${totalCommission.toFixed(2)}`} sub="10% of revenue" color="bg-orange-500" />
                  <StatCard icon={Users} label="Registered Users" value={users.length} sub="All accounts" color="bg-blue-500" />
                  <StatCard icon={ShoppingBag} label="Total Orders" value={orders.length} sub={`${deliveredOrders} delivered`} color="bg-purple-500" />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="bg-white rounded-2xl p-6 shadow-sm lg:col-span-2">
                    <h3 className="font-bold text-gray-900 mb-5">Revenue — Last 7 Days</h3>
                    <MiniBarChart data={weeklyData} label="" />
                    <div className="grid grid-cols-3 gap-4 mt-6 pt-4 border-t border-gray-100">
                      {[
                        { l: 'This Week', v: `$${weeklyData.reduce((a, b) => a + b, 0).toFixed(0)}` },
                        { l: 'Avg/Day', v: `$${(weeklyData.reduce((a, b) => a + b, 0) / 7).toFixed(0)}` },
                        { l: 'Active Restaurants', v: restaurants.filter(r => r.status === 'approved').length },
                      ].map(s => (
                        <div key={s.l} className="text-center">
                          <p className="text-xl font-black text-gray-900">{s.v}</p>
                          <p className="text-xs text-gray-500">{s.l}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl p-6 shadow-sm">
                    <h3 className="font-bold text-gray-900 mb-4">Order Status</h3>
                    <div className="space-y-3">
                      {[
                        { label: 'Delivered', count: orders.filter(o => o.status === 'delivered').length, color: 'bg-green-400' },
                        { label: 'Preparing', count: orders.filter(o => o.status === 'preparing').length, color: 'bg-orange-400' },
                        { label: 'Accepted', count: orders.filter(o => o.status === 'accepted').length, color: 'bg-blue-400' },
                        { label: 'Pending', count: orders.filter(o => o.status === 'pending').length, color: 'bg-yellow-400' },
                        { label: 'Out for delivery', count: orders.filter(o => o.status === 'out_for_delivery').length, color: 'bg-purple-400' },
                      ].map(({ label, count, color }) => {
                        const pct = orders.length > 0 ? (count / orders.length) * 100 : 0;
                        return (
                          <div key={label}>
                            <div className="flex justify-between text-xs font-medium text-gray-600 mb-1">
                              <span>{label}</span><span>{count}</span>
                            </div>
                            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                              <div className={`h-full ${color} rounded-full`} style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Recent orders */}
                <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                    <h3 className="font-bold text-gray-900">Recent Orders</h3>
                    <button onClick={() => setTab('orders')} className="text-sm text-orange-500 hover:text-orange-600 font-medium">View all</button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead><tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                        <th className="px-6 py-3 text-left">Customer</th>
                        <th className="px-6 py-3 text-left">Restaurant</th>
                        <th className="px-6 py-3 text-left">Amount</th>
                        <th className="px-6 py-3 text-left">Status</th>
                        <th className="px-6 py-3 text-left">Date</th>
                      </tr></thead>
                      <tbody className="divide-y divide-gray-50">
                        {orders.slice(0, 8).map(o => (
                          <tr key={o.id} className="hover:bg-gray-50 transition-colors">
                            <td className="px-6 py-4"><p className="text-sm font-medium text-gray-900">{o.customer_name}</p><p className="text-xs text-gray-400">{o.payment_method?.toUpperCase()}</p></td>
                            <td className="px-6 py-4 text-sm text-gray-600">{(o as any).restaurants?.name ?? '—'}</td>
                            <td className="px-6 py-4 text-sm font-bold text-gray-900">${o.total.toFixed(2)}</td>
                            <td className="px-6 py-4"><span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_COLORS[o.status]}`}>{o.status.replace(/_/g, ' ')}</span></td>
                            <td className="px-6 py-4 text-xs text-gray-400">{new Date(o.created_at).toLocaleDateString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* RESTAURANTS */}
            {tab === 'restaurants' && (
              <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                  <h3 className="font-bold text-gray-900">All Restaurants ({restaurants.length})</h3>
                  <div className="flex gap-2 text-xs">
                    {['all', 'pending', 'approved', 'rejected'].map(s => (
                      <span key={s} className={`px-2.5 py-1 rounded-full font-medium ${s === 'all' ? 'bg-gray-100 text-gray-600' : s === 'pending' ? 'bg-yellow-100 text-yellow-700' : s === 'approved' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {s === 'all' ? 'All' : `${restaurants.filter(r => s === 'all' || r.status === s).length} ${s}`}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead><tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                      <th className="px-6 py-3 text-left">Restaurant</th>
                      <th className="px-6 py-3 text-left">Cuisine</th>
                      <th className="px-6 py-3 text-left">Owner</th>
                      <th className="px-6 py-3 text-left">Rating</th>
                      <th className="px-6 py-3 text-left">Status</th>
                      <th className="px-6 py-3 text-left">Actions</th>
                    </tr></thead>
                    <tbody className="divide-y divide-gray-50">
                      {restaurants.map(r => {
                        const owner = users.find(u => u.id === r.owner_id);
                        return (
                          <tr key={r.id} className="hover:bg-gray-50 transition-colors">
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <img src={r.logo_url ?? 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=60&h=60'} alt="" className="w-10 h-10 rounded-xl object-cover" />
                                <div>
                                  <p className="text-sm font-semibold text-gray-900">{r.name}</p>
                                  <p className="text-xs text-gray-400">{r.city}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-600">{r.cuisine_type}</td>
                            <td className="px-6 py-4 text-sm text-gray-600">{owner?.full_name ?? <span className="text-gray-300">Demo</span>}</td>
                            <td className="px-6 py-4 text-sm font-bold text-gray-900">★ {r.rating}</td>
                            <td className="px-6 py-4">
                              <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${r.status === 'approved' ? 'bg-green-100 text-green-700' : r.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>
                                {r.status}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2">
                                {r.status !== 'approved' && (
                                  <button
                                    onClick={() => updateRestaurantStatus(r.id, 'approved')}
                                    disabled={actionLoading === r.id}
                                    className="flex items-center gap-1 px-3 py-1.5 bg-green-500 hover:bg-green-600 text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-60"
                                  >
                                    <CheckCircle className="w-3 h-3" />Approve
                                  </button>
                                )}
                                {r.status !== 'rejected' && (
                                  <button
                                    onClick={() => updateRestaurantStatus(r.id, 'rejected')}
                                    disabled={actionLoading === r.id}
                                    className="flex items-center gap-1 px-3 py-1.5 bg-red-500 hover:bg-red-600 text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-60"
                                  >
                                    <XCircle className="w-3 h-3" />Reject
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ORDERS */}
            {tab === 'orders' && (
              <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100">
                  <h3 className="font-bold text-gray-900">All Orders ({orders.length})</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead><tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                      <th className="px-6 py-3 text-left">Order ID</th>
                      <th className="px-6 py-3 text-left">Customer</th>
                      <th className="px-6 py-3 text-left">Restaurant</th>
                      <th className="px-6 py-3 text-left">Items</th>
                      <th className="px-6 py-3 text-left">Total</th>
                      <th className="px-6 py-3 text-left">Payment</th>
                      <th className="px-6 py-3 text-left">Status</th>
                      <th className="px-6 py-3 text-left">Date</th>
                    </tr></thead>
                    <tbody className="divide-y divide-gray-50">
                      {orders.map(o => (
                        <tr key={o.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4 text-xs font-mono text-gray-400">#{o.id.slice(0, 8).toUpperCase()}</td>
                          <td className="px-6 py-4">
                            <p className="text-sm font-medium text-gray-900">{o.customer_name}</p>
                            <p className="text-xs text-gray-400">{o.customer_phone}</p>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-600">{(o as any).restaurants?.name ?? '—'}</td>
                          <td className="px-6 py-4">
                            <div className="text-xs text-gray-500 max-w-32">
                              {(o.order_items ?? []).slice(0, 2).map(i => <p key={i.id} className="truncate">{i.item_name}</p>)}
                              {(o.order_items ?? []).length > 2 && <p className="text-gray-400">+{(o.order_items ?? []).length - 2} more</p>}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm font-bold text-gray-900">${o.total.toFixed(2)}</td>
                          <td className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">{o.payment_method}</td>
                          <td className="px-6 py-4"><span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_COLORS[o.status]}`}>{o.status.replace(/_/g, ' ')}</span></td>
                          <td className="px-6 py-4 text-xs text-gray-400">{new Date(o.created_at).toLocaleDateString()}<br />{new Date(o.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* USERS */}
            {tab === 'users' && (
              <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                  <h3 className="font-bold text-gray-900">Registered Users ({users.length})</h3>
                  <div className="flex gap-2 text-xs text-gray-500">
                    <span>{users.filter(u => u.role === 'customer').length} customers</span>
                    <span>·</span>
                    <span>{users.filter(u => u.role === 'restaurant_owner').length} owners</span>
                    <span>·</span>
                    <span>{users.filter(u => u.role === 'admin').length} admins</span>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead><tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                      <th className="px-6 py-3 text-left">User</th>
                      <th className="px-6 py-3 text-left">Role</th>
                      <th className="px-6 py-3 text-left">Orders</th>
                      <th className="px-6 py-3 text-left">Joined</th>
                      <th className="px-6 py-3 text-left">Actions</th>
                    </tr></thead>
                    <tbody className="divide-y divide-gray-50">
                      {users.map(u => {
                        const userOrders = orders.filter(o => o.customer_id === u.id).length;
                        return (
                          <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 bg-gradient-to-br from-orange-400 to-red-400 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                                  {u.full_name?.[0]?.toUpperCase() ?? '?'}
                                </div>
                                <div>
                                  <p className="text-sm font-semibold text-gray-900">{u.full_name ?? 'Unknown'}</p>
                                  {u.phone && <p className="text-xs text-gray-400">{u.phone}</p>}
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${u.role === 'admin' ? 'bg-purple-100 text-purple-700' : u.role === 'restaurant_owner' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>
                                {u.role.replace('_', ' ')}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-600">{userOrders}</td>
                            <td className="px-6 py-4 text-xs text-gray-400">{new Date(u.created_at).toLocaleDateString()}</td>
                            <td className="px-6 py-4">
                              <div className="flex gap-2">
                                <button className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"><Eye className="w-4 h-4" /></button>
                                <button className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"><Ban className="w-4 h-4" /></button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {users.length === 0 && (
                        <tr><td colSpan={5} className="px-6 py-12 text-center text-gray-400">
                          <Users className="w-10 h-10 mx-auto mb-2 text-gray-200" />
                          <p>No registered users yet</p>
                        </td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
