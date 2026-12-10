import React, { useState } from 'react';
import { UserAccount } from '../types/gam';
import { loginUserAccount, registerUserAccount } from '../utils/supabaseClient';
import { ADSSU_LOGO_SRC } from './forms/GamUniversityPrintHeader';
import { AeroBubbles } from './AeroBubbles';
import {
  FileSpreadsheet,
  Calculator,
  ShieldCheck,
  Printer,
  Mail,
  Lock,
  User,
  Briefcase,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  Loader2,
  UserPlus,
  LogIn
} from 'lucide-react';

interface Props {
  onAuthenticated: (user: UserAccount, notice?: string) => void;
}

type AuthMode = 'login' | 'register';

const GLASS_CARD =
  'bg-white/[0.52] backdrop-blur-xl border border-white/85 shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.92),0_20px_44px_-12px_rgba(14,116,144,0.18)]';

const GLASS_TILE =
  'bg-white/[0.44] backdrop-blur-md border border-white/75 shadow-[inset_0_1px_1px_rgba(255,255,255,0.88),0_8px_24px_-6px_rgba(14,116,144,0.1)]';

const AERO_PRIMARY_BTN =
  "relative overflow-hidden bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 hover:from-emerald-400 hover:via-teal-400 hover:to-cyan-500 text-white border border-teal-400/80 shadow-md shadow-teal-600/25 after:content-[''] after:absolute after:inset-x-0 after:top-0 after:h-1/2 after:bg-white/25 after:pointer-events-none transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed";

const INPUT_CLASS =
  'w-full pl-9 pr-3 py-2.5 bg-white/85 backdrop-blur-md border border-white/95 ring-1 ring-sky-900/10 rounded-xl text-xs sm:text-[13px] text-[#0F172A] placeholder:text-[#334155]/60 focus:border-teal-400 focus:ring-2 focus:ring-teal-500/30 focus:bg-white focus:outline-none shadow-[inset_0_1px_1px_rgba(255,255,255,0.95)] transition';

export const AuthLandingPage: React.FC<Props> = ({
  onAuthenticated
}) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [designation, setDesignation] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMsg(null);
    setPassword('');
    setConfirmPassword('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg(null);

    if (mode === 'register') {
      if (!fullName.trim()) {
        setErrorMsg('Please enter your full name.');
        return;
      }
      if (password.length < 6) {
        setErrorMsg('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match.');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await loginUserAccount({ email, password });
        if (!res.success || !res.user) {
          setErrorMsg(res.error || 'Unable to sign in. Check your credentials.');
          return;
        }
        onAuthenticated(res.user, res.notice);
      } else {
        const res = await registerUserAccount({
          email,
          password,
          full_name: fullName,
          designation
        });
        if (!res.success || !res.user) {
          setErrorMsg(res.error || 'Unable to create account.');
          return;
        }
        onAuthenticated(res.user, res.notice);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const capabilities = [
    {
      icon: FileSpreadsheet,
      title: '10 COA GAM Appendices',
      desc: 'PR, PO, DV, RCI, JEV, General & Subsidiary Ledgers, Liquidation, and Stock Cards.'
    },
    {
      icon: Calculator,
      title: 'Automated Tax & Totals',
      desc: 'Live line-item sums, 5% VAT & 1% EWT deductions, and instant RCI-to-DV drafts.'
    },
    {
      icon: ShieldCheck,
      title: 'WORM Audit Immutability',
      desc: 'Locked records cannot be altered and record your account ID with UTC timestamps.'
    },
    {
      icon: Printer,
      title: 'Official A4 Print & PDF',
      desc: 'Clean ADSSU university header formatting and multi-page committed filing packets.'
    }
  ];

  return (
    <div className="min-h-screen bg-archival-noise flex flex-col text-[#0F172A] relative">
      {/* Frutiger Aero Aurora Ribbons & Luminous Bokeh Orbs */}
      <div
        className="no-print fixed inset-0 -z-10 pointer-events-none overflow-hidden"
        aria-hidden="true"
      >
        <div
          className="absolute -top-32 -left-24 w-[520px] h-[520px] rounded-full blur-3xl opacity-60"
          style={{ background: 'radial-gradient(circle, #0EA5E9 0%, transparent 68%)' }}
        />
        <div
          className="absolute top-4 -right-24 w-[540px] h-[540px] rounded-full blur-3xl opacity-55"
          style={{ background: 'radial-gradient(circle, #10B981 0%, transparent 68%)' }}
        />
        <div
          className="absolute top-1/3 left-1/3 w-[440px] h-[440px] rounded-full blur-3xl opacity-55"
          style={{ background: 'radial-gradient(circle, #22D3EE 0%, transparent 70%)' }}
        />
        <div
          className="absolute top-16 left-1/4 w-[400px] h-[320px] rounded-full blur-3xl opacity-75"
          style={{ background: 'radial-gradient(circle, #FFFFFF 0%, transparent 72%)' }}
        />
        <div
          className="absolute bottom-[-140px] right-1/4 w-[580px] h-[420px] rounded-full blur-3xl opacity-45"
          style={{ background: 'radial-gradient(circle, #22D3EE 0%, transparent 70%)' }}
        />

        <svg
          className="absolute inset-0 w-full h-full opacity-90"
          viewBox="0 0 1440 900"
          fill="none"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="authAeroRibbonA" x1="0%" y1="0%" x2="100%" y2="25%">
              <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.28" />
              <stop offset="48%" stopColor="#FFFFFF" stopOpacity="0.62" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0.3" />
            </linearGradient>
            <linearGradient id="authAeroRibbonB" x1="100%" y1="10%" x2="0%" y2="45%">
              <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.32" />
              <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0.24" />
            </linearGradient>
          </defs>
          <path
            d="M-140,150 C240,30 580,275 960,120 C1210,20 1370,95 1580,40 L1580,195 C1350,245 1160,175 920,265 C550,405 210,165 -140,265 Z"
            fill="url(#authAeroRibbonA)"
          />
          <path
            d="M-100,340 C270,230 640,445 1030,280 C1260,182 1390,240 1560,190 L1560,310 C1350,355 1210,305 980,405 C590,565 250,335 -100,435 Z"
            fill="url(#authAeroRibbonB)"
          />
        </svg>
      </div>

      {/* Top Glass Bar */}
      <header className="bg-white/45 backdrop-blur-md border-b border-white/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_8px_24px_-6px_rgba(14,116,144,0.12)] sticky top-0 z-30 h-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto h-full flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="relative overflow-hidden w-2.5 h-5 rounded-full bg-gradient-to-b from-emerald-400 via-teal-500 to-cyan-600 inline-block shadow-sm shadow-teal-600/30 after:content-[''] after:absolute after:inset-x-0 after:top-0 after:h-1/2 after:bg-white/30 shrink-0"
              aria-hidden="true"
            />
            <span className="font-bold text-base tracking-tight text-[#0F172A] whitespace-nowrap">
              PhilLedger
            </span>
          </div>

          <span className="text-xs font-medium text-[#334155] truncate">
            ADSSU · COA GAM Volume II
          </span>
        </div>
      </header>

      {/* Main Split Hero + Auth Stage */}
      <main className="relative flex-1 flex items-center py-5 sm:py-10 lg:py-12 px-3 sm:px-6 lg:px-8 overflow-x-clip">
        <AeroBubbles isDashboard />

        <div className="relative z-10 max-w-6xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 items-start lg:items-center">
          {/* Left Column (appears below Auth card on mobile/portrait tablets): University Identity & System Value */}
          <section className="lg:col-span-7 order-2 lg:order-1 space-y-5 sm:space-y-6">
            <div className="hidden lg:inline-flex items-center gap-3 px-3.5 py-2 rounded-2xl bg-white/55 backdrop-blur-md border border-white/85 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_6px_18px_-6px_rgba(14,116,144,0.14)]">
              <img
                src={ADSSU_LOGO_SRC}
                alt="Agusan del Sur State University Seal"
                className="w-9 h-9 object-contain shrink-0 select-none"
                referrerPolicy="no-referrer"
              />
              <div className="leading-tight">
                <div className="text-xs font-bold text-[#0F172A]">
                  Agusan del Sur State University
                </div>
                <div className="text-[11px] font-medium text-[#334155]">
                  Government Accounting &amp; Procurement Workspace
                </div>
              </div>
            </div>

            <div className="space-y-2.5 sm:space-y-3">
              <h1
                className="text-2xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-[#0F172A] leading-[1.14]"
                style={{ textWrap: 'balance' }}
              >
                Digital Government Accounting &amp; Procurement Ledger
              </h1>
              <p className="text-xs sm:text-base text-[#334155] leading-relaxed max-w-xl">
                Prepare, compute, verify, and permanently lock official COA GAM Volume II forms
                in one unified workspace — built for accurate university accounting and clean A4 filing.
              </p>
            </div>

            {/* 2x2 Frosted Capabilities Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-3.5">
              {capabilities.map((cap) => {
                const IconComp = cap.icon;
                return (
                  <div key={cap.title} className={`${GLASS_TILE} rounded-2xl p-3.5 sm:p-4 flex items-start gap-3`}>
                    <div className="relative overflow-hidden p-2 rounded-xl bg-gradient-to-br from-sky-400/25 via-teal-400/20 to-emerald-400/25 border border-white/90 text-teal-800 shrink-0 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)] after:content-[''] after:absolute after:inset-x-0 after:top-0 after:h-1/2 after:bg-white/30 after:pointer-events-none">
                      <IconComp className="w-4 h-4 relative z-10" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-xs sm:text-[13px] font-bold text-[#0F172A]">
                        {cap.title}
                      </h2>
                      <p className="text-[11px] sm:text-xs text-[#334155] mt-1 leading-relaxed">
                        {cap.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Right Column (shown first on mobile/tablet): Frosted Glass Sign In / Register Card */}
          <section className="lg:col-span-5 order-1 lg:order-2 space-y-3">
            {/* Compact Mobile University Banner */}
            <div className="flex lg:hidden items-center gap-2.5 px-3 py-2 rounded-2xl bg-white/55 backdrop-blur-md border border-white/85 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_6px_18px_-6px_rgba(14,116,144,0.14)]">
              <img
                src={ADSSU_LOGO_SRC}
                alt="Agusan del Sur State University Seal"
                className="w-8 h-8 object-contain shrink-0 select-none"
                referrerPolicy="no-referrer"
              />
              <div className="min-w-0 leading-tight">
                <div className="text-xs font-bold text-[#0F172A] truncate">
                  Agusan del Sur State University
                </div>
                <div className="text-[11px] font-medium text-[#334155] truncate">
                  Government Accounting &amp; Procurement Workspace
                </div>
              </div>
            </div>

            <div className={`${GLASS_CARD} rounded-2xl p-5 sm:p-7 space-y-4 sm:space-y-5`}>
              {/* Mode Switcher */}
              <div
                className="grid grid-cols-2 gap-1 p-1 bg-white/60 backdrop-blur-md rounded-xl border border-white/85 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)]"
                role="tablist"
                aria-label="Account authentication mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => switchMode('login')}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    mode === 'login'
                      ? 'relative overflow-hidden bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 text-white shadow-sm shadow-teal-600/20 after:content-[\'\'] after:absolute after:inset-x-0 after:top-0 after:h-1/2 after:bg-white/25 after:pointer-events-none'
                      : 'text-[#334155] hover:text-[#0F172A] hover:bg-white/70'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5 relative z-10" />
                  <span className="relative z-10">Sign In</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  onClick={() => switchMode('register')}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    mode === 'register'
                      ? 'relative overflow-hidden bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 text-white shadow-sm shadow-teal-600/20 after:content-[\'\'] after:absolute after:inset-x-0 after:top-0 after:h-1/2 after:bg-white/25 after:pointer-events-none'
                      : 'text-[#334155] hover:text-[#0F172A] hover:bg-white/70'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5 relative z-10" />
                  <span className="relative z-10">Register</span>
                </button>
              </div>

              <div>
                <h2 className="text-lg font-bold tracking-tight text-[#0F172A]">
                  {mode === 'login' ? 'Sign in to your account' : 'Create a new account'}
                </h2>
                <p className="text-xs text-[#334155] mt-1 leading-relaxed">
                  {mode === 'login'
                    ? 'Enter your email and password to access the PhilLedger workspace.'
                    : 'No account yet? Register your email and password first to get started.'}
                </p>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-rose-50/90 border border-rose-200/90 text-rose-950 text-xs flex items-start gap-2 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85)]"
                >
                  <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                  <span className="leading-snug font-medium">{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
                {mode === 'register' && (
                  <>
                    <div>
                      <label
                        htmlFor="auth-full-name"
                        className="block text-xs font-semibold text-[#0F172A] mb-1.5"
                      >
                        Full Name
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-teal-800/80 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="auth-full-name"
                          type="text"
                          required
                          autoComplete="name"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="e.g., Angelo L. Nuer"
                          className={INPUT_CLASS}
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="auth-designation"
                        className="block text-xs font-semibold text-[#0F172A] mb-1.5"
                      >
                        Office / Designation <span className="font-normal text-[#334155]">(Optional)</span>
                      </label>
                      <div className="relative">
                        <Briefcase className="w-4 h-4 text-teal-800/80 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="auth-designation"
                          type="text"
                          autoComplete="organization-title"
                          value={designation}
                          onChange={(e) => setDesignation(e.target.value)}
                          placeholder="e.g., Accounting Office · Staff"
                          className={INPUT_CLASS}
                        />
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-semibold text-[#0F172A] mb-1.5"
                  >
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-teal-800/80 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@adssu.edu.ph"
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="block text-xs font-semibold text-[#0F172A] mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-teal-800/80 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={mode === 'register' ? 'At least 6 characters' : 'Enter your password'}
                      className={`${INPUT_CLASS} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#334155] hover:text-[#0F172A] rounded-md cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {mode === 'register' && (
                  <div>
                    <label
                      htmlFor="auth-confirm-password"
                      className="block text-xs font-semibold text-[#0F172A] mb-1.5"
                    >
                      Confirm Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-teal-800/80 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-confirm-password"
                        type={showConfirmPassword ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter your password"
                        className={`${INPUT_CLASS} pr-10`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#334155] hover:text-[#0F172A] rounded-md cursor-pointer"
                        aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`${AERO_PRIMARY_BTN} w-full py-2.5 px-4 rounded-xl text-xs sm:text-[13px] font-semibold inline-flex items-center justify-center gap-2 mt-1`}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin relative z-10" />
                      <span className="relative z-10">
                        {mode === 'login' ? 'Signing In...' : 'Creating Account...'}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="relative z-10">
                        {mode === 'login' ? 'Sign In to Workspace' : 'Create Account & Enter'}
                      </span>
                      <ArrowRight className="w-4 h-4 relative z-10" />
                    </>
                  )}
                </button>
              </form>

              <div className="pt-3 border-t border-sky-950/10 text-center text-xs text-[#334155]">
                {mode === 'login' ? (
                  <span>
                    Don&apos;t have an account yet?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('register')}
                      className="font-bold text-teal-800 hover:text-teal-950 underline underline-offset-2 cursor-pointer"
                    >
                      Register first
                    </button>
                  </span>
                ) : (
                  <span>
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="font-bold text-teal-800 hover:text-teal-950 underline underline-offset-2 cursor-pointer"
                    >
                      Sign in here
                    </button>
                  </span>
                )}
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white/[0.42] backdrop-blur-md text-[#334155] border-t border-white/75 text-xs py-4 px-4 sm:px-6 text-center sm:text-left">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span className="font-medium">
            PhilLedger · Agusan del Sur State University · COA GAM Volume II
          </span>
          <span className="text-[11px] text-[#334155]">
            Authenticated Operator Access &amp; Immutable Audit Logging
          </span>
        </div>
      </footer>
    </div>
  );
};
