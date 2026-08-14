import { useState } from 'react';
import { X, Eye, EyeOff, Flame, ChefHat, ShieldCheck, User as UserIcon } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useRouter } from '../hooks/useRouter';

type Tab = 'signin' | 'signup';
type Role = 'customer' | 'restaurant_owner' | 'admin';

const ROLES: { value: Role; label: string; icon: React.ElementType; desc: string }[] = [
  { value: 'customer', label: 'Customer', icon: UserIcon, desc: 'Order food from restaurants' },
  { value: 'restaurant_owner', label: 'Restaurant Owner', icon: ChefHat, desc: 'Manage your restaurant' },
  { value: 'admin', label: 'Admin', icon: ShieldCheck, desc: 'Platform administration' },
];

export default function AuthModal({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<Tab>('signin');
  const [role, setRole] = useState<Role>('customer');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { signIn, signUp } = useAuth();
  const { navigate } = useRouter();

  const getDashboard = (r: Role) => {
    if (r === 'admin') return '/admin/dashboard';
    if (r === 'restaurant_owner') return '/restaurant-owner/dashboard';
    return '/';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    if (tab === 'signup') {
      if (!fullName.trim()) { setError('Please enter your full name.'); setLoading(false); return; }
      const { error: err } = await signUp(email, password, fullName, role);
      if (err) { setError(err.message); setLoading(false); return; }
      navigate(getDashboard(role));
      onClose();
    } else {
      const { error: err } = await signIn(email, password);
      if (err) { setError('Invalid email or password.'); setLoading(false); return; }
      onClose();
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="bg-gradient-to-br from-orange-500 via-orange-500 to-red-500 px-8 pt-8 pb-6">
          <button onClick={onClose} className="absolute top-4 right-4 p-2 text-white/70 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
              <Flame className="w-5 h-5 text-white" />
            </div>
            <span className="text-white font-bold text-lg">FlameEats</span>
          </div>
          <div className="flex bg-white/20 rounded-2xl p-1 gap-1">
            {(['signin', 'signup'] as Tab[]).map(t => (
              <button
                key={t}
                onClick={() => { setTab(t); setError(''); }}
                className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${tab === t ? 'bg-white text-orange-600 shadow-sm' : 'text-white hover:bg-white/10'}`}
              >
                {t === 'signin' ? 'Sign In' : 'Create Account'}
              </button>
            ))}
          </div>
        </div>

        <div className="px-8 py-6">
          {tab === 'signup' && (
            <div className="mb-5">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">I am a</p>
              <div className="grid grid-cols-3 gap-2">
                {ROLES.map(({ value, label, icon: Icon, desc }) => (
                  <button
                    key={value}
                    onClick={() => setRole(value)}
                    className={`flex flex-col items-center gap-1.5 p-3 rounded-2xl border-2 transition-all text-center ${
                      role === value ? 'border-orange-500 bg-orange-50' : 'border-gray-100 hover:border-gray-200'
                    }`}
                  >
                    <Icon className={`w-5 h-5 ${role === value ? 'text-orange-500' : 'text-gray-400'}`} />
                    <span className={`text-xs font-semibold leading-tight ${role === value ? 'text-orange-600' : 'text-gray-600'}`}>{label}</span>
                    <span className="text-[10px] text-gray-400 leading-tight hidden sm:block">{desc}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {tab === 'signup' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  placeholder="John Doe"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent transition-all text-sm"
                  required
                />
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent transition-all text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  minLength={6}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent transition-all text-sm pr-11"
                  required
                />
                <button type="button" onClick={() => setShowPass(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="px-4 py-3 bg-red-50 border border-red-100 rounded-xl">
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-bold rounded-xl transition-all shadow-md hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? 'Please wait...' : tab === 'signin' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-4">
            {tab === 'signin' ? "Don't have an account? " : 'Already have an account? '}
            <button onClick={() => { setTab(tab === 'signin' ? 'signup' : 'signin'); setError(''); }} className="text-orange-500 font-semibold hover:text-orange-600">
              {tab === 'signin' ? 'Sign Up' : 'Sign In'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
