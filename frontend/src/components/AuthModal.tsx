import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { X, ArrowLeft, CheckCircle2 } from 'lucide-react';

export const AuthModal: React.FC = () => {
  const { isAuthModalOpen, closeAuthModal, requestOtp, loginWithOtp } = useAuth();
  const [mode, setMode] = useState<'SIGN_IN' | 'SIGN_UP'>('SIGN_IN');
  const [step, setStep] = useState<'DETAILS' | 'OTP'>('DETAILS');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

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
      setError(mode === 'SIGN_UP' ? 'Enter your name and a valid 10-digit mobile number.' : 'Enter a valid 10-digit mobile number.');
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
      setError('Enter the 6-digit code sent to your phone.');
      return;
    }
    setIsLoading(true);
    const success = await loginWithOtp(phone, otp, 'RIDER', name);
    setIsLoading(false);
    if (!success) setError('We could not verify that code. Please try again.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-3xl bg-white p-7 shadow-2xl sm:p-9">
        <button onClick={close} className="absolute right-5 top-5 rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Close">
          <X className="h-5 w-5" />
        </button>
        <div className="mb-7">
          <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-600"><CheckCircle2 className="h-6 w-6" /></div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-950">{step === 'DETAILS' ? (mode === 'SIGN_IN' ? 'Welcome back' : 'Create your account') : 'Verify your number'}</h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">{step === 'DETAILS' ? 'Use your mobile number to book safe, reliable rides.' : `Enter the 6-digit code sent to +91 ${phone}`}</p>
        </div>

        {step === 'DETAILS' ? (
          <form onSubmit={sendCode} className="space-y-4">
            {mode === 'SIGN_UP' && (
              <label className="block text-sm font-semibold text-slate-700">Full name
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
              </label>
            )}
            <label className="block text-sm font-semibold text-slate-700">Mobile number
              <div className="mt-2 flex overflow-hidden rounded-xl border border-slate-200 bg-slate-50 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10">
                <span className="border-r border-slate-200 px-4 py-3.5 text-slate-500">+91</span>
                <input required value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} maxLength={10} placeholder="98765 43210" className="w-full bg-transparent px-4 py-3.5 text-slate-900 outline-none" />
              </div>
            </label>
            {error && <p className="text-sm font-medium text-red-600">{error}</p>}
            <button disabled={isLoading} className="w-full rounded-xl bg-blue-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:opacity-60">{isLoading ? 'Sending code...' : 'Continue with mobile'}</button>
            <p className="pt-2 text-center text-sm text-slate-500">{mode === 'SIGN_IN' ? "Don't have an account?" : 'Already have an account?'}{' '}
              <button type="button" onClick={() => { setMode(mode === 'SIGN_IN' ? 'SIGN_UP' : 'SIGN_IN'); setError(''); }} className="font-bold text-blue-600 hover:text-blue-700">{mode === 'SIGN_IN' ? 'Sign up' : 'Sign in'}</button>
            </p>
          </form>
        ) : (
          <form onSubmit={verifyCode} className="space-y-4">
            <input autoFocus required value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} maxLength={6} placeholder="000000" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 text-center text-2xl font-bold tracking-[0.5em] text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
            {error && <p className="text-sm font-medium text-red-600">{error}</p>}
            <button disabled={isLoading} className="w-full rounded-xl bg-blue-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:opacity-60">{isLoading ? 'Verifying...' : 'Verify and continue'}</button>
            <button type="button" onClick={() => { setStep('DETAILS'); setOtp(''); setError(''); }} className="mx-auto flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-blue-600"><ArrowLeft className="h-4 w-4" /> Change number</button>
          </form>
        )}
      </div>
    </div>
  );
};
