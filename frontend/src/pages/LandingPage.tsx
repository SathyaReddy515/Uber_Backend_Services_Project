import React, { useState } from 'react';
import {
  ArrowRight,
  Car,
  Clock3,
  MapPin,
  ShieldCheck,
  Zap,
  Users,
  Shield,
  CheckCircle2,
  Database,
  Server,
  Radio,
  CreditCard,
  Navigation,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRide } from '../context/RideContext';
import { PRESET_LOCATIONS, VEHICLE_OPTIONS, calculateHaversine } from '../services/api';

const ARCHITECTURE_NODES = [
  {
    id: 'client',
    label: '1. React + Leaflet',
    title: 'Unified RBAC Web Client',
    detail: 'Single-page React 18 app with Rider, Captain, and Admin Ops portals, JWT storage, and live OSRM road routing.',
    stack: 'React 18 • TypeScript • Tailwind • Leaflet',
  },
  {
    id: 'auth',
    label: '2. Auth Service',
    title: 'Stateless JWT & OTP Security',
    detail: 'Issues HMAC-SHA256 tokens with role claims (RIDER / DRIVER / ADMIN) and enforces Redis OTP attempt limits.',
    stack: 'Spring Security • JJWT 0.12.6 • Redis',
  },
  {
    id: 'ride',
    label: '3. Ride + Outbox',
    title: 'Transactional Outbox & SSE',
    detail: 'Persists booking state and ride_outbox_events atomically in MySQL before streaming live updates via SSE.',
    stack: 'Spring Data JPA • Flyway • SSE',
  },
  {
    id: 'kafka',
    label: '4. Apache Kafka',
    title: 'Event Bus + Exponential DLQ',
    detail: 'Decouples ride.requested and ride.matched topics with automatic backoff retries and dead-letter queues.',
    stack: 'Kafka • ride.requested • *.DLQ',
  },
  {
    id: 'matching',
    label: '5. Matching + GEO',
    title: 'Circuit-Broken Redis Matching',
    detail: 'Scores captains deterministically (0.6 proximity + 0.4 rating) with Resilience4j & atomic Redis driver leases.',
    stack: 'Redis GEO • OpenFeign • Resilience4j',
  },
  {
    id: 'payment',
    label: '6. Payment Ledger',
    title: 'Optimistic 80/20 Settlement',
    detail: 'Settles rider Wallet/UPI/Cash fares with @Version optimistic locking: 80% Captain payout + 20% platform cut.',
    stack: 'MySQL • Optimistic Locking • Ledger',
  },
];

export const LandingPage: React.FC = () => {
  const { openAuthModal, loginAsDemoRole } = useAuth();
  const { setPickup, setDrop } = useRide();

  const [heroFrom, setHeroFrom] = useState(PRESET_LOCATIONS[2].name);
  const [heroTo, setHeroTo] = useState(PRESET_LOCATIONS[1].name);
  const [heroVehicle, setHeroVehicle] = useState(VEHICLE_OPTIONS[2].id);
  const [activeNode, setActiveNode] = useState(ARCHITECTURE_NODES[0]);

  const fromLoc = PRESET_LOCATIONS.find((l) => l.name === heroFrom) || PRESET_LOCATIONS[2];
  const toLoc = PRESET_LOCATIONS.find((l) => l.name === heroTo) || PRESET_LOCATIONS[1];
  const vehicle = VEHICLE_OPTIONS.find((v) => v.id === heroVehicle) || VEHICLE_OPTIONS[2];
  const previewKm = Math.max(1.2, calculateHaversine(fromLoc.lat, fromLoc.lng, toLoc.lat, toLoc.lng));
  const previewFare = Math.round(vehicle.baseFare + previewKm * vehicle.perKm);

  const handleHeroBook = () => {
    setPickup({ lat: fromLoc.lat, lng: fromLoc.lng, address: fromLoc.name });
    setDrop({ lat: toLoc.lat, lng: toLoc.lng, address: toLoc.name });
    openAuthModal('RIDER');
  };

  return (
    <div className="bg-white text-black">
      {/* ── SCROLL 1: HERO + INTERACTIVE FARE ESTIMATOR ─────────────────────── */}
      <section className="relative overflow-hidden border-b border-zinc-200 bg-white">
        <div className="pointer-events-none absolute -right-28 -top-28 h-96 w-96 rounded-full bg-orange-500/10 blur-3xl" />
        <div className="mx-auto grid min-h-[calc(100vh-74px)] max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8">
          {/* Left Copy */}
          <div className="lg:col-span-7">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-50 px-3.5 py-1.5 text-xs font-bold text-orange-600">
              <span className="h-2 w-2 rounded-full bg-orange-500 animate-pulse" />
              RideFlow 2.0 • Real-Time Microservices Mobility
            </div>

            <h1 className="text-5xl font-black leading-[1.03] tracking-tight text-black sm:text-6xl lg:text-7xl">
              Your city.<br />
              <span className="text-orange-500">Zero friction</span> rides.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-7 text-zinc-600 sm:text-lg">
              Book instant bikes, autos, and cabs powered by event-driven Spring Boot microservices,
              live road routing, PIN-verified pickups, and instant 80/20 ledger settlement.
            </p>

            {/* Orange / Black / White Button Row */}
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                onClick={handleHeroBook}
                className="flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-6 py-3.5 text-sm font-extrabold text-white shadow-xl shadow-orange-500/25 transition hover:bg-orange-600 active:scale-[0.98]"
              >
                Book a Ride <ArrowRight className="h-4 w-4" />
              </button>
              <button
                onClick={() => openAuthModal('DRIVER')}
                className="flex items-center justify-center gap-2 rounded-xl bg-black px-6 py-3.5 text-sm font-extrabold text-white transition hover:bg-zinc-800 active:scale-[0.98]"
              >
                Drive as Captain
              </button>
              <button
                onClick={() => loginAsDemoRole('ADMIN')}
                className="flex items-center justify-center gap-2 rounded-xl border-2 border-black bg-white px-5 py-3.5 text-sm font-extrabold text-black transition hover:bg-zinc-100"
              >
                Live Admin Ops
              </button>
            </div>

            <div className="mt-8 flex flex-wrap gap-6 text-xs font-bold text-zinc-600 sm:text-sm">
              <span className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-orange-500" /> PIN-Verified Start
              </span>
              <span className="flex items-center gap-2">
                <Clock3 className="h-4 w-4 text-orange-500" /> Live OSRM Road Route
              </span>
              <span className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-orange-500" /> 1-Click Demo Fast Pass
              </span>
            </div>
          </div>

          {/* Right Interactive Fare Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border-2 border-black bg-black p-6 text-white shadow-2xl">
              <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500 text-white">
                    <Navigation className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-white">Instant Fare Simulator</p>
                    <p className="text-[11px] text-zinc-400">Bengaluru Metro Grid</p>
                  </div>
                </div>
                <span className="rounded-full bg-orange-500/20 px-2.5 py-1 text-[10px] font-bold text-orange-400">
                  LIVE ESTIMATE
                </span>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Pickup Location
                  </label>
                  <select
                    value={heroFrom}
                    onChange={(e) => setHeroFrom(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-zinc-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-500"
                  >
                    {PRESET_LOCATIONS.map((loc) => (
                      <option key={loc.name} value={loc.name}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Drop Destination
                  </label>
                  <select
                    value={heroTo}
                    onChange={(e) => setHeroTo(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-zinc-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-500"
                  >
                    {PRESET_LOCATIONS.map((loc) => (
                      <option key={loc.name} value={loc.name}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-4 gap-1.5 pt-1">
                  {VEHICLE_OPTIONS.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setHeroVehicle(v.id)}
                      className={`rounded-xl border px-2 py-2 text-center text-[11px] font-bold transition ${
                        heroVehicle === v.id
                          ? 'border-orange-500 bg-orange-500 text-white'
                          : 'border-white/10 bg-zinc-900 text-zinc-300 hover:border-white/30'
                      }`}
                    >
                      {v.name.split(' ')[0]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between rounded-2xl border border-white/10 bg-zinc-900 px-4 py-3">
                <div>
                  <span className="block text-[11px] text-zinc-400">
                    {previewKm} km • ~{Math.round(previewKm * 2.6)} mins
                  </span>
                  <span className="text-xl font-black text-white font-mono">₹{previewFare}</span>
                </div>
                <button
                  onClick={handleHeroBook}
                  className="rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-black transition hover:bg-orange-500 hover:text-white"
                >
                  Continue →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── SCROLL 2: END-TO-END WORKFLOW + 3 RBAC PORTALS ──────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-widest text-orange-500">
              End-to-End Ride Lifecycle
            </p>
            <h2 className="mt-2 text-3xl font-black tracking-tight text-black sm:text-4xl">
              How every RideFlow trip works
            </h2>
          </div>
          <button
            onClick={() => loginAsDemoRole('RIDER')}
            className="self-start rounded-xl bg-black px-5 py-2.5 text-xs font-bold text-white transition hover:bg-orange-500"
          >
            Launch Interactive Demo →
          </button>
        </div>

        {/* 4-Step Workflow */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: '01',
              icon: MapPin,
              title: 'Select Route & Tier',
              text: 'Live OSRM driving route + Haversine fare calculation across Bike, Auto, Mini, and Sedan.',
            },
            {
              step: '02',
              icon: Radio,
              title: 'Atomic GEO Matching',
              text: 'Kafka broadcasts ride.requested; nearest high-rated captain is leased without double booking.',
            },
            {
              step: '03',
              icon: ShieldCheck,
              title: 'PIN 4289 Handoff',
              text: 'Captain navigates to pickup and validates the rider’s 4-digit security PIN before starting.',
            },
            {
              step: '04',
              icon: CreditCard,
              title: '80/20 Settlement',
              text: 'Wallet/UPI/Cash payment settles instantly: 80% credited to Captain, 20% logged in Admin Ops.',
            },
          ].map(({ step, icon: Icon, title, text }) => (
            <div
              key={step}
              className="group rounded-2xl border border-zinc-200 bg-white p-6 transition hover:border-orange-500 hover:shadow-xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500/10 text-orange-500 group-hover:bg-orange-500 group-hover:text-white transition">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="font-mono text-xs font-black text-zinc-300 group-hover:text-orange-500">
                  STEP {step}
                </span>
              </div>
              <h3 className="text-base font-extrabold text-black">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-zinc-600">{text}</p>
            </div>
          ))}
        </div>

        {/* 3 Role Portals */}
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {[
            {
              role: 'RIDER' as const,
              icon: Users,
              badge: 'Customer App',
              title: 'Rider Booking Portal',
              desc: 'Track driver approach routes, share ride PIN 4289, pay once, and rate your captain.',
              cta: 'Open Rider Portal',
              primary: true,
            },
            {
              role: 'DRIVER' as const,
              icon: Car,
              badge: 'Captain App',
              title: 'Captain Earnings Portal',
              desc: 'Go online, accept nearby requests, validate rider PIN, and track live 80% trip payouts.',
              cta: 'Open Captain Portal',
              primary: false,
            },
            {
              role: 'ADMIN' as const,
              icon: Shield,
              badge: 'Control Plane',
              title: 'Admin Operations Center',
              desc: 'Monitor microservice /actuator/health latencies, GMV, and live ride & payment audits.',
              cta: 'Open Admin Ops',
              primary: false,
            },
          ].map(({ role, icon: Icon, badge, title, desc, cta, primary }) => (
            <div
              key={role}
              className="flex flex-col justify-between rounded-3xl border border-zinc-200 bg-zinc-50 p-6 transition hover:border-black"
            >
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <span className="rounded-full bg-black px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                    {badge}
                  </span>
                  <Icon className="h-5 w-5 text-orange-500" />
                </div>
                <h3 className="text-xl font-black text-black">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-zinc-600">{desc}</p>
              </div>

              <button
                onClick={() => openAuthModal(role)}
                className={`mt-6 w-full rounded-xl py-3 text-xs font-extrabold transition ${
                  primary
                    ? 'bg-orange-500 text-white hover:bg-orange-600'
                    : 'bg-black text-white hover:bg-orange-500'
                }`}
              >
                {cta} →
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* ── SCROLL 3: ARCHITECTURE INSPECTOR + FINAL CTA + FOOTER ───────────── */}
      <section className="bg-black py-20 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-widest text-orange-400">
                Production Engineering Architecture
              </p>
              <h2 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl">
                Click any node to inspect the pipeline
              </h2>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
              <Server className="h-4 w-4 text-orange-500" />
              <span>Spring Boot 3.5 • Kafka • Redis GEO • MySQL</span>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Pipeline Node Selector */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:col-span-7">
              {ARCHITECTURE_NODES.map((node) => {
                const selected = activeNode.id === node.id;
                return (
                  <button
                    key={node.id}
                    onClick={() => setActiveNode(node)}
                    className={`rounded-2xl border p-4 text-left transition ${
                      selected
                        ? 'border-orange-500 bg-orange-500 text-white shadow-xl shadow-orange-500/20'
                        : 'border-white/10 bg-zinc-900 text-zinc-200 hover:border-white/30'
                    }`}
                  >
                    <span
                      className={`block font-mono text-[11px] font-bold ${
                        selected ? 'text-orange-100' : 'text-orange-400'
                      }`}
                    >
                      {node.label}
                    </span>
                    <span className="mt-1 block text-sm font-extrabold">{node.title}</span>
                  </button>
                );
              })}
            </div>

            {/* Selected Node Detail Card */}
            <div className="flex flex-col justify-between rounded-3xl border border-white/15 bg-zinc-900 p-6 lg:col-span-5">
              <div>
                <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-orange-500/15 px-3 py-1 text-xs font-bold text-orange-400">
                  <Database className="h-3.5 w-3.5" />
                  <span>{activeNode.label}</span>
                </div>
                <h3 className="text-xl font-black text-white">{activeNode.title}</h3>
                <p className="mt-3 text-sm leading-6 text-zinc-300">{activeNode.detail}</p>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-xs">
                <span className="font-mono text-zinc-400">{activeNode.stack}</span>
                <CheckCircle2 className="h-4 w-4 shrink-0 text-orange-500" />
              </div>
            </div>
          </div>

          {/* Final CTA Banner */}
          <div className="mt-14 flex flex-col items-center justify-between gap-6 rounded-3xl border border-orange-500/40 bg-white px-6 py-8 text-black sm:flex-row sm:px-10">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-orange-600">
                Ready to test live?
              </span>
              <h3 className="mt-1 text-2xl font-black tracking-tight">
                Try Rider, Captain & Admin Ops in under 10 seconds
              </h3>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => loginAsDemoRole('RIDER')}
                className="rounded-xl bg-orange-500 px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-orange-500/25 transition hover:bg-orange-600"
              >
                1-Click Rider Demo
              </button>
              <button
                onClick={() => openAuthModal('RIDER')}
                className="rounded-xl bg-black px-6 py-3.5 text-sm font-extrabold text-white transition hover:bg-zinc-800"
              >
                OTP Sign In
              </button>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-zinc-200 bg-white px-4 py-7 text-center text-xs font-medium text-zinc-500">
        <span className="font-extrabold text-black">RideFlow</span> • Built with Spring Boot 3.5, Apache Kafka, Redis GEO, React & Leaflet
      </footer>
    </div>
  );
};
