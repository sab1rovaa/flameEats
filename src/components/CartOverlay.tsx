import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { useRouter } from '../hooks/useRouter';

export default function CartOverlay({ onClose }: { onClose: () => void }) {
  const { items, restaurantName, subtotal, updateQuantity, removeItem, clearCart } = useCart();
  const { navigate } = useRouter();
  const deliveryFee = items.length > 0 ? 2.99 : 0;

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="w-full max-w-sm bg-white shadow-2xl flex flex-col animate-slide-in">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Your Cart</h2>
            {restaurantName && <p className="text-sm text-gray-500">{restaurantName}</p>}
          </div>
          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button onClick={clearCart} className="text-xs text-red-500 hover:text-red-600 font-medium px-2 py-1 hover:bg-red-50 rounded-lg transition-colors">
                Clear
              </button>
            )}
            <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 text-center">
            <div className="w-20 h-20 bg-orange-50 rounded-full flex items-center justify-center mb-4">
              <ShoppingBag className="w-10 h-10 text-orange-300" />
            </div>
            <h3 className="text-lg font-semibold text-gray-700 mb-1">Your cart is empty</h3>
            <p className="text-sm text-gray-400 mb-6">Add items from a restaurant to get started</p>
            <button
              onClick={() => { navigate('/discovery'); onClose(); }}
              className="px-6 py-3 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-xl transition-colors"
            >
              Browse Restaurants
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              {items.map(({ menuItem, quantity }) => (
                <div key={menuItem.id} className="flex items-start gap-3">
                  {menuItem.image_url && (
                    <img src={menuItem.image_url} alt={menuItem.name} className="w-14 h-14 rounded-xl object-cover flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{menuItem.name}</p>
                    <p className="text-sm text-orange-500 font-bold">${(menuItem.price * quantity).toFixed(2)}</p>
                    <p className="text-xs text-gray-400">${menuItem.price.toFixed(2)} each</p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <button onClick={() => removeItem(menuItem.id)} className="text-gray-300 hover:text-red-400 transition-colors">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <div className="flex items-center gap-1.5 bg-gray-50 rounded-lg p-0.5">
                      <button
                        onClick={() => updateQuantity(menuItem.id, quantity - 1)}
                        className="w-6 h-6 flex items-center justify-center text-gray-600 hover:bg-white rounded-md transition-colors"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-5 text-center text-sm font-bold text-gray-800">{quantity}</span>
                      <button
                        onClick={() => updateQuantity(menuItem.id, quantity + 1)}
                        className="w-6 h-6 flex items-center justify-center text-gray-600 hover:bg-white rounded-md transition-colors"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-gray-100 px-6 py-5">
              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Subtotal</span>
                  <span>${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Delivery fee</span>
                  <span>${deliveryFee.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-gray-900 pt-2 border-t border-gray-100">
                  <span>Total</span>
                  <span>${(subtotal + deliveryFee).toFixed(2)}</span>
                </div>
              </div>
              <button
                onClick={() => { navigate('/checkout'); onClose(); }}
                className="w-full flex items-center justify-center gap-2 py-4 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-bold rounded-2xl transition-all shadow-md hover:shadow-lg"
              >
                Checkout
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
