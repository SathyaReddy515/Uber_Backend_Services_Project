import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Role } from '../types';
import { X, ArrowLeft, CheckCircle2, User, Car, Shield, Zap } from 'lucide-react';

const ROLE_OPTIONS: { id: Role; label: string; desc: string; icon: React.ReactNode }[] = [
  { id: 'RIDER', label: 'Rider', desc: 'Book & track rides', icon: <User className="h-4 w-4" /> },
  { id: 'DRIVER', label: 'Captain', desc: 'Accept trips & earn', icon: <Car className="h-4 w-4" /> },
  { id: 'ADMIN', label: 'Admin', desc: 'Fleet ops & health', icon: <Shield className="h-4 w-4" /> },
];

export const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    modalDefaultRole,
    closeAuthModal,
    requestOtp,
    loginWithOtp,
    loginAsDemoRole,
  } = useAuth();

  const [mode, setMode] = useState<'SIGN_IN' | 'SIGN_UP'>('SIGN_IN');
  const [selectedRole, setSelectedRole] = useState<Role>(modalDefaultRole);
  const [step, setStep] = useState<'DETAILS' | 'OTP'>('DETAILS');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('123456');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setSelectedRole(modalDefaultRole);
  }, [modalDefaultRole, isAuthModalOpen]);

  if (!isAuthModalOpen) return null;

  const close = () => {
    setStep('DETAILS');
    setError('');
    closeAuthModal();
  };

  const sendCode = (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (phone.length !== 10 || (mode === 'SIGN_UP' && !name.trim())) {
      setError(
        mode === 'SIGN_UP'
          ? 'Enter your name and a valid 10-digit mobile number.'
          : 'Enter a valid 10-digit mobile number.'
      );
      return;
    }
    setIsLoading(true);
    requestOtp(phone).then((success) => {
      setIsLoading(false);
      if (success) setStep('OTP');
      else setError('We could not send a code right now. Please try again.');
    });
  };

  const verifyCode = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (otp.length !== 6) {
      setError('Enter the 6-digit code sent to your phone (demo OTP: 123456).');
      return;
    }
    setIsLoading(true);
    const success = await loginWithOtp(phone, otp, selectedRole, name);
    setIsLoading(false);
    if (!success) setError('Invalid OTP. Use 123456 in demo mode or check auth-service.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-3xl bg-white p-7 text-slate-950 shadow-2xl sm:p-8">
        <button
          onClick={close}
          className="absolute right-5 top-5 rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-6">
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-950">
            {step === 'DETAILS'
              ? mode === 'SIGN_IN'
                ? 'Welcome back'
                : 'Create your account'
              : 'Verify your number'}
          </h2>
          <p className="mt-1.5 text-sm leading-6 text-slate-500">
            {step === 'DETAILS'
              ? 'Select your portal role and sign in via mobile OTP or instant demo access.'
              : `Enter the 6-digit code for +91 ${phone} (Demo OTP: 123456)`}
          </p>
        </div>

        {/* Role Selector (RBAC) */}
        <div className="mb-5 grid grid-cols-3 gap-2">
          {ROLE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSelectedRole(opt.id)}
              className={`flex flex-col items-center rounded-xl border p-2.5 text-center transition ${
                selectedRole === opt.id
                  ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-sm'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300'
              }`}
            >
              {opt.icon}
              <span className="mt-1 text-xs font-bold">{opt.label}</span>
              <span className="text-[10px] text-slate-400">{opt.desc}</span>
            </button>
          ))}
        </div>

        {step === 'DETAILS' ? (
          <form onSubmit={sendCode} className="space-y-4">
            {mode === 'SIGN_UP' && (
              <label className="block text-sm font-semibold text-slate-700">
                Full name
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                />
              </label>
            )}
            <label className="block text-sm font-semibold text-slate-700">
              Mobile number
              <div className="mt-1.5 flex overflow-hidden rounded-xl border border-slate-200 bg-slate-50 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10">
                <span className="border-r border-slate-200 px-4 py-3 text-slate-500">+91</span>
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  maxLength={10}
                  placeholder="98765 43210"
                  className="w-full bg-transparent px-4 py-3 text-slate-900 outline-none"
                />
              </div>
            </label>
            {error && <p className="text-sm font-medium text-red-600">{error}</p>}
            <button
              disabled={isLoading}
              className="w-full rounded-xl bg-blue-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:opacity-60"
            >
              {isLoading ? 'Sending code...' : `Continue as ${selectedRole}`}
            </button>

            {/* 1-Click Demo Fast Pass */}
            <div className="border-t border-slate-200 pt-4">
              <div className="mb-2 flex items-center justify-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <Zap className="h-3.5 w-3.5 text-amber-500" />
                <span>1-Click Demo Fast Pass</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => loginAsDemoRole('RIDER')}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-xs font-bold text-slate-700 transition hover:border-blue-500 hover:bg-blue-50 hover:text-blue-700"
                >
                  Rider Demo
                </button>
                <button
                  type="button"
                  onClick={() => loginAsDemoRole('DRIVER')}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-xs font-bold text-slate-700 transition hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-700"
                >
                  Captain Demo
                </button>
                <button
                  type="button"
                  onClick={() => loginAsDemoRole('ADMIN')}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-xs font-bold text-slate-700 transition hover:border-amber-500 hover:bg-amber-50 hover:text-amber-700"
                >
                  Admin Demo
                </button>
              </div>
            </div>

            <p className="pt-1 text-center text-sm text-slate-500">
              {mode === 'SIGN_IN' ? "Don't have an account?" : 'Already have an account?'}{' '}
              <button
                type="button"
                onClick={() => {
                  setMode(mode === 'SIGN_IN' ? 'SIGN_UP' : 'SIGN_IN');
                  setError('');
                }}
                className="font-bold text-blue-600 hover:text-blue-700"
              >
                {mode === 'SIGN_IN' ? 'Sign up' : 'Sign in'}
              </button>
            </p>
          </form>
        ) : (
          <form onSubmit={verifyCode} className="space-y-4">
            <input
              autoFocus
              required
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              maxLength={6}
              placeholder="123456"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 text-center text-2xl font-bold tracking-[0.5em] text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
            />
            {error && <p className="text-sm font-medium text-red-600">{error}</p>}
            <button
              disabled={isLoading}
              className="w-full rounded-xl bg-blue-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:opacity-60"
            >
              {isLoading ? 'Verifying...' : `Verify & Open ${selectedRole} View`}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep('DETAILS');
                setError('');
              }}
              className="mx-auto flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-blue-600"
            >
              <ArrowLeft className="h-4 w-4" /> Change number
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
