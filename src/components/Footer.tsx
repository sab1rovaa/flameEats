import { Flame, Twitter, Instagram, Facebook, Mail } from 'lucide-react';
import { useRouter } from '../hooks/useRouter';

export default function Footer() {
  const { navigate } = useRouter();
  return (
    <footer className="bg-gray-900 text-gray-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-1">
            <button onClick={() => navigate('/')} className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-red-500 rounded-lg flex items-center justify-center">
                <Flame className="w-5 h-5 text-white" />
              </div>
              <span className="text-lg font-bold text-white">Flame<span className="text-orange-400">Eats</span></span>
            </button>
            <p className="text-sm text-gray-400 leading-relaxed">Connecting food lovers with the best restaurants in your city.</p>
            <div className="flex items-center gap-3 mt-4">
              {[Twitter, Instagram, Facebook, Mail].map((Icon, i) => (
                <button key={i} className="w-8 h-8 bg-gray-800 hover:bg-orange-500 rounded-lg flex items-center justify-center transition-colors">
                  <Icon className="w-4 h-4" />
                </button>
              ))}
            </div>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-4">Discover</h4>
            <ul className="space-y-2 text-sm">
              {['Restaurants', 'Cuisines', 'New Arrivals', 'Top Rated'].map(item => (
                <li key={item}><button onClick={() => navigate('/discovery')} className="hover:text-orange-400 transition-colors">{item}</button></li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-4">Business</h4>
            <ul className="space-y-2 text-sm">
              {['Partner With Us', 'Restaurant Dashboard', 'Become a Driver', 'Advertise'].map(item => (
                <li key={item}><button className="hover:text-orange-400 transition-colors">{item}</button></li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-4">Support</h4>
            <ul className="space-y-2 text-sm">
              {['Help Center', 'Track Your Order', 'Privacy Policy', 'Terms of Service'].map(item => (
                <li key={item}><button className="hover:text-orange-400 transition-colors">{item}</button></li>
              ))}
            </ul>
          </div>
        </div>
        <div className="border-t border-gray-800 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-sm text-gray-500">&copy; {new Date().getFullYear()} FlameEats. All rights reserved.</p>
          <p className="text-sm text-gray-500">Built with passion for food &amp; technology</p>
        </div>
      </div>
    </footer>
  );
}
