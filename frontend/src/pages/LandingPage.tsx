import React from 'react';
import { ArrowRight, Car, Clock3, MapPin, ShieldCheck, Star } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LandingPage: React.FC = () => {
  const { openAuthModal } = useAuth();

  return (
    <div className="min-h-screen bg-white text-slate-950">
      <section className="relative overflow-hidden bg-blue-50">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-blue-200/60 blur-3xl" />
        <div className="absolute -bottom-40 left-1/4 h-96 w-96 rounded-full bg-sky-100 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <div className="max-w-xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white px-3 py-1.5 text-xs font-bold text-blue-700 shadow-sm">
              <span className="h-2 w-2 rounded-full bg-blue-600" /> Rides that fit your day
            </div>
            <h1 className="text-5xl font-black leading-[1.05] tracking-tight sm:text-7xl">Your city.<br /><span className="text-blue-600">Your ride.</span></h1>
            <p className="mt-6 max-w-lg text-lg leading-8 text-slate-600">Get where you need to go with comfortable rides, upfront prices, and drivers you can count on.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button onClick={() => openAuthModal('RIDER')} className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white shadow-xl shadow-blue-600/25 transition hover:bg-blue-700">
                Book a ride <ArrowRight className="h-4 w-4" />
              </button>
              <button onClick={() => openAuthModal('RIDER')} className="rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-bold text-slate-700 transition hover:border-blue-300 hover:text-blue-600">Create an account</button>
            </div>
            <div className="mt-10 flex flex-wrap gap-6 text-sm text-slate-600">
              <span className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-blue-600" /> Safe by design</span>
              <span className="flex items-center gap-2"><Clock3 className="h-5 w-5 text-blue-600" /> Always on time</span>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-lg">
            <div className="relative h-[420px] overflow-hidden rounded-[2rem] border border-white bg-white p-3 shadow-2xl shadow-blue-900/10">
              <div className="h-full overflow-hidden rounded-[1.5rem] bg-slate-100">
                <div className="relative h-full bg-[radial-gradient(circle_at_30%_25%,#dbeafe_0_2px,transparent_2px),radial-gradient(circle_at_75%_70%,#bfdbfe_0_2px,transparent_2px)] [background-size:38px_38px]">
                  <div className="absolute left-[18%] top-[25%] h-44 w-2 rotate-45 rounded-full bg-blue-200" />
                  <div className="absolute left-[28%] top-[45%] h-60 w-2 -rotate-[65deg] rounded-full bg-blue-300" />
                  <div className="absolute right-[20%] top-[20%] h-72 w-2 rotate-[70deg] rounded-full bg-blue-200" />
                  <div className="absolute bottom-10 left-8 right-8 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
                    <div className="mb-3 flex items-center justify-between"><span className="text-sm font-bold text-slate-900">Ready when you are</span><span className="rounded-full bg-blue-50 px-2 py-1 text-xs font-bold text-blue-600">3 min away</span></div>
                    <div className="flex items-center gap-3 text-sm text-slate-600"><MapPin className="h-4 w-4 text-blue-600" /> Set your pickup location to see nearby rides</div>
                  </div>
                  <div className="absolute left-[42%] top-[39%] flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-blue-600 text-white shadow-xl"><Car className="h-7 w-7" /></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-xl"><p className="text-sm font-bold uppercase tracking-widest text-blue-600">Simple by design</p><h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Everything you need for a better trip</h2></div>
        <div className="grid gap-5 md:grid-cols-3">
          {[
            { icon: MapPin, title: 'Pick your destination', text: 'Choose your pickup and drop-off in just a few taps.' },
            { icon: ShieldCheck, title: 'Ride with confidence', text: 'Verified drivers, clear trip details, and support when you need it.' },
            { icon: Star, title: 'Arrive happy', text: 'Comfortable vehicles, transparent fares, and a smooth finish.' },
          ].map(({ icon: Icon, title, text }) => <div key={title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><Icon className="h-5 w-5" /></div><h3 className="text-lg font-bold">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-500">{text}</p></div>)}
        </div>
        <div className="mt-14 flex flex-col items-center justify-between gap-5 rounded-2xl bg-slate-950 px-6 py-8 text-white sm:flex-row sm:px-10"><div><p className="text-xl font-bold">Ready for your next ride?</p><p className="mt-1 text-sm text-slate-400">Sign in to book a ride in seconds.</p></div><button onClick={() => openAuthModal('RIDER')} className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold transition hover:bg-blue-500">Get started <ArrowRight className="h-4 w-4" /></button></div>
      </section>
      <footer className="border-t border-slate-200 px-4 py-8 text-center text-sm text-slate-500"><span className="font-bold text-slate-800">RideFlow</span> · Moving people forward</footer>
    </div>
  );
};
