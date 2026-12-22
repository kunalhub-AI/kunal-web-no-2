import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Menu,
  X,
  Play,
  ArrowUpRight,
  UserCircle2,
  PlusCircle,
  Calculator,
  Scale,
  BookOpen,
} from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';
import { SoundControl } from '../ui/SoundControl';
import { MagneticButton } from '../ui/MagneticButton';
import { useSound } from '../../context/SoundContext';
import { useAuth } from '../../context/AuthContext';
import { useMarketplace } from '../../context/MarketplaceContext';

interface NavbarProps {
  onReplayIntro?: () => void;
}

const MAIN_NAV = [
  { label: 'HOME', to: '/' },
  { label: 'BUY', to: '/buy' },
  { label: 'RENT', to: '/rent' },
  { label: 'PROJECTS', to: '/new-projects' },
  { label: 'SERVICES', to: '/#services', hash: 'services' },
  { label: 'ABOUT', to: '/#about', hash: 'about' },
  { label: 'REVIEWS', to: '/#testimonials', hash: 'testimonials' },
  { label: 'CONTACT', to: '/#contact', hash: 'contact' },
];

export const Navbar: React.FC<NavbarProps> = ({ onReplayIntro }) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { playClick, playNavigate, playHover } = useSound();
  const { user } = useAuth();
  const { compareIds } = useMarketplace();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNavClick = (item: (typeof MAIN_NAV)[number], e: React.MouseEvent) => {
    playNavigate();
    setMobileOpen(false);
    if (item.hash) {
      e.preventDefault();
      if (location.pathname !== '/') {
        navigate('/');
        setTimeout(() => {
          document.getElementById(item.hash!)?.scrollIntoView({ behavior: 'smooth' });
        }, 120);
      } else {
        document.getElementById(item.hash)?.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  const handleReplay = () => {
    playClick();
    if (onReplayIntro) {
      onReplayIntro();
    } else {
      try {
        sessionStorage.removeItem('aurelia_intro_seen_session');
      } catch {
        // ignore
      }
      navigate('/');
      window.location.reload();
    }
  };

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
          scrolled
            ? 'bg-[#070914]/92 backdrop-blur-xl border-b border-white/[0.08] shadow-[0_14px_44px_rgba(0,0,0,0.55)]'
            : 'bg-gradient-to-b from-[#060812]/90 via-[#060812]/55 to-transparent'
        }`}
      >
        {/* Top Utility Sub-Bar for Quick Marketplace Tools */}
        <div className="hidden xl:block border-b border-white/[0.06] bg-black/25">
          <div className="max-w-[1440px] mx-auto px-6 py-1.5 flex items-center justify-between text-[10px] tracking-[0.18em] uppercase text-white/60">
            <div className="flex items-center gap-5">
              <Link to="/marketplace" className="hover:text-[#E2C792] transition-colors">
                All 38 Property Categories
              </Link>
              <Link to="/commercial" className="hover:text-[#E2C792] transition-colors">
                Commercial Estates
              </Link>
              <Link to="/calculators" className="inline-flex items-center gap-1 hover:text-[#E2C792] transition-colors">
                <Calculator className="w-3 h-3 text-[#C9A96E]" /> EMI, ROI &amp; Valuation Tools
              </Link>
              <Link to="/insights" className="inline-flex items-center gap-1 hover:text-[#E2C792] transition-colors">
                <BookOpen className="w-3 h-3 text-[#C9A96E]" /> Insights, Builders &amp; FAQ
              </Link>
            </div>
            <div className="flex items-center gap-5">
              <Link to="/compare" className="inline-flex items-center gap-1 hover:text-[#E2C792] transition-colors">
                <Scale className="w-3 h-3 text-purple-300" /> Compare ({compareIds.length})
              </Link>
              <Link
                to="/sell"
                className="inline-flex items-center gap-1 text-[#E2C792] hover:text-white font-semibold transition-colors"
              >
                <PlusCircle className="w-3 h-3" /> Sell / List Property
              </Link>
            </div>
          </div>
        </div>

        {/* Main Header Navigation Row */}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <Link to="/" onClick={() => playNavigate()} className="shrink-0">
            <BrandLogo variant="gold" subtitle="Architecture & Real Estate OS" />
          </Link>

          {/* Exact Clean Navigation Links */}
          <nav className="hidden lg:flex items-center gap-5 xl:gap-6" aria-label="Main navigation">
            {MAIN_NAV.map((item) => {
              const active = !item.hash && location.pathname === item.to;
              return (
                <Link
                  key={item.label}
                  to={item.to}
                  onMouseEnter={() => playHover()}
                  onClick={(e) => handleNavClick(item, e)}
                  className={`relative text-[11px] font-medium tracking-[0.18em] transition-colors py-1 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[1px] after:bg-[#C9A96E] after:transition-all after:duration-300 ${
                    active
                      ? 'text-[#E2C792] after:w-full'
                      : 'text-[#FAF6F0]/78 hover:text-[#E2C792] after:w-0 hover:after:w-full'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right-Side Actions: 3D INTRO | SOUND | CUSTOMER LOGIN | PROPERTY SUITE */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleReplay}
              title="Replay 3D Villa Intro"
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] uppercase tracking-[0.16em] text-[#E2C792] hover:text-white border border-[#C9A96E]/30 hover:border-[#C9A96E] bg-white/[0.03] transition-all"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>3D Intro</span>
            </button>

            <SoundControl compact />

            <Link
              to="/account"
              onClick={() => playNavigate()}
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-medium border border-white/15 bg-white/[0.04] hover:border-[#C9A96E]/60 text-[#FAF6F0] transition-all"
            >
              <UserCircle2 className="w-3.5 h-3.5 text-[#E2C792]" />
              <span>{user && user.role === 'customer' ? user.name.split(' ')[0] : 'Customer Login'}</span>
            </Link>

            <Link to="/dashboard" onClick={() => playNavigate()}>
              <MagneticButton className="btn-amethyst inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-semibold tracking-wide">
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Property Suite</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </MagneticButton>
            </Link>
          </div>

          {/* Mobile Controls */}
          <div className="flex md:hidden items-center gap-2">
            <SoundControl compact />
            <button
              type="button"
              onClick={() => {
                playClick();
                setMobileOpen((v) => !v);
              }}
              aria-label="Toggle navigation menu"
              className="w-10 h-10 rounded-full glass-dark flex items-center justify-center text-[#FAF6F0]"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -18 }}
            className="fixed inset-x-3 top-20 z-50 glass-dark rounded-3xl p-5 border border-[#C9A96E]/25 shadow-2xl md:hidden max-h-[80vh] overflow-y-auto"
          >
            <div className="grid grid-cols-2 gap-2 pb-4 border-b border-white/10">
              {MAIN_NAV.map((item) => (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={(e) => handleNavClick(item, e)}
                  className="rounded-xl px-3 py-2.5 text-xs tracking-[0.18em] uppercase text-[#FAF6F0]/90 bg-white/[0.04] hover:text-[#C9A96E]"
                >
                  {item.label}
                </Link>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 py-4 border-b border-white/10 text-xs">
              <Link to="/marketplace" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-xl bg-white/[0.03] text-[#E2C792]">
                All 38 Categories
              </Link>
              <Link to="/sell" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-xl bg-white/[0.03] text-[#E2C792]">
                Sell / Add Property
              </Link>
              <Link to="/calculators" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-xl bg-white/[0.03] text-white/80">
                EMI &amp; Calculators
              </Link>
              <Link to="/compare" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-xl bg-white/[0.03] text-white/80">
                Compare ({compareIds.length})
              </Link>
              <Link to="/insights" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-xl bg-white/[0.03] text-white/80">
                Insights &amp; FAQ
              </Link>
              <Link to="/commercial" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-xl bg-white/[0.03] text-white/80">
                Commercial
              </Link>
            </div>

            <div className="pt-4 flex flex-col gap-2.5">
              <Link
                to="/account"
                onClick={() => setMobileOpen(false)}
                className="w-full rounded-2xl py-3 px-4 text-center text-xs font-semibold uppercase tracking-widest border border-[#C9A96E]/40 text-[#E2C792]"
              >
                Customer Login / Account
              </Link>
              <Link
                to="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="btn-amethyst w-full rounded-2xl py-3 px-4 text-center text-xs font-semibold uppercase tracking-widest inline-flex items-center justify-center gap-2"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Executive Property Suite</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  handleReplay();
                }}
                className="w-full rounded-2xl py-2.5 px-4 text-xs uppercase tracking-[0.2em] border border-white/15 text-white/75"
              >
                Replay 3D Villa Intro
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
