import React, { useState, useEffect } from 'react';
import { useRide } from '../context/RideContext';
import { LiveMap } from '../components/LiveMap';
import { Power, Navigation, Phone, CheckCircle2, Shield, DollarSign, Award, Bell } from 'lucide-react';

export const DriverView: React.FC = () => {
  const {
    activeRide,
    driverAcceptRide,
    driverStartRide,
    driverCompleteRide,
    estimatedFare,
    distanceKm,
    pickup,
    drop,
  } = useRide();

  const [isOnline, setIsOnline] = useState(true);
  const [incomingRequest, setIncomingRequest] = useState<boolean>(false);
  const [countdown, setCountdown] = useState(15);
  const [otpInput, setOtpInput] = useState('');
  const [showOtpInput, setShowOtpInput] = useState(false);

  // If a ride is requested and driver is online, simulate incoming ride popup
  useEffect(() => {
    if (activeRide?.status === 'MATCHING' && isOnline) {
      setIncomingRequest(true);
      setCountdown(15);
    }
  }, [activeRide?.status, isOnline]);

  // Countdown timer for incoming request
  useEffect(() => {
    if (!incomingRequest) return;
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          setIncomingRequest(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [incomingRequest]);

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[calc(100vh-140px)]">
        {/* Driver Control Panel */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Driver Status Card */}
          <div className="bg-zinc-950 border border-white/10 rounded-2xl p-5 shadow-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-zinc-900 border border-white/10 flex items-center justify-center text-2xl font-bold">
                🚕
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-white text-base">Rajesh Kumar</h3>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-400 font-bold px-1.5 py-0.5 rounded border border-emerald-500/30">
                    CAPTAIN
                  </span>
                </div>
                <p className="text-xs text-zinc-400 font-mono">KA 05 AB 1234 • Swift Dzire</p>
              </div>
            </div>

            {/* Online Toggle */}
            <button
              onClick={() => setIsOnline(!isOnline)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all ${
                isOnline
                  ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-500/20'
                  : 'bg-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              <Power className="w-4 h-4" />
              <span>{isOnline ? 'ONLINE' : 'OFFLINE'}</span>
            </button>
          </div>

          {/* Daily Stats Overview */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3.5 rounded-2xl bg-zinc-950 border border-white/10 text-center">
              <span className="text-[11px] text-zinc-400 block mb-1">Today's Earnings</span>
              <span className="text-lg font-extrabold text-emerald-400 font-mono">₹1,420</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-zinc-950 border border-white/10 text-center">
              <span className="text-[11px] text-zinc-400 block mb-1">Completed Trips</span>
              <span className="text-lg font-extrabold text-white font-mono">8</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-zinc-950 border border-white/10 text-center">
              <span className="text-[11px] text-zinc-400 block mb-1">Rating</span>
              <span className="text-lg font-extrabold text-amber-400 font-mono">⭐ 4.88</span>
            </div>
          </div>

          {/* Incoming Ride Alert Modal / Card */}
          {incomingRequest && (
            <div className="bg-gradient-to-b from-zinc-900 to-zinc-950 border-2 border-emerald-500/60 rounded-2xl p-6 shadow-2xl animate-bounce-subtle space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                  <Bell className="w-5 h-5 animate-spin" />
                  <span>NEW RIDE REQUEST!</span>
                </div>
                <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 font-mono font-bold flex items-center justify-center text-xs">
                  {countdown}s
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-black/60 border border-white/10 space-y-2 text-xs">
                <div>
                  <span className="text-zinc-400 block text-[10px]">PICKUP (1.2 km away)</span>
                  <span className="text-white font-semibold text-sm">{pickup.address}</span>
                </div>
                <div className="pt-2 border-t border-white/5">
                  <span className="text-zinc-400 block text-[10px]">DROP DESTINATION</span>
                  <span className="text-white font-semibold text-sm">{drop.address}</span>
                </div>
                <div className="pt-2 border-t border-white/5 flex justify-between items-center">
                  <span className="text-zinc-400">Est. Net Earning (80%):</span>
                  <span className="text-base font-extrabold text-emerald-400 font-mono">
                    ₹{Math.round(estimatedFare * 0.8)}
                  </span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => setIncomingRequest(false)}
                  className="w-1/3 py-3 rounded-xl bg-zinc-800 text-zinc-300 font-bold text-xs"
                >
                  Decline
                </button>
                <button
                  onClick={() => {
                    driverAcceptRide();
                    setIncomingRequest(false);
                  }}
                  className="w-2/3 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs shadow-lg shadow-emerald-500/20 transition-all active:scale-95"
                >
                  ACCEPT TRIP (₹{Math.round(estimatedFare * 0.8)})
                </button>
              </div>
            </div>
          )}

          {/* Active Ride Controls for Driver */}
          {activeRide && (activeRide.status === 'ACCEPTED' || activeRide.status === 'DRIVER_ARRIVING' || activeRide.status === 'RIDE_STARTED') && (
            <div className="bg-zinc-950 border border-white/10 rounded-2xl p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <Navigation className="w-5 h-5 text-emerald-400" />
                  <span className="text-sm font-bold text-white">
                    {activeRide.status === 'RIDE_STARTED' ? 'Heading to Dropoff' : 'En Route to Pickup'}
                  </span>
                </div>
                <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded font-bold">
                  {activeRide.status}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-zinc-900 border border-white/5 text-xs text-zinc-300 space-y-1.5">
                <p>
                  Target: <strong>{activeRide.status === 'RIDE_STARTED' ? drop.address : pickup.address}</strong>
                </p>
                <p className="text-zinc-400">Rider: Sathya G. • +91 98765 00000</p>
              </div>

              {/* Status Action Buttons */}
              {activeRide.status === 'ACCEPTED' && (
                <button
                  onClick={() => {
                    // Mark arrived
                    driverStartRide();
                  }}
                  className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-sm shadow-lg transition-all"
                >
                  I've Arrived at Pickup Point
                </button>
              )}

              {activeRide.status === 'DRIVER_ARRIVING' && (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Enter 4-digit Ride PIN (4289)"
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value)}
                      className="w-2/3 bg-zinc-900 border border-white/10 rounded-xl px-3 py-2.5 text-center text-sm font-mono text-white focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      onClick={driverStartRide}
                      className="w-1/3 py-2.5 rounded-xl bg-emerald-500 text-black font-extrabold text-xs"
                    >
                      Start Trip
                    </button>
                  </div>
                </div>
              )}

              {activeRide.status === 'RIDE_STARTED' && (
                <button
                  onClick={driverCompleteRide}
                  className="w-full py-3.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-extrabold text-sm shadow-xl transition-all"
                >
                  Complete Trip & Collect Payment
                </button>
              )}
            </div>
          )}

          {/* Idle Driver Guide */}
          {!activeRide && !incomingRequest && (
            <div className="p-4 rounded-2xl bg-zinc-900/50 border border-white/5 text-xs text-zinc-400 space-y-2">
              <span className="text-white font-bold block">💡 Captain Demand Insights</span>
              <p>
                High passenger request density detected around <strong>Koramangala Sony Signal</strong> (+22% ride requests). Stay within 1.5km to maximize matching probability.
              </p>
            </div>
          )}
        </div>

        {/* Right Live Map Column */}
        <div className="lg:col-span-7 flex flex-col h-[500px] lg:h-auto">
          <LiveMap />
        </div>
      </div>
    </div>
  );
};
