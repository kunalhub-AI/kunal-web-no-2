import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, Mail, User, ArrowLeft, Loader2, Sparkles, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useSound } from '../../context/SoundContext';
import { BrandLogo } from '../ui/BrandLogo';
import { assetUrl } from '../../lib/api';

export const DashboardAuthGate: React.FC = () => {
  const { login, register } = useAuth();
  const { notify } = useToast();
  const { playInteraction, playClick } = useSound();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [title, setTitle] = useState('Senior Estate Advisor');
  const [email, setEmail] = useState('elena@aurelia-atelier.com');
  const [password, setPassword] = useState('Aurelia@2026');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const u = await login(email, password);
        playInteraction();
        notify(`Welcome back, ${u.name}`, 'Aurelia Executive Suite unlocked.', 'success');
      } else {
        const u = await register({ name, email, password, title });
        playInteraction();
        notify(`Account created for ${u.name}`, 'Welcome to Aurelia Property Suite.', 'success');
      }
    } catch (err) {
      setError((err as Error).message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09060C] text-[#FAF6F0] flex items-center justify-center p-5 relative overflow-hidden">
      {/* Background Architectural Glows */}
      <div
        className="pointer-events-none absolute -top-24 -left-24 w-[32rem] h-[32rem] rounded-full blur-[150px] opacity-25"
        style={{ background: 'radial-gradient(circle, #9333EA, transparent 70%)' }}
      />
      <div
        className="pointer-events-none absolute -bottom-24 -right-24 w-[32rem] h-[32rem] rounded-full blur-[150px] opacity-20"
        style={{ background: 'radial-gradient(circle, #C9A96E, transparent 70%)' }}
      />

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 w-full max-w-4xl grid md:grid-cols-12 rounded-[2rem] overflow-hidden dashboard-card shadow-2xl"
      >
        {/* Left Visual Architectural Showcase */}
        <div className="hidden md:flex md:col-span-5 relative flex-col justify-between p-8 overflow-hidden">
          <img
            src={assetUrl('/images/property-villa-1.jpg')}
            alt="Luxury estate architecture"
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D0814] via-[#0D0814]/65 to-[#0D0814]/50" />

          <div className="relative z-10">
            <BrandLogo variant="purple" subtitle="Executive OS" />
          </div>

          <div className="relative z-10 space-y-4">
            <span className="inline-flex items-center gap-1.5 text-[10px] tracking-[0.26em] uppercase text-[#E2C792]">
              <ShieldCheck className="w-3.5 h-3.5" /> JWT Secured Portal
            </span>
            <h2 className="font-serif-editorial text-3xl leading-tight text-[#FAF6F0]">
              Sovereign Portfolio &amp; Atelier Management
            </h2>
            <p className="text-xs text-white/65 leading-relaxed">
              Manage luxury listings, high-res property uploads, active client leads, offers,
              agreements, and live revenue analytics.
            </p>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="md:col-span-7 p-7 sm:p-10">
          <div className="flex items-center justify-between mb-6">
            <Link
              to="/"
              onClick={() => playClick()}
              className="inline-flex items-center gap-1.5 text-xs text-white/60 hover:text-[#E2C792] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Showcase</span>
            </Link>

            <div className="inline-flex rounded-full bg-white/[0.05] p-1 border border-white/10">
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setMode('login');
                  setError('');
                }}
                className={`px-3.5 py-1 rounded-full text-xs font-medium transition-all ${
                  mode === 'login' ? 'bg-purple-600 text-white' : 'text-white/60 hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setMode('register');
                  setError('');
                  setEmail('');
                  setPassword('');
                }}
                className={`px-3.5 py-1 rounded-full text-xs font-medium transition-all ${
                  mode === 'register' ? 'bg-purple-600 text-white' : 'text-white/60 hover:text-white'
                }`}
              >
                Register
              </button>
            </div>
          </div>

          <div className="mb-6">
            <h1 className="font-serif-editorial text-3xl text-[#FAF6F0]">
              {mode === 'login' ? 'Executive Suite Sign In' : 'Create Advisor Account'}
            </h1>
            <p className="text-xs text-white/55 mt-1">
              {mode === 'login'
                ? 'Enter your credentials or use the pre-filled Managing Partner demo account.'
                : 'Register an authenticated account with instant access to Aurelia OS.'}
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-xl bg-rose-500/15 border border-rose-400/35 px-4 py-3 text-xs text-rose-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-white/35 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Julian Sterling"
                      className="w-full rounded-xl bg-black/45 border border-white/12 pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-purple-400"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">
                    Role / Title
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full rounded-xl bg-black/45 border border-white/12 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-purple-400"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-white/35 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="elena@aurelia-atelier.com"
                  className="w-full rounded-xl bg-black/45 border border-white/12 pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-purple-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-white/35 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl bg-black/45 border border-white/12 pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-purple-400"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-amethyst w-full rounded-xl py-3 text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <span>{mode === 'login' ? 'Enter Executive Dashboard' : 'Create Account & Enter'}</span>
              )}
            </button>
          </form>

          {mode === 'login' && (
            <div className="mt-6 rounded-2xl bg-purple-500/10 border border-purple-400/20 p-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-purple-300 font-semibold">
                  <Sparkles className="w-3.5 h-3.5" /> Quick Demo Credentials
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('elena@aurelia-atelier.com');
                    setPassword('Aurelia@2026');
                  }}
                  className="text-[11px] text-[#E2C792] hover:underline"
                >
                  Auto-fill Admin
                </button>
              </div>
              <div className="grid sm:grid-cols-2 gap-2 text-[11px] font-mono-tech text-white/65">
                <div>
                  <span className="text-white/40">Admin:</span> elena@aurelia-atelier.com
                </div>
                <div>
                  <span className="text-white/40">Pass:</span> Aurelia@2026
                </div>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
