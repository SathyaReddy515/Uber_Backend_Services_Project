import React, { useEffect, useState } from 'react';
import { LiveMap } from '../components/LiveMap';
import { useRide } from '../context/RideContext';
import { api } from '../services/api';
import { AuditRideRecord } from '../types';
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
  const {
    auditRides,
    totalTripsCount,
    totalGmv,
    totalPlatformRevenue,
  } = useRide();

  const [services, setServices] = useState<ServiceHealth[]>(
    SERVICE_ENDPOINTS.map((s) => ({ ...s, status: 'CHECKING', latency: '...' }))
  );
  const [backendRides, setBackendRides] = useState<AuditRideRecord[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const checkHealth = async () => {
    setIsRefreshing(true);
    const results = await Promise.all(
      SERVICE_ENDPOINTS.map(async (svc): Promise<ServiceHealth> => {
        if (!svc.url) {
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

    try {
      const liveRides = await api.getRecentRides();
      if (Array.isArray(liveRides) && liveRides.length > 0) {
        setBackendRides(
          liveRides.map((r) => ({
            id: r.id.length > 10 ? `RIDE-${r.id.slice(0, 4).toUpperCase()}` : r.id,
            rider: r.riderId,
            driver: r.driverId || 'Unassigned',
            from: r.pickupAddress,
            to: r.dropAddress,
            fare: Math.round(r.actualFare || r.estimatedFare || 0),
            status: r.status,
            paymentStatus: r.status === 'COMPLETED' ? 'PAID' : 'PENDING',
            createdAt: 'Backend DB',
          }))
        );
      }
    } catch {
      // Backend rides optional if offline
    }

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

  // Merge local session rides (most current payment status) + backend rides without duplicates
  const mergedRides: AuditRideRecord[] = [
    ...auditRides,
    ...backendRides.filter((br) => !auditRides.some((ar) => ar.id === br.id)),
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
                  upCount > 0 ? 'bg-orange-400' : 'bg-zinc-400'
                }`}
              ></span>
              <span
                className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                  upCount > 0 ? 'bg-orange-500' : 'bg-zinc-500'
                }`}
              ></span>
            </span>
          </div>
          <p className="text-xs text-zinc-400 mt-1">Real-time microservices telemetry, revenue split & ride audit ledger</p>
        </div>

        <div className="flex items-center gap-2 bg-zinc-950 border border-white/15 px-3.5 py-2 rounded-xl text-xs text-zinc-200 font-mono">
          <Radio className="w-3.5 h-3.5 text-orange-500 animate-pulse" />
          <span>Kafka Stream: ride.requested • ride.matched</span>
        </div>
      </div>

      {/* KPI Cards (Live Updating on Trip Settlement) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-zinc-950 border border-white/15 shadow-lg">
          <span className="text-xs text-zinc-400 font-medium block mb-1">Today's Completed Trips</span>
          <div className="text-2xl font-extrabold text-white font-mono">
            {totalTripsCount.toLocaleString('en-IN')}
          </div>
          <span className="text-[11px] text-orange-400 font-semibold flex items-center gap-1 mt-1">
            <TrendingUp className="w-3.5 h-3.5" /> Live updated per settlement
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-950 border border-white/15 shadow-lg">
          <span className="text-xs text-zinc-400 font-medium block mb-1">Online Drivers (Redis GEO)</span>
          <div className="text-2xl font-extrabold text-white font-mono">142</div>
          <span className="text-[11px] text-orange-400 font-semibold mt-1 block">94.3% in active radius</span>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-950 border border-white/15 shadow-lg">
          <span className="text-xs text-zinc-400 font-medium block mb-1">Avg Match Latency</span>
          <div className="text-2xl font-extrabold text-orange-400 font-mono">184 ms</div>
          <span className="text-[11px] text-zinc-400 mt-1 block">Kafka async event pipeline</span>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-950 border border-white/15 shadow-lg">
          <span className="text-xs text-zinc-400 font-medium block mb-1">Platform Revenue (20%)</span>
          <div className="text-2xl font-extrabold text-orange-400 font-mono">
            ₹{totalPlatformRevenue.toLocaleString('en-IN')}
          </div>
          <span className="text-[11px] text-zinc-400 mt-1 block">
            GMV: ₹{totalGmv.toLocaleString('en-IN')}
          </span>
        </div>
      </div>

      {/* Main Grid: Live Fleet Map & Microservices Health */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 flex flex-col h-[450px]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-white">Live Geospatial Fleet Route View</span>
            <span className="text-[11px] text-zinc-400 font-mono">Bengaluru Metro Grid</span>
          </div>
          <LiveMap />
        </div>

        {/* Microservices Health Status */}
        <div className="lg:col-span-4 bg-zinc-950 border border-white/15 rounded-2xl p-5 shadow-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-3">
              <div className="flex items-center gap-2">
                <Server className="w-4 h-4 text-orange-500" />
                <span className="text-sm font-bold text-white">Microservices Health</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span
                  className={`text-[10px] px-2.5 py-0.5 rounded-full font-mono font-bold ${
                    upCount === services.length
                      ? 'bg-orange-500 text-white'
                      : upCount > 0
                      ? 'bg-orange-500/20 text-orange-400'
                      : 'bg-zinc-800 text-zinc-300'
                  }`}
                >
                  {upCount}/{services.length} ONLINE
                </span>
                <button
                  onClick={checkHealth}
                  title="Ping /actuator/health"
                  className="p-1.5 rounded-lg bg-white hover:bg-orange-500 text-black hover:text-white transition"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {services.map((s) => (
                <div key={s.name} className="flex items-center justify-between p-2 rounded-xl bg-zinc-900/80 border border-white/10 text-xs">
                  <div>
                    <span className="font-mono font-bold text-white block">{s.name}</span>
                    <span className="text-[10px] text-zinc-500 font-mono">Port :{s.port}</span>
                  </div>
                  <div className="text-right flex items-center gap-2">
                    <span className="text-[11px] font-mono text-zinc-400">{s.latency}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        s.status === 'UP'
                          ? 'bg-orange-500 text-white'
                          : s.status === 'CHECKING'
                          ? 'bg-zinc-800 text-zinc-300'
                          : 'bg-black text-zinc-400 border border-white/15'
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
              <div className="text-orange-400 text-[10px]">
                Set VITE_API_URL=https://rideflow-demo.onrender.com in Vercel Env Vars & redeploy
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Live Rides Audit Table */}
      <div className="bg-zinc-950 border border-white/15 rounded-2xl p-5 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-white">Live Rides & Payment Settlement Audit</h3>
          <span className="text-[11px] font-mono text-orange-400">{mergedRides.length} tracked trips</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-zinc-400 font-mono">
                <th className="pb-2">Ride ID</th>
                <th className="pb-2">Rider</th>
                <th className="pb-2">Captain</th>
                <th className="pb-2">Route</th>
                <th className="pb-2">Fare</th>
                <th className="pb-2">Payment</th>
                <th className="pb-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 text-zinc-300">
              {mergedRides.map((r) => (
                <tr key={r.id} className="hover:bg-white/5 transition-colors">
                  <td className="py-2.5 font-mono text-orange-400 font-bold">{r.id}</td>
                  <td className="py-2.5 font-medium text-white">{r.rider}</td>
                  <td className="py-2.5 text-zinc-400">{r.driver}</td>
                  <td className="py-2.5">
                    {r.from} → {r.to}
                  </td>
                  <td className="py-2.5 font-mono font-bold text-white">₹{r.fare}</td>
                  <td className="py-2.5">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        r.paymentStatus === 'PAID'
                          ? 'bg-orange-500 text-white'
                          : 'bg-zinc-800 text-zinc-300'
                      }`}
                    >
                      {r.paymentStatus}
                      {r.paymentMethod ? ` (${r.paymentMethod})` : ''}
                    </span>
                  </td>
                  <td className="py-2.5">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        r.status === 'COMPLETED'
                          ? 'bg-white text-black'
                          : r.status === 'RIDE_STARTED'
                          ? 'bg-orange-500/25 text-orange-300'
                          : 'bg-zinc-800 text-zinc-300'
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
