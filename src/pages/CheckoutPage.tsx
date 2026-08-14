import { useState, useEffect } from 'react';
import { ArrowLeft, CreditCard, Smartphone, Banknote, MapPin, User, Phone, CheckCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { useRouter } from '../hooks/useRouter';
import Navbar from '../components/Navbar';
import AuthModal from '../components/AuthModal';

type PaymentMethod = 'card' | 'upi' | 'cod';

const PAYMENT_OPTIONS: { value: PaymentMethod; label: string; icon: React.ElementType; desc: string }[] = [
  { value: 'card', label: 'Credit / Debit Card', icon: CreditCard, desc: 'Visa, Mastercard, Amex' },
  { value: 'upi', label: 'UPI Payment', icon: Smartphone, desc: 'Google Pay, PhonePe, Paytm' },
  { value: 'cod', label: 'Cash on Delivery', icon: Banknote, desc: 'Pay when delivered' },
];

export default function CheckoutPage() {
  const { items, restaurantId, subtotal, clearCart } = useCart();
  const { user, profile } = useAuth();
  const { navigate } = useRouter();
  const [payment, setPayment] = useState<PaymentMethod>('card');
  const [name, setName] = useState(profile?.full_name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (profile) { setName(profile.full_name ?? ''); setPhone(profile.phone ?? ''); }
  }, [profile]);

  const deliveryFee = restaurantId ? 2.99 : 0;
  const total = subtotal + deliveryFee;

  const handleOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) { setShowAuth(true); return; }
    if (!restaurantId || items.length === 0) { setError('Your cart is empty.'); return; }
    setError('');
    setLoading(true);

    const { data: order, error: orderErr } = await supabase.from('orders').insert({
      customer_id: user.id,
      restaurant_id: restaurantId,
      customer_name: name,
      customer_phone: phone,
      customer_address: address,
      status: 'pending',
      payment_method: payment,
      payment_status: payment === 'cod' ? 'pending' : 'completed',
      subtotal,
      delivery_fee: deliveryFee,
      total,
      notes,
    }).select().single();

    if (orderErr || !order) { setError('Failed to place order. Please try again.'); setLoading(false); return; }

    const orderItems = items.map(i => ({
      order_id: order.id,
      menu_item_id: i.menuItem.id,
      item_name: i.menuItem.name,
      item_price: i.menuItem.price,
      quantity: i.quantity,
      subtotal: i.menuItem.price * i.quantity,
    }));

    await supabase.from('order_items').insert(orderItems);

    // Get restaurant commission rate
    const { data: rest } = await supabase.from('restaurants').select('commission_rate').eq('id', restaurantId).maybeSingle();
    const commRate = rest?.commission_rate ?? 10;
    const commAmt = total * (commRate / 100);
    await supabase.from('transactions').insert({
      order_id: order.id,
      restaurant_id: restaurantId,
      gross_amount: total,
      commission_rate: commRate,
      commission_amount: commAmt,
      net_amount: total - commAmt,
      status: payment === 'cod' ? 'pending' : 'completed',
    });

    clearCart();
    navigate(`/order-success/${order.id}`);
    setLoading(false);
  };

  if (items.length === 0 && !loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-4">
        <Navbar />
        <p className="text-xl font-bold text-gray-700">Your cart is empty</p>
        <button onClick={() => navigate('/discovery')} className="px-6 py-3 bg-orange-500 text-white rounded-xl font-medium hover:bg-orange-600 transition-colors">
          Browse Restaurants
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="pt-16 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button onClick={() => navigate(-1 as unknown as string)} className="flex items-center gap-2 text-gray-600 hover:text-orange-500 mb-6 font-medium transition-colors text-sm">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <h1 className="text-3xl font-black text-gray-900 mb-8">Checkout</h1>

        <div className="grid lg:grid-cols-3 gap-8">
          <form onSubmit={handleOrder} className="lg:col-span-2 space-y-6">
            {/* Delivery info */}
            <div className="bg-white rounded-3xl p-6 shadow-sm">
              <h2 className="text-lg font-bold text-gray-900 mb-5">Delivery Details</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    <User className="w-4 h-4 inline mr-1" />Full Name
                  </label>
                  <input type="text" value={name} onChange={e => setName(e.target.value)} required className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 transition-all" placeholder="Your full name" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    <Phone className="w-4 h-4 inline mr-1" />Phone Number
                  </label>
                  <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} required className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 transition-all" placeholder="Your phone number" />
                </div>
              </div>
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  <MapPin className="w-4 h-4 inline mr-1" />Delivery Address
                </label>
                <textarea value={address} onChange={e => setAddress(e.target.value)} required rows={3} className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 transition-all resize-none" placeholder="Enter your full delivery address" />
              </div>
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Special Instructions (optional)</label>
                <input type="text" value={notes} onChange={e => setNotes(e.target.value)} className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 transition-all" placeholder="Allergies, preferences, etc." />
              </div>
            </div>

            {/* Payment */}
            <div className="bg-white rounded-3xl p-6 shadow-sm">
              <h2 className="text-lg font-bold text-gray-900 mb-5">Payment Method</h2>
              <div className="space-y-3">
                {PAYMENT_OPTIONS.map(({ value, label, icon: Icon, desc }) => (
                  <label key={value} className={`flex items-center gap-4 p-4 rounded-2xl border-2 cursor-pointer transition-all ${payment === value ? 'border-orange-500 bg-orange-50' : 'border-gray-100 hover:border-gray-200'}`}>
                    <input type="radio" name="payment" value={value} checked={payment === value} onChange={() => setPayment(value)} className="sr-only" />
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${payment === value ? 'bg-orange-500' : 'bg-gray-100'}`}>
                      <Icon className={`w-5 h-5 ${payment === value ? 'text-white' : 'text-gray-500'}`} />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900 text-sm">{label}</p>
                      <p className="text-xs text-gray-500">{desc}</p>
                    </div>
                    {payment === value && <CheckCircle className="w-5 h-5 text-orange-500 ml-auto" />}
                  </label>
                ))}
              </div>

              {payment === 'card' && (
                <div className="mt-5 space-y-3 p-4 bg-gray-50 rounded-2xl">
                  <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">Mock Card Details</p>
                  <input type="text" defaultValue="4242 4242 4242 4242" readOnly className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none" />
                  <div className="grid grid-cols-2 gap-3">
                    <input type="text" defaultValue="12/28" readOnly className="px-4 py-3 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none" />
                    <input type="text" defaultValue="123" readOnly className="px-4 py-3 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none" />
                  </div>
                </div>
              )}
              {payment === 'upi' && (
                <div className="mt-5 p-4 bg-gray-50 rounded-2xl">
                  <p className="text-xs text-gray-500 font-medium uppercase tracking-wide mb-2">UPI ID (Mock)</p>
                  <input type="text" defaultValue="demo@flameeats" readOnly className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none" />
                </div>
              )}
            </div>

            {error && <div className="px-4 py-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600">{error}</div>}

            <button
              type="submit"
              disabled={loading || !user}
              className="w-full py-4 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-bold text-lg rounded-2xl shadow-md hover:shadow-lg transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? 'Placing Order...' : !user ? 'Sign In to Order' : `Place Order — $${total.toFixed(2)}`}
            </button>
            {!user && (
              <p className="text-center text-sm text-gray-500">
                <button onClick={() => setShowAuth(true)} className="text-orange-500 font-semibold hover:text-orange-600">Sign in</button> to place your order
              </p>
            )}
          </form>

          {/* Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-3xl p-6 shadow-sm sticky top-24">
              <h2 className="text-lg font-bold text-gray-900 mb-5">Order Summary</h2>
              <div className="space-y-4 mb-5">
                {items.map(({ menuItem, quantity }) => (
                  <div key={menuItem.id} className="flex items-center gap-3">
                    {menuItem.image_url && <img src={menuItem.image_url} alt={menuItem.name} className="w-10 h-10 rounded-lg object-cover" />}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{menuItem.name}</p>
                      <p className="text-xs text-gray-400">x{quantity}</p>
                    </div>
                    <span className="text-sm font-bold text-gray-900">${(menuItem.price * quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-gray-100 pt-4 space-y-2 text-sm">
                <div className="flex justify-between text-gray-600"><span>Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
                <div className="flex justify-between text-gray-600"><span>Delivery fee</span><span>${deliveryFee.toFixed(2)}</span></div>
                <div className="flex justify-between text-base font-bold text-gray-900 pt-2 border-t border-gray-100 mt-2">
                  <span>Total</span><span>${total.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}
    </div>
  );
}
