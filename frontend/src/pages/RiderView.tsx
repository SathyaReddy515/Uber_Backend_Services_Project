import React, { useState } from 'react';
import { useRide } from '../context/RideContext';
import { VEHICLE_OPTIONS, PRESET_LOCATIONS, api } from '../services/api';
import { LiveMap } from '../components/LiveMap';
import {
  MapPin,
  Navigation,
  Clock,
  Shield,
  Star,
  CheckCircle2,
  Sparkles,
  PhoneCall,
  AlertTriangle,
  RotateCcw,
  Zap
} from 'lucide-react';

export const RiderView: React.FC = () => {
  const {
    pickup,
    drop,
    setPickup,
    setDrop,
    selectedVehicle,
    setSelectedVehicle,
    requestRide,
    cancelRide,
    resetRide,
    activeRide,
    matchedDriver,
    etaSeconds,
    distanceKm,
    estimatedFare,
    isMatching,
    isCompleted,
    aiSurgeMultiplier,
  } = useRide();

  const [paymentMethod, setPaymentMethod] = useState<'WALLET' | 'UPI' | 'CASH'>('WALLET');
  const [rating, setRating] = useState<number>(5);
  const [ratingSubmitted, setRatingSubmitted] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  const formatEta = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs < 10 ? '0' : ''}${secs}s`;
  };

  const handlePay = async () => {
    setIsProcessingPayment(true);
    try {
      await api.processPayment({
        rideId: activeRide?.id || 'demo-ride',
        riderId: activeRide?.riderId || 'rider-1',
        driverId: matchedDriver?.id,
        amount: estimatedFare,
        method: paymentMethod,
      });
    } catch {
      // Allow receipt completion cleanly in offline/demo mode
    } finally {
      setIsProcessingPayment(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[calc(100vh-140px)]">
        {/* Left Control Panel */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* AI PredictaRide Forecast Banner */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-zinc-900 to-zinc-900 border border-amber-500/20 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                <Zap className="w-4 h-4 fill-amber-400" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-amber-300 font-mono">PredictaRide AI</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-400 font-semibold">
                    15-Min Forecast
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400">
                  Surge multiplier active: <strong className="text-white">{aiSurgeMultiplier}x</strong> • Price rising in 12m
                </p>
              </div>
            </div>
          </div>

          {/* Booking States */}
          {!activeRide && !isMatching && (
            <div className="bg-zinc-950 border border-white/10 rounded-2xl p-5 shadow-2xl flex flex-col gap-5">
              <h2 className="text-xl font-bold text-white tracking-tight">Where are you going?</h2>

              {/* Location Selectors */}
              <div className="space-y-3">
                {/* Pickup */}
                <div>
                  <label className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1.5 mb-1.5">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>PICKUP POINT</span>
                  </label>
                  <select
                    value={pickup.address}
                    onChange={(e) => {
                      const loc = PRESET_LOCATIONS.find((l) => l.name === e.target.value);
                      if (loc) setPickup({ lat: loc.lat, lng: loc.lng, address: loc.name });
                    }}
                    className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3.5 py-3 text-sm text-white focus:outline-none focus:border-emerald-500"
                  >
                    {PRESET_LOCATIONS.map((loc) => (
                      <option key={loc.name} value={loc.name}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Drop */}
                <div>
                  <label className="text-[11px] font-semibold text-red-400 flex items-center gap-1.5 mb-1.5">
                    <Navigation className="w-3.5 h-3.5" />
                    <span>DESTINATION</span>
                  </label>
                  <select
                    value={drop.address}
                    onChange={(e) => {
                      const loc = PRESET_LOCATIONS.find((l) => l.name === e.target.value);
                      if (loc) setDrop({ lat: loc.lat, lng: loc.lng, address: loc.name });
                    }}
                    className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3.5 py-3 text-sm text-white focus:outline-none focus:border-red-500"
                  >
                    {PRESET_LOCATIONS.map((loc) => (
                      <option key={loc.name} value={loc.name}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Trip stats */}
              <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-zinc-900/60 border border-white/5 text-xs text-zinc-400">
                <div>
                  Est. Distance: <strong className="text-white font-mono">{distanceKm} km</strong>
                </div>
                <div className="text-right">
                  Est. Duration: <strong className="text-white font-mono">{Math.round(distanceKm * 2.8)} mins</strong>
                </div>
              </div>

              {/* Vehicle Options */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-zinc-400">Available Vehicles</span>
                <div className="space-y-2">
                  {VEHICLE_OPTIONS.map((v) => {
                    const fare = Math.round((v.baseFare + distanceKm * v.perKm) * aiSurgeMultiplier);
                    const isSelected = selectedVehicle.id === v.id;
                    return (
                      <div
                        key={v.id}
                        onClick={() => setSelectedVehicle(v)}
                        className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all duration-200 ${
                          isSelected
                            ? 'bg-zinc-800 border-white text-white shadow-lg'
                            : 'bg-zinc-900/80 border-white/10 text-zinc-300 hover:border-white/20'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">
                            {v.icon === 'bike' ? '🛵' : v.icon === 'auto' ? '🛺' : v.icon === 'sedan' ? '🚘' : '🚗'}
                          </span>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm text-white">{v.name}</span>
                              <span className="text-[10px] text-zinc-400 bg-zinc-800 px-1.5 py-0.2 rounded font-mono">
                                {v.etaMinutes}m away
                              </span>
                            </div>
                            <p className="text-[11px] text-zinc-400">{v.tagline}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-base font-extrabold text-white font-mono">₹{fare}</div>
                          {aiSurgeMultiplier > 1.0 && (
                            <span className="text-[10px] text-amber-400 font-semibold font-mono">
                              ⚡ {aiSurgeMultiplier}x surge
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Action Button */}
              <button
                onClick={requestRide}
                className="w-full py-4 rounded-xl bg-white hover:bg-zinc-200 text-black font-extrabold text-sm shadow-xl transition-all active:scale-[0.98]"
              >
                Request {selectedVehicle.name} • ₹{estimatedFare}
              </button>
            </div>
          )}

          {/* State: Matching Radar */}
          {isMatching && (
            <div className="bg-zinc-950 border border-white/10 rounded-2xl p-6 shadow-2xl flex flex-col items-center text-center gap-5">
              <div className="relative w-24 h-24 flex items-center justify-center my-2">
                <div className="absolute inset-0 rounded-full bg-emerald-500/20 animate-ping" />
                <div className="w-16 h-16 rounded-full bg-emerald-500/30 border border-emerald-500/50 flex items-center justify-center">
                  <span className="text-2xl animate-spin">📡</span>
                </div>
              </div>

              <div>
                <h3 className="text-xl font-bold text-white">Finding Your Driver...</h3>
                <p className="text-xs text-zinc-400 mt-1 max-w-xs mx-auto">
                  We are checking nearby drivers and will confirm your ride shortly.
                </p>
              </div>

              <div className="w-full bg-zinc-900 rounded-xl p-3 border border-white/5 space-y-2 text-left">
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span>Radius: <strong>5.0 km</strong></span>
                  <span className="text-emerald-400 font-mono">3 nearby online</span>
                </div>
                <div className="w-full bg-zinc-800 rounded-full h-1.5 overflow-hidden">
                  <div className="bg-emerald-500 h-full w-2/3 animate-pulse" />
                </div>
              </div>

              <button
                onClick={cancelRide}
                className="text-xs text-red-400 hover:text-red-300 font-semibold p-2"
              >
                Cancel Request
              </button>
            </div>
          )}

          {/* State: Driver Matched / Active Ride */}
          {activeRide && !isMatching && !isCompleted && matchedDriver && (
            <div className="bg-zinc-950 border border-white/10 rounded-2xl p-5 shadow-2xl flex flex-col gap-4">
              {/* Header status badge */}
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div>
                  <span className="text-[11px] font-bold tracking-wider uppercase text-emerald-400">
                    {activeRide.status === 'ACCEPTED'
                      ? '● DRIVER ASSIGNED & ARRIVING'
                      : activeRide.status === 'DRIVER_ARRIVING'
                      ? '● DRIVER REACHED PICKUP'
                      : '● TRIP IN PROGRESS'}
                  </span>
                  <div className="text-lg font-extrabold text-white font-mono mt-0.5">
                    ETA: {formatEta(etaSeconds)}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs text-zinc-400">Ride PIN</span>
                  <div className="text-xl font-extrabold text-emerald-400 font-mono tracking-widest">
                    4289
                  </div>
                </div>
              </div>

              {/* Driver Details Card */}
              <div className="p-3.5 rounded-xl bg-zinc-900 border border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-zinc-800 border-2 border-emerald-500/40 flex items-center justify-center text-xl font-bold">
                    👨‍✈️
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-white text-sm">{matchedDriver.name}</span>
                      <div className="flex items-center gap-0.5 text-xs text-amber-400 font-bold">
                        <Star className="w-3.5 h-3.5 fill-amber-400" />
                        <span>{matchedDriver.rating}</span>
                      </div>
                    </div>
                    <p className="text-xs text-zinc-400">{matchedDriver.vehicleModel}</p>
                    <span className="text-[11px] font-mono text-zinc-300 font-semibold bg-zinc-800 px-1.5 py-0.5 rounded mt-1 inline-block">
                      {matchedDriver.vehicleNumber}
                    </span>
                  </div>
                </div>

                <a
                  href={`tel:${matchedDriver.phone}`}
                  className="w-10 h-10 rounded-full bg-emerald-500 hover:bg-emerald-400 text-black flex items-center justify-center shadow-lg transition-transform active:scale-90"
                >
                  <PhoneCall className="w-4 h-4" />
                </a>
              </div>

              {/* AI Safety Monitoring Pill */}
              <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center gap-2 text-xs text-blue-300">
                <Shield className="w-4 h-4 text-blue-400 shrink-0" />
                <span>
                  <strong>PredictaRide SafeGuard:</strong> Continuous GPS route anomaly check active
                </span>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={cancelRide}
                  className="w-full py-3 rounded-xl bg-zinc-900 hover:bg-red-500/20 hover:text-red-400 text-zinc-400 text-xs font-bold border border-white/10 transition-colors"
                >
                  Cancel Ride
                </button>
              </div>
            </div>
          )}

          {/* State: Completed & Payment Modal */}
          {isCompleted && (
            <div className="bg-zinc-950 border border-white/10 rounded-2xl p-6 shadow-2xl flex flex-col gap-5">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Trip Completed!</h3>
                  <p className="text-xs text-zinc-400">Total distance covered: {distanceKm} km</p>
                </div>
              </div>

              {/* Fare Breakdown */}
              <div className="p-4 rounded-xl bg-zinc-900 border border-white/5 space-y-2 text-xs text-zinc-300">
                <div className="flex justify-between">
                  <span>Base Fare:</span>
                  <span className="font-mono">₹{selectedVehicle.baseFare}</span>
                </div>
                <div className="flex justify-between">
                  <span>Distance Charge ({distanceKm} km × ₹{selectedVehicle.perKm}):</span>
                  <span className="font-mono">₹{Math.round(distanceKm * selectedVehicle.perKm)}</span>
                </div>
                {aiSurgeMultiplier > 1.0 && (
                  <div className="flex justify-between text-amber-400">
                    <span>Surge Multiplier ({aiSurgeMultiplier}x):</span>
                    <span className="font-mono">Applied</span>
                  </div>
                )}
                <div className="border-t border-white/10 pt-2 flex justify-between font-bold text-sm text-white">
                  <span>Total Amount Due:</span>
                  <span className="text-emerald-400 text-base font-mono">₹{estimatedFare}</span>
                </div>
              </div>

              {/* Payment selector */}
              <div>
                <span className="text-xs font-semibold text-zinc-400 block mb-2">Select Payment Method</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['WALLET', 'UPI', 'CASH'] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => setPaymentMethod(m)}
                      className={`p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                        paymentMethod === m
                          ? 'bg-white text-black border-white shadow-md'
                          : 'bg-zinc-900 text-zinc-400 border-white/10 hover:border-white/20'
                      }`}
                    >
                      {m === 'WALLET' ? '💳 Wallet' : m === 'UPI' ? '📱 UPI / GPay' : '💵 Cash'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Rating Component */}
              {!ratingSubmitted ? (
                <div className="p-3.5 rounded-xl bg-zinc-900/60 border border-white/5 space-y-2">
                  <span className="text-xs font-semibold text-zinc-400 block text-center">
                    Rate your captain {matchedDriver?.name}
                  </span>
                  <div className="flex justify-center gap-2">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        onClick={() => setRating(s)}
                        className={`text-2xl transition-transform hover:scale-125 ${
                          s <= rating ? 'text-amber-400' : 'text-zinc-600'
                        }`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 text-xs text-center font-semibold">
                  Thank you for rating! ⭐ Feedback recorded.
                </div>
              )}

              <div className="flex gap-2">
                <button
                  onClick={async () => {
                    await handlePay();
                    setRatingSubmitted(true);
                  }}
                  disabled={isProcessingPayment}
                  className="w-2/3 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-sm shadow-lg shadow-emerald-500/20 transition-all active:scale-95"
                >
                  {isProcessingPayment ? 'Processing...' : `Pay ₹${estimatedFare}`}
                </button>
                <button
                  onClick={() => {
                    setRatingSubmitted(false);
                    resetRide();
                  }}
                  className="w-1/3 py-3.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white font-semibold text-sm border border-white/10"
                >
                  New Ride
                </button>
              </div>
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
