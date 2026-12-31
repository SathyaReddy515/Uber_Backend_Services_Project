import React, { useState, useEffect } from 'react';
import { useRide } from '../context/RideContext';
import { LiveMap } from '../components/LiveMap';
import { Power, Navigation, Bell, AlertCircle, CheckCircle2 } from 'lucide-react';

export const DriverView: React.FC = () => {
  const {
    activeRide,
    driverAcceptRide,
    driverArriveAtPickup,
    driverStartRide,
    driverCompleteRide,
    estimatedFare,
    distanceKm,
    ridePin,
    captainEarnings,
    captainCompletedTrips,
    lastCaptainPayout,
    pickup,
    drop,
  } = useRide();

  const [isOnline, setIsOnline] = useState(true);
  const [incomingRequest, setIncomingRequest] = useState<boolean>(false);
  const [countdown, setCountdown] = useState(15);
  const [otpInput, setOtpInput] = useState('');
  const [pinError, setPinError] = useState('');

  // If a ride is requested and driver is online, show incoming ride popup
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

  // Reset PIN error when ride transitions
  useEffect(() => {
    setPinError('');
    if (!activeRide || activeRide.status === 'ACCEPTED') {
      setOtpInput('');
    }
  }, [activeRide?.status]);

  const handleVerifyPinAndStart = async () => {
    setPinError('');
    const result = await driverStartRide(otpInput);
    if (!result.ok) {
      setPinError(result.error || `Incorrect PIN. Ask rider for ${ridePin}.`);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[calc(100vh-140px)]">
        {/* Driver Control Panel */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Driver Status Card */}
          <div className="bg-zinc-950 border border-white/15 rounded-2xl p-5 shadow-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-black border border-orange-500/40 flex items-center justify-center text-2xl font-bold">
                🚕
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-white text-base">Rajesh Kumar</h3>
                  <span className="text-[10px] bg-orange-500 text-white font-bold px-2 py-0.5 rounded-full">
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
                  ? 'bg-orange-500 hover:bg-orange-600 text-white shadow-lg shadow-orange-500/25'
                  : 'bg-white text-black hover:bg-zinc-200'
              }`}
            >
              <Power className="w-4 h-4" />
              <span>{isOnline ? 'ONLINE' : 'OFFLINE'}</span>
            </button>
          </div>

          {/* Daily Stats Overview */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3.5 rounded-2xl bg-zinc-950 border border-white/15 text-center">
              <span className="text-[11px] text-zinc-400 block mb-1">Today's Earnings</span>
              <span className="text-lg font-extrabold text-orange-400 font-mono">
                ₹{captainEarnings.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="p-3.5 rounded-2xl bg-zinc-950 border border-white/15 text-center">
              <span className="text-[11px] text-zinc-400 block mb-1">Completed Trips</span>
              <span className="text-lg font-extrabold text-white font-mono">{captainCompletedTrips}</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-zinc-950 border border-white/15 text-center">
              <span className="text-[11px] text-zinc-400 block mb-1">Rating</span>
              <span className="text-lg font-extrabold text-orange-400 font-mono">★ 4.88</span>
            </div>
          </div>

          {/* Latest Settlement Credit Notification */}
          {lastCaptainPayout !== null && (
            <div className="p-3.5 rounded-2xl bg-white text-black flex items-center justify-between shadow-lg">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-orange-500 shrink-0" />
                <div>
                  <span className="text-xs font-extrabold block">Latest Ride Payout Credited (80%)</span>
                  <span className="text-[11px] text-zinc-600">Updated live after rider payment</span>
                </div>
              </div>
              <span className="text-base font-black font-mono text-orange-600">+₹{lastCaptainPayout}</span>
            </div>
          )}

          {/* Incoming Ride Alert Card */}
          {incomingRequest && (
            <div className="bg-zinc-950 border-2 border-orange-500 rounded-2xl p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-orange-400 font-bold text-sm">
                  <Bell className="w-5 h-5 animate-bounce" />
                  <span>NEW RIDE REQUEST!</span>
                </div>
                <div className="w-8 h-8 rounded-full bg-orange-500 text-white font-mono font-bold flex items-center justify-center text-xs">
                  {countdown}s
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-black border border-white/10 space-y-2 text-xs">
                <div>
                  <span className="text-zinc-400 block text-[10px]">PICKUP</span>
                  <span className="text-white font-semibold text-sm">{pickup.address}</span>
                </div>
                <div className="pt-2 border-t border-white/10">
                  <span className="text-zinc-400 block text-[10px]">DROP DESTINATION</span>
                  <span className="text-white font-semibold text-sm">{drop.address}</span>
                </div>
                <div className="pt-2 border-t border-white/10 flex justify-between items-center">
                  <span className="text-zinc-400">Est. Net Earning (80%):</span>
                  <span className="text-base font-extrabold text-orange-400 font-mono">
                    ₹{Math.round(estimatedFare * 0.8)}
                  </span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => setIncomingRequest(false)}
                  className="w-1/3 py-3 rounded-xl bg-white text-black font-bold text-xs hover:bg-zinc-200"
                >
                  Decline
                </button>
                <button
                  onClick={() => {
                    driverAcceptRide();
                    setIncomingRequest(false);
                  }}
                  className="w-2/3 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-lg shadow-orange-500/25 transition-all active:scale-95"
                >
                  ACCEPT TRIP (₹{Math.round(estimatedFare * 0.8)})
                </button>
              </div>
            </div>
          )}

          {/* Active Ride Controls for Driver */}
          {activeRide &&
            (activeRide.status === 'ACCEPTED' ||
              activeRide.status === 'DRIVER_ARRIVING' ||
              activeRide.status === 'RIDE_STARTED') && (
              <div className="bg-zinc-950 border border-white/15 rounded-2xl p-5 shadow-2xl space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <Navigation className="w-5 h-5 text-orange-500" />
                    <span className="text-sm font-bold text-white">
                      {activeRide.status === 'RIDE_STARTED' ? 'Heading to Dropoff' : 'En Route to Pickup'}
                    </span>
                  </div>
                  <span className="text-xs font-mono text-white bg-orange-500 px-2.5 py-0.5 rounded-full font-bold">
                    {activeRide.status}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-zinc-900 border border-white/10 text-xs text-zinc-300 space-y-1.5">
                  <p>
                    Target: <strong className="text-white">{activeRide.status === 'RIDE_STARTED' ? drop.address : pickup.address}</strong>
                  </p>
                  <p className="text-zinc-400">
                    Distance: {distanceKm} km • Net Earning (80%):{' '}
                    <strong className="text-orange-400 font-mono">₹{Math.round(estimatedFare * 0.8)}</strong>
                  </p>
                </div>

                {/* Step 1: Mark Arrived */}
                {activeRide.status === 'ACCEPTED' && (
                  <button
                    onClick={driverArriveAtPickup}
                    className="w-full py-3.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-sm shadow-lg shadow-orange-500/25 transition-all"
                  >
                    I've Arrived at Pickup Point
                  </button>
                )}

                {/* Step 2: Strict 4-Digit PIN Verification */}
                {activeRide.status === 'DRIVER_ARRIVING' && (
                  <div className="space-y-2.5">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 block">
                      Verify Rider 4-Digit PIN (Rider PIN: {ridePin})
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={4}
                        placeholder="Enter PIN (4289)"
                        value={otpInput}
                        onChange={(e) => {
                          setOtpInput(e.target.value.replace(/\D/g, ''));
                          if (pinError) setPinError('');
                        }}
                        className={`w-2/3 bg-black border rounded-xl px-3 py-2.5 text-center text-sm font-mono text-white focus:outline-none ${
                          pinError
                            ? 'border-red-500 ring-2 ring-red-500/20'
                            : 'border-white/20 focus:border-orange-500'
                        }`}
                      />
                      <button
                        onClick={handleVerifyPinAndStart}
                        className="w-1/3 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow transition"
                      >
                        Start Trip
                      </button>
                    </div>
                    {pinError && (
                      <div className="flex items-center gap-1.5 text-xs text-red-400 font-semibold">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{pinError}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Step 3: Complete Trip */}
                {activeRide.status === 'RIDE_STARTED' && (
                  <button
                    onClick={driverCompleteRide}
                    className="w-full py-3.5 rounded-xl bg-white hover:bg-orange-500 hover:text-white text-black font-extrabold text-sm shadow-xl transition-all"
                  >
                    Complete Trip & Request Payment
                  </button>
                )}
              </div>
            )}

          {/* Idle Driver Guide */}
          {!activeRide && !incomingRequest && (
            <div className="p-4 rounded-2xl bg-zinc-950 border border-white/15 text-xs text-zinc-400 space-y-2">
              <span className="text-orange-400 font-bold block">💡 Captain Demand Insights</span>
              <p>
                High passenger request density detected around <strong className="text-white">Koramangala Sony Signal</strong>. Switch to <strong className="text-white">Rider View</strong> to book a ride, then return here to verify PIN <strong className="text-orange-400">{ridePin}</strong> and complete it.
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
