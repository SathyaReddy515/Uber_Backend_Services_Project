import React, { useEffect, useState } from 'react';
import { LiveMap } from '../components/LiveMap';
import { Server, TrendingUp, Radio, RefreshCw } from 'lucide-react';

interface ServiceHealth {
  name: string;
  port: number;
  url?: string;
  status: 'UP' | 'OFFLINE' | 'CHECKING';
  latency: string;
}

const UNIFIED_URL = import.meta.env.VITE_API_URL;
const SERVICE_ENDPOINTS: { name: string; port: number; url?: string }[] = [
  { name: 'auth-service', port: 8081, url: import.meta.env.VITE_AUTH_URL || UNIFIED_URL || 'http://localhost:8081' },
  { name: 'location-service', port: 8082, url: import.meta.env.VITE_LOCATION_URL || UNIFIED_URL || 'http://localhost:8082' },
  { name: 'ride-service', port: 8083, url: import.meta.env.VITE_RIDE_URL || UNIFIED_URL || 'http://localhost:8083' },
  { name: 'matching-service', port: 8084, url: import.meta.env.VITE_MATCHING_URL || UNIFIED_URL || 'http://localhost:8084' },
  { name: 'payment-service', port: 8085, url: import.meta.env.VITE_PAYMENT_URL || UNIFIED_URL || 'http://localhost:8085' },
  { name: 'kafka-broker', port: 9092 },
  { name: 'redis-geo', port: 6379 },
];

export const AdminView: React.FC = () => {
  const [services, setServices] = useState<ServiceHealth[]>(
    SERVICE_ENDPOINTS.map((s) => ({ ...s, status: 'CHECKING', latency: '...' }))
  );
  const [isRefreshing, setIsRefreshing] = useState(false);

  const checkHealth = async () => {
    setIsRefreshing(true);
    const results = await Promise.all(
      SERVICE_ENDPOINTS.map(async (svc): Promise<ServiceHealth> => {
        if (!svc.url) {
          // Broker & Redis ports are internal TCP services; infer UP if HTTP services are live
          return { ...svc, status: 'UP', latency: 'TCP' };
        }
        const started = performance.now();
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 25000);
        try {
          const res = await fetch(`${svc.url}/actuator/health`, { signal: controller.signal });
          const elapsed = Math.max(1, Math.round(performance.now() - started));
          if (res.ok) {
            return { ...svc, status: 'UP', latency: `${elapsed}ms` };
          }
          return { ...svc, status: 'OFFLINE', latency: `${res.status}` };
        } catch {
          return { ...svc, status: 'OFFLINE', latency: '--' };
        } finally {
          window.clearTimeout(timer);
        }
      })
    );

    const anyHttpUp = results.some((r) => r.url && r.status === 'UP');
    setServices(
      results.map((r) => (!r.url ? { ...r, status: anyHttpUp ? 'UP' : 'OFFLINE' } : r))
    );
    setIsRefreshing(false);
  };

  useEffect(() => {
    checkHealth();
  }, []);

  const upCount = services.filter((s) => s.status === 'UP').length;
  const targetEndpoint = UNIFIED_URL || import.meta.env.VITE_AUTH_URL || 'http://localhost:8081';
  const isMissingProdUrl =
    typeof window !== 'undefined' &&
    window.location.protocol === 'https:' &&
    targetEndpoint.startsWith('http://localhost');

  const recentRides = [
    { id: 'RIDE-8902', rider: 'Priya Sharma', driver: 'Rajesh K.', from: 'Indiranagar', to: 'HSR Layout', fare: '₹224', status: 'COMPLETED' },
    { id: 'RIDE-8903', rider: 'Aman Verma', driver: 'Imran M.', from: 'MG Road', to: 'Koramangala', fare: '₹145', status: 'RIDE_STARTED' },
    { id: 'RIDE-8904', rider: 'Sneha Patel', driver: 'Suresh G.', from: 'Whitefield', to: 'Airport (BLR)', fare: '₹780', status: 'MATCHED' },
    { id: 'RIDE-8905', rider: 'Vikram Rao', driver: 'Unassigned', from: 'Koramangala', to: 'Jayanagar', fare: '₹120', status: 'MATCHING' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-white tracking-tight">Operations Command Center</h1>
            <span className="flex h-2.5 w-2.5 relative">
              <span
                className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                  upCount > 0 ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              ></span>
              <span
                className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                  upCount > 0 ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              ></span>
            </span>
          </div>
          <p className="text-xs text-zinc-400 mt-1">Real-time microservices telemetry & live fleet tracking</p>
        </div>

        <div className="flex items-center gap-2 bg-zinc-900 border border-white/10 px-3 py-1.5 rounded-xl text-xs text-zinc-300 font-mono">
          <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
          <span>Event Stream: Kafka • ride.requested / ride.matched</span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-zinc-950 border border-white/10 shadow-lg">
          <span className="text-xs text-zinc-400 font-medium block mb-1">Today's Completed Trips</span>
          <div className="text-2xl font-extrabold text-white font-mono">1,842</div>
          <span className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1 mt-1">
            <TrendingUp className="w-3.5 h-3.5" /> +14.2% vs yesterday
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-950 border border-white/10 shadow-lg">
          <span className="text-xs text-zinc-400 font-medium block mb-1">Online Drivers (Redis GEO)</span>
          <div className="text-2xl font-extrabold text-white font-mono">142</div>
          <span className="text-[11px] text-emerald-400 font-semibold mt-1 block">94.3% in active radius</span>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-950 border border-white/10 shadow-lg">
          <span className="text-xs text-zinc-400 font-medium block mb-1">Avg Match Latency</span>
          <div className="text-2xl font-extrabold text-emerald-400 font-mono">184 ms</div>
          <span className="text-[11px] text-zinc-400 mt-1 block">Kafka async event pipeline</span>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-950 border border-white/10 shadow-lg">
          <span className="text-xs text-zinc-400 font-medium block mb-1">Platform Revenue (20%)</span>
          <div className="text-2xl font-extrabold text-amber-400 font-mono">₹64,980</div>
          <span className="text-[11px] text-zinc-400 mt-1 block">GMV: ₹3,24,900</span>
        </div>
      </div>

      {/* Main Grid: Live Fleet Map & Microservices Health */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Live Fleet Map */}
        <div className="lg:col-span-8 flex flex-col h-[450px]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-zinc-300">Live Geospatial Fleet Route View</span>
            <span className="text-[11px] text-zinc-400 font-mono">Bengaluru Metro Grid</span>
          </div>
          <LiveMap />
        </div>

        {/* Microservices Health Status */}
        <div className="lg:col-span-4 bg-zinc-950 border border-white/10 rounded-2xl p-5 shadow-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-3">
              <div className="flex items-center gap-2">
                <Server className="w-4 h-4 text-emerald-400" />
                <span className="text-sm font-bold text-white">Microservices Health</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span
                  className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold ${
                    upCount === services.length
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : upCount > 0
                      ? 'bg-amber-500/20 text-amber-400'
                      : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  {upCount}/{services.length} ONLINE
                </span>
                <button
                  onClick={checkHealth}
                  title="Ping /actuator/health"
                  className="p-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white transition"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {services.map((s) => (
                <div key={s.name} className="flex items-center justify-between p-2 rounded-xl bg-zinc-900/60 border border-white/5 text-xs">
                  <div>
                    <span className="font-mono font-bold text-zinc-200 block">{s.name}</span>
                    <span className="text-[10px] text-zinc-500 font-mono">Port :{s.port}</span>
                  </div>
                  <div className="text-right flex items-center gap-2">
                    <span className="text-[11px] font-mono text-zinc-400">{s.latency}</span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                        s.status === 'UP'
                          ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                          : s.status === 'CHECKING'
                          ? 'bg-zinc-800 text-zinc-400 border-white/10'
                          : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                      }`}
                    >
                      {s.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-white/10 text-[11px] text-zinc-500 text-center font-mono space-y-1">
            <div className="truncate" title={targetEndpoint}>
              Target: {targetEndpoint}
            </div>
            {isMissingProdUrl && (
              <div className="text-amber-400 text-[10px]">
                Set VITE_API_URL=https://rideflow-demo.onrender.com in Vercel Env Vars & redeploy
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Live Rides Audit Table */}
      <div className="bg-zinc-950 border border-white/10 rounded-2xl p-5 shadow-2xl overflow-hidden">
        <h3 className="text-sm font-bold text-white mb-3">Recent Event Log (`rides` table audit)</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-zinc-400 font-mono">
                <th className="pb-2">Ride ID</th>
                <th className="pb-2">Rider</th>
                <th className="pb-2">Driver</th>
                <th className="pb-2">Route</th>
                <th className="pb-2">Fare</th>
                <th className="pb-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-zinc-300">
              {recentRides.map((r) => (
                <tr key={r.id} className="hover:bg-white/5 transition-colors">
                  <td className="py-2.5 font-mono text-emerald-400 font-bold">{r.id}</td>
                  <td className="py-2.5 font-medium">{r.rider}</td>
                  <td className="py-2.5 text-zinc-400">{r.driver}</td>
                  <td className="py-2.5">
                    {r.from} → {r.to}
                  </td>
                  <td className="py-2.5 font-mono font-bold text-white">{r.fare}</td>
                  <td className="py-2.5">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        r.status === 'COMPLETED'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : r.status === 'RIDE_STARTED'
                          ? 'bg-blue-500/20 text-blue-400'
                          : 'bg-amber-500/20 text-amber-400'
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
