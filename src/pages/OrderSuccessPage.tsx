import { useEffect, useState } from 'react';
import { CheckCircle, Clock, MapPin, ArrowRight, Package } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Order } from '../types';
import { useRouter } from '../hooks/useRouter';
import Navbar from '../components/Navbar';

const STATUS_STEPS = ['pending', 'accepted', 'preparing', 'out_for_delivery', 'delivered'] as const;
const STATUS_LABELS: Record<string, string> = {
  pending: 'Order Placed',
  accepted: 'Accepted',
  preparing: 'Preparing',
  out_for_delivery: 'On the Way',
  delivered: 'Delivered',
};

export default function OrderSuccessPage({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const { navigate } = useRouter();

  useEffect(() => {
    supabase.from('orders').select('*, restaurants(name, city), order_items(*)').eq('id', orderId).maybeSingle()
      .then(({ data }) => { if (data) setOrder(data as Order); setLoading(false); });
  }, [orderId]);

  if (loading) return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="pt-20 flex items-center justify-center"><div className="w-8 h-8 border-2 border-orange-200 border-t-orange-500 rounded-full animate-spin" /></div>
    </div>
  );

  const stepIdx = STATUS_STEPS.indexOf((order?.status ?? 'pending') as typeof STATUS_STEPS[number]);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="pt-16 max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="text-center mb-10">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-10 h-10 text-green-500" />
          </div>
          <h1 className="text-3xl font-black text-gray-900 mb-2">Order Confirmed!</h1>
          <p className="text-gray-500">Your delicious food is on its way</p>
          <p className="text-xs text-gray-400 mt-2 font-mono">#{orderId.slice(0, 8).toUpperCase()}</p>
        </div>

        {order && (
          <>
            {/* Status tracker */}
            <div className="bg-white rounded-3xl p-6 shadow-sm mb-6">
              <h2 className="font-bold text-gray-900 mb-5 flex items-center gap-2"><Package className="w-5 h-5 text-orange-500" />Order Status</h2>
              <div className="flex items-center">
                {STATUS_STEPS.map((step, i) => (
                  <div key={step} className="flex items-center flex-1">
                    <div className="flex flex-col items-center">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${i <= stepIdx ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-400'}`}>
                        {i < stepIdx ? <CheckCircle className="w-4 h-4" /> : i + 1}
                      </div>
                      <span className="text-xs text-gray-500 mt-1 text-center w-16 leading-tight">{STATUS_LABELS[step]}</span>
                    </div>
                    {i < STATUS_STEPS.length - 1 && (
                      <div className={`flex-1 h-0.5 mx-1 mb-5 transition-all ${i < stepIdx ? 'bg-orange-500' : 'bg-gray-100'}`} />
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Order details */}
            <div className="bg-white rounded-3xl p-6 shadow-sm mb-6">
              <h2 className="font-bold text-gray-900 mb-4">Order Details</h2>
              <div className="space-y-3 mb-5">
                {(order.order_items ?? []).map(item => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <span className="text-gray-700">{item.item_name} <span className="text-gray-400">x{item.quantity}</span></span>
                    <span className="font-semibold text-gray-900">${item.subtotal.toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-gray-100 pt-4 space-y-2 text-sm">
                <div className="flex justify-between text-gray-600"><span>Subtotal</span><span>${order.subtotal.toFixed(2)}</span></div>
                <div className="flex justify-between text-gray-600"><span>Delivery fee</span><span>${order.delivery_fee.toFixed(2)}</span></div>
                <div className="flex justify-between font-bold text-gray-900 text-base pt-2 border-t border-gray-100"><span>Total</span><span>${order.total.toFixed(2)}</span></div>
              </div>
            </div>

            {/* Info cards */}
            <div className="grid grid-cols-2 gap-4 mb-8">
              <div className="bg-white rounded-2xl p-4 shadow-sm">
                <div className="flex items-center gap-2 text-orange-500 mb-2"><Clock className="w-4 h-4" /><span className="text-xs font-semibold">Est. Delivery</span></div>
                <p className="font-bold text-gray-900">30-45 min</p>
              </div>
              <div className="bg-white rounded-2xl p-4 shadow-sm">
                <div className="flex items-center gap-2 text-orange-500 mb-2"><MapPin className="w-4 h-4" /><span className="text-xs font-semibold">Delivery To</span></div>
                <p className="font-bold text-gray-900 text-sm truncate">{order.customer_address}</p>
              </div>
            </div>

            <div className="flex gap-3">
              <button onClick={() => navigate('/discovery')} className="flex-1 py-4 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-2xl transition-colors flex items-center justify-center gap-2">
                Order Again <ArrowRight className="w-4 h-4" />
              </button>
              <button onClick={() => navigate('/')} className="flex-1 py-4 bg-white hover:bg-gray-50 text-gray-700 font-bold rounded-2xl border border-gray-200 transition-colors">
                Home
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
