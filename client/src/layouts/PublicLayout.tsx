import { useState } from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Menu, X, Mail } from 'lucide-react';
import { FaInstagram, FaFacebook, FaTwitter } from 'react-icons/fa'; // <-- add this
import { useCart } from '../context/CartContext';

const SOCIAL_LINKS = [
  { icon: FaInstagram, href: 'https://instagram.com', label: 'Instagram' },
  { icon: FaFacebook, href: 'https://facebook.com', label: 'Facebook' },
  { icon: FaTwitter, href: 'https://twitter.com', label: 'Twitter' },
];

export default function PublicLayout() {
  const { totalItems } = useCart();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/products', label: 'Shop' },
    { to: '/track-order', label: 'My Orders' },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-stone-50">
      <header className="sticky top-0 z-40 border-b border-stone-200 bg-stone-50/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-700/10 ring-1 ring-teal-700/20">
              <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4 text-teal-800">
                <path
                  d="M9 2h6v3.2c0 .4.16.78.44 1.06l1.3 1.3c.4.4.63.95.63 1.52V20a2 2 0 0 1-2 2H8.63a2 2 0 0 1-2-2V9.08c0-.57.23-1.11.63-1.52l1.3-1.3A1.5 1.5 0 0 0 9 5.2V2Z"
                  stroke="currentColor"
                  strokeWidth="1.4"
                />
                <path d="M8.5 12h7" stroke="currentColor" strokeWidth="1.4" />
              </svg>
            </div>
            <span className="font-serif text-[18px] font-medium tracking-tight text-stone-900 sm:text-[19px]">
              Your Bottle Shop
            </span>
          </Link>

          <nav className="hidden items-center gap-8 md:flex">
            {navLinks.map((link) => (
              <Link key={link.to} to={link.to} className="text-[14px] text-stone-600 hover:text-stone-900">
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1">
            <button
              onClick={() => navigate('/cart')}
              className="relative flex h-9 w-9 items-center justify-center rounded-full text-stone-700 hover:bg-stone-200/60"
              aria-label="View cart"
            >
              <ShoppingBag className="h-[19px] w-[19px]" strokeWidth={1.75} />
              {totalItems > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-teal-700 text-[10px] font-medium text-white">
                  {totalItems}
                </span>
              )}
            </button>

            <button
              onClick={() => setIsMobileMenuOpen((v) => !v)}
              className="flex h-9 w-9 items-center justify-center rounded-full text-stone-700 hover:bg-stone-200/60 md:hidden"
              aria-label="Toggle menu"
            >
              {isMobileMenuOpen ? <X className="h-5 w-5" strokeWidth={1.75} /> : <Menu className="h-5 w-5" strokeWidth={1.75} />}
            </button>
          </div>
        </div>

        {isMobileMenuOpen && (
          <nav className="border-t border-stone-200 bg-stone-50 px-4 py-3 md:hidden">
            <div className="flex flex-col gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="rounded-md px-2 py-2.5 text-[14.5px] text-stone-700 hover:bg-stone-100"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-stone-200 bg-white">
        <div className="mx-auto max-w-6xl px-6 py-12">
          <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <span className="font-serif text-[17px] font-medium text-stone-900">Your Bottle Shop</span>
              <p className="mt-2 max-w-xs text-[13.5px] leading-relaxed text-stone-500">
                Reusable, refillable bottles made for everyday life. Based in Accra, shipped nationwide.
              </p>
              <div className="mt-4 flex items-center gap-2">
                {SOCIAL_LINKS.map((social) => (
      <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-100 text-stone-500 hover:bg-stone-200 hover:text-stone-800"
                  >
                    <social.icon className="h-[15px] w-[15px]" strokeWidth={1.75} />
                  </a>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[12px] font-medium uppercase tracking-wide text-stone-400">Shop</p>
              <div className="mt-3 flex flex-col gap-2.5">
                <Link to="/products" className="text-[13.5px] text-stone-600 hover:text-stone-900">All products</Link>
                <Link to="/cart" className="text-[13.5px] text-stone-600 hover:text-stone-900">Cart</Link>
                <Link to="/track-order" className="text-[13.5px] text-stone-600 hover:text-stone-900">Track an order</Link>
              </div>
            </div>

            <div>
              <p className="text-[12px] font-medium uppercase tracking-wide text-stone-400">Company</p>
              <div className="mt-3 flex flex-col gap-2.5">
                <a href="#about" className="text-[13.5px] text-stone-600 hover:text-stone-900">About us</a>
                <a href="#" className="text-[13.5px] text-stone-600 hover:text-stone-900">Contact</a>
                <a href="#" className="text-[13.5px] text-stone-600 hover:text-stone-900">FAQs</a>
              </div>
            </div>

            <div>
              <p className="text-[12px] font-medium uppercase tracking-wide text-stone-400">Contact</p>
              <div className="mt-3 flex flex-col gap-2.5">
                <span className="text-[13.5px] text-stone-600">Accra, Ghana</span>
                <a href="mailto:hello@yourbottleshop.co" className="flex items-center gap-1.5 text-[13.5px] text-stone-600 hover:text-stone-900">
                  <Mail className="h-3.5 w-3.5" strokeWidth={1.75} />
                  hello@yourbottleshop.co
                </a>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-3 border-t border-stone-100 pt-6 text-[12px] text-stone-400 sm:flex-row sm:items-center sm:justify-between">
            <span>© {new Date().getFullYear()} Your Bottle Shop. All rights reserved.</span>
            <div className="flex gap-4">
              <a href="#" className="hover:text-stone-600">Privacy policy</a>
              <a href="#" className="hover:text-stone-600">Terms of service</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}