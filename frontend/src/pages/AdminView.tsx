import React from 'react';
import { LiveMap } from '../components/LiveMap';
import { Activity, Server, Users, ShieldAlert, TrendingUp, Radio } from 'lucide-react';

export const AdminView: React.FC = () => {
  const services = [
    { name: 'auth-service', port: 8081, status: 'UP', latency: '12ms' },
    { name: 'location-service', port: 8082, status: 'UP', latency: '4ms' },
    { name: 'ride-service', port: 8083, status: 'UP', latency: '18ms' },
    { name: 'matching-service', port: 8084, status: 'UP', latency: '9ms' },
    { name: 'payment-service', port: 8085, status: 'UP', latency: '15ms' },
    { name: 'kafka-broker', port: 9092, status: 'UP', latency: '2ms' },
    { name: 'redis-geo', port: 6379, status: 'UP', latency: '1ms' },
  ];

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
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
          </div>
          <p className="text-xs text-zinc-400 mt-1">Real-time microservices telemetrics & fleet telemetry</p>
        </div>

        <div className="flex items-center gap-2 bg-zinc-900 border border-white/10 px-3 py-1.5 rounded-xl text-xs text-zinc-300 font-mono">
          <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
          <span>Event Stream: Kafka 2.4.0 • 3 partitions</span>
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
            <span className="text-xs font-bold text-zinc-300">Live Geospatial Fleet Heatmap</span>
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
              <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded font-mono font-bold">
                ALL SYSTEMS OPERATIONAL
              </span>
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
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                      {s.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-white/10 text-[11px] text-zinc-500 text-center font-mono">
            Docker Compose • 5 Spring Boot + MySQL + Redis + Kafka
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
