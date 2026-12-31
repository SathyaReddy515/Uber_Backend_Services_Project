import React, { useState } from 'react';
import { useRide } from '../context/RideContext';
import { VEHICLE_OPTIONS, PRESET_LOCATIONS } from '../services/api';
import { PaymentMethod } from '../types';
import { LiveMap } from '../components/LiveMap';
import {
  MapPin,
  Navigation,
  Shield,
  Star,
  CheckCircle2,
  PhoneCall,
  Zap,
  Receipt,
  Wallet,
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
    settlePayment,
    activeRide,
    matchedDriver,
    etaSeconds,
    distanceKm,
    estimatedFare,
    ridePin,
    isMatching,
    isCompleted,
    paymentCompleted,
    paymentReceipt,
    walletBalance,
    aiSurgeMultiplier,
  } = useRide();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('WALLET');
  const [rating, setRating] = useState<number>(5);
  const [ratingSubmitted, setRatingSubmitted] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  const formatEta = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs < 10 ? '0' : ''}${secs}s`;
  };

  const handlePay = async () => {
    if (paymentCompleted || isProcessingPayment) return;
    setIsProcessingPayment(true);
    await settlePayment(paymentMethod);
    setIsProcessingPayment(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[calc(100vh-140px)]">
        {/* Left Control Panel */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* AI PredictaRide Forecast Banner */}
          <div className="p-3.5 rounded-2xl bg-zinc-950 border border-orange-500/30 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-orange-500 text-white flex items-center justify-center shrink-0">
                <Zap className="w-4 h-4 fill-white" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-orange-400 font-mono">PredictaRide AI</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-300 font-semibold">
                    15-Min Forecast
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400">
                  Surge multiplier: <strong className="text-white">{aiSurgeMultiplier}x</strong> • Wallet: <strong className="text-orange-400">₹{walletBalance.toFixed(2)}</strong>
                </p>
              </div>
            </div>
          </div>

          {/* Booking States */}
          {!activeRide && !isMatching && (
            <div className="bg-zinc-950 border border-white/15 rounded-2xl p-5 shadow-2xl flex flex-col gap-5">
              <h2 className="text-xl font-extrabold text-white tracking-tight">Where are you going?</h2>

              {/* Location Selectors */}
              <div className="space-y-3">
                <div>
                  <label className="text-[11px] font-bold text-orange-400 flex items-center gap-1.5 mb-1.5">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>PICKUP POINT</span>
                  </label>
                  <select
                    value={pickup.address}
                    onChange={(e) => {
                      const loc = PRESET_LOCATIONS.find((l) => l.name === e.target.value);
                      if (loc) setPickup({ lat: loc.lat, lng: loc.lng, address: loc.name });
                    }}
                    className="w-full bg-zinc-900 border border-white/15 rounded-xl px-3.5 py-3 text-sm text-white focus:outline-none focus:border-orange-500"
                  >
                    {PRESET_LOCATIONS.map((loc) => (
                      <option key={loc.name} value={loc.name}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-white flex items-center gap-1.5 mb-1.5">
                    <Navigation className="w-3.5 h-3.5 text-orange-500" />
                    <span>DESTINATION</span>
                  </label>
                  <select
                    value={drop.address}
                    onChange={(e) => {
                      const loc = PRESET_LOCATIONS.find((l) => l.name === e.target.value);
                      if (loc) setDrop({ lat: loc.lat, lng: loc.lng, address: loc.name });
                    }}
                    className="w-full bg-zinc-900 border border-white/15 rounded-xl px-3.5 py-3 text-sm text-white focus:outline-none focus:border-orange-500"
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
              <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-zinc-900/80 border border-white/10 text-xs text-zinc-400">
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
                            ? 'bg-white text-black border-orange-500 shadow-lg'
                            : 'bg-zinc-900/80 border-white/10 text-zinc-300 hover:border-orange-500/50'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">
                            {v.icon === 'bike' ? '🛵' : v.icon === 'auto' ? '🛺' : v.icon === 'sedan' ? '🚘' : '🚗'}
                          </span>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className={`font-bold text-sm ${isSelected ? 'text-black' : 'text-white'}`}>
                                {v.name}
                              </span>
                              <span
                                className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${
                                  isSelected ? 'bg-black text-white' : 'bg-zinc-800 text-zinc-400'
                                }`}
                              >
                                {v.etaMinutes}m away
                              </span>
                            </div>
                            <p className={`text-[11px] ${isSelected ? 'text-zinc-600' : 'text-zinc-400'}`}>
                              {v.tagline}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={`text-base font-extrabold font-mono ${isSelected ? 'text-black' : 'text-white'}`}>
                            ₹{fare}
                          </div>
                          {aiSurgeMultiplier > 1.0 && (
                            <span className="text-[10px] text-orange-500 font-semibold font-mono">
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
                className="w-full py-4 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-sm shadow-xl shadow-orange-500/25 transition-all active:scale-[0.98]"
              >
                Request {selectedVehicle.name} • ₹{estimatedFare}
              </button>
            </div>
          )}

          {/* State: Matching Radar */}
          {isMatching && (
            <div className="bg-zinc-950 border border-white/15 rounded-2xl p-6 shadow-2xl flex flex-col items-center text-center gap-5">
              <div className="relative w-24 h-24 flex items-center justify-center my-2">
                <div className="absolute inset-0 rounded-full bg-orange-500/25 animate-ping" />
                <div className="w-16 h-16 rounded-full bg-orange-500/20 border border-orange-500 flex items-center justify-center">
                  <span className="text-2xl animate-spin">📡</span>
                </div>
              </div>

              <div>
                <h3 className="text-xl font-bold text-white">Finding Your Captain...</h3>
                <p className="text-xs text-zinc-400 mt-1 max-w-xs mx-auto">
                  Scanning nearby drivers in Redis GEO and reserving the highest-rated match.
                </p>
              </div>

              <div className="w-full bg-zinc-900 rounded-xl p-3 border border-white/10 space-y-2 text-left">
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span>Radius: <strong className="text-white">5.0 km</strong></span>
                  <span className="text-orange-400 font-mono font-bold">3 nearby online</span>
                </div>
                <div className="w-full bg-zinc-800 rounded-full h-1.5 overflow-hidden">
                  <div className="bg-orange-500 h-full w-2/3 animate-pulse" />
                </div>
              </div>

              <button
                onClick={cancelRide}
                className="w-full py-2.5 rounded-xl bg-black border border-white/15 text-xs text-white hover:border-orange-500 font-bold"
              >
                Cancel Request
              </button>
            </div>
          )}

          {/* State: Driver Matched / Active Ride */}
          {activeRide && !isMatching && !isCompleted && matchedDriver && (
            <div className="bg-zinc-950 border border-white/15 rounded-2xl p-5 shadow-2xl flex flex-col gap-4">
              {/* Header status badge */}
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div>
                  <span className="text-[11px] font-bold tracking-wider uppercase text-orange-400">
                    {activeRide.status === 'ACCEPTED'
                      ? '● CAPTAIN ASSIGNED & ARRIVING'
                      : activeRide.status === 'DRIVER_ARRIVING'
                      ? '● CAPTAIN AT PICKUP — SHARE PIN'
                      : '● TRIP IN PROGRESS'}
                  </span>
                  <div className="text-lg font-extrabold text-white font-mono mt-0.5">
                    ETA: {formatEta(etaSeconds)}
                  </div>
                </div>
                <div className="text-right rounded-xl bg-orange-500 px-3 py-1.5 text-white shadow">
                  <span className="text-[10px] font-bold uppercase block text-orange-100">Ride PIN</span>
                  <div className="text-xl font-black font-mono tracking-widest leading-tight">
                    {ridePin}
                  </div>
                </div>
              </div>

              {/* Driver Details Card */}
              <div className="p-3.5 rounded-xl bg-zinc-900 border border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-black border-2 border-orange-500 flex items-center justify-center text-xl font-bold">
                    👨‍✈️
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-white text-sm">{matchedDriver.name}</span>
                      <div className="flex items-center gap-0.5 text-xs text-orange-400 font-bold">
                        <Star className="w-3.5 h-3.5 fill-orange-400" />
                        <span>{matchedDriver.rating}</span>
                      </div>
                    </div>
                    <p className="text-xs text-zinc-400">{matchedDriver.vehicleModel}</p>
                    <span className="text-[11px] font-mono text-white font-semibold bg-black border border-white/10 px-1.5 py-0.5 rounded mt-1 inline-block">
                      {matchedDriver.vehicleNumber}
                    </span>
                  </div>
                </div>

                <a
                  href={`tel:${matchedDriver.phone}`}
                  className="w-10 h-10 rounded-full bg-orange-500 hover:bg-orange-600 text-white flex items-center justify-center shadow-lg transition-transform active:scale-90"
                >
                  <PhoneCall className="w-4 h-4" />
                </a>
              </div>

              {/* AI Safety Monitoring Pill */}
              <div className="p-2.5 rounded-xl bg-zinc-900 border border-white/10 flex items-center gap-2 text-xs text-zinc-300">
                <Shield className="w-4 h-4 text-orange-400 shrink-0" />
                <span>
                  <strong className="text-white">PredictaRide SafeGuard:</strong> Share PIN <strong className="text-orange-400">{ridePin}</strong> only when boarding.
                </span>
              </div>

              <button
                onClick={cancelRide}
                className="w-full py-3 rounded-xl bg-black hover:bg-white hover:text-black text-white text-xs font-bold border border-white/15 transition-colors"
              >
                Cancel Ride
              </button>
            </div>
          )}

          {/* State: Completed & Payment Settlement */}
          {isCompleted && (
            <div className="bg-zinc-950 border border-white/15 rounded-2xl p-6 shadow-2xl flex flex-col gap-5">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-orange-500 text-white flex items-center justify-center shadow-lg shadow-orange-500/25">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-white">
                    {paymentCompleted ? 'Payment Settled!' : 'Trip Completed!'}
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Distance covered: {distanceKm} km • Captain: {matchedDriver?.name || 'Rajesh Kumar'}
                  </p>
                </div>
              </div>

              {/* Fare Breakdown */}
              <div className="p-4 rounded-xl bg-zinc-900 border border-white/10 space-y-2 text-xs text-zinc-300">
                <div className="flex justify-between">
                  <span>Base Fare:</span>
                  <span className="font-mono">₹{selectedVehicle.baseFare}</span>
                </div>
                <div className="flex justify-between">
                  <span>Distance Charge ({distanceKm} km × ₹{selectedVehicle.perKm}):</span>
                  <span className="font-mono">₹{Math.round(distanceKm * selectedVehicle.perKm)}</span>
                </div>
                {aiSurgeMultiplier > 1.0 && (
                  <div className="flex justify-between text-orange-400">
                    <span>Surge Multiplier ({aiSurgeMultiplier}x):</span>
                    <span className="font-mono">Applied</span>
                  </div>
                )}
                <div className="border-t border-white/10 pt-2 flex justify-between font-bold text-sm text-white">
                  <span>{paymentCompleted ? 'Total Paid:' : 'Total Amount Due:'}</span>
                  <span className="text-orange-400 text-base font-mono">₹{estimatedFare}</span>
                </div>
              </div>

              {/* Payment Section OR Verified Receipt */}
              {!paymentCompleted ? (
                <>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-zinc-400">Select Payment Method</span>
                      <span className="text-[11px] font-mono text-orange-400 flex items-center gap-1">
                        <Wallet className="w-3 h-3" /> ₹{walletBalance.toFixed(2)}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {(['WALLET', 'UPI', 'CASH'] as const).map((m) => (
                        <button
                          key={m}
                          onClick={() => setPaymentMethod(m)}
                          className={`p-2.5 rounded-xl border text-xs font-bold transition-all ${
                            paymentMethod === m
                              ? 'bg-orange-500 text-white border-orange-500 shadow-md'
                              : 'bg-black text-zinc-300 border-white/15 hover:border-white'
                          }`}
                        >
                          {m === 'WALLET' ? '💳 Wallet' : m === 'UPI' ? '📱 UPI' : '💵 Cash'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={handlePay}
                    disabled={isProcessingPayment}
                    className="w-full py-4 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-sm shadow-xl shadow-orange-500/25 transition-all active:scale-95 disabled:opacity-60"
                  >
                    {isProcessingPayment ? 'Settling Ledger...' : `Pay ₹${estimatedFare} Now`}
                  </button>
                </>
              ) : (
                paymentReceipt && (
                  <div className="p-4 rounded-xl bg-white text-black space-y-2.5 shadow-xl">
                    <div className="flex items-center justify-between border-b border-zinc-200 pb-2">
                      <span className="flex items-center gap-1.5 text-xs font-black text-black">
                        <Receipt className="w-4 h-4 text-orange-500" />
                        PAYMENT RECEIPT
                      </span>
                      <span className="rounded-full bg-orange-500 px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                        PAID • {paymentReceipt.method}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 text-[11px] text-zinc-600">
                      <span>Transaction ID:</span>
                      <span className="text-right font-mono font-bold text-black">{paymentReceipt.transactionId}</span>
                      <span>Captain Credit (80%):</span>
                      <span className="text-right font-mono font-bold text-black">+₹{paymentReceipt.captainShare}</span>
                      <span>Platform Fee (20%):</span>
                      <span className="text-right font-mono font-bold text-black">₹{paymentReceipt.platformShare}</span>
                      <span>Settled At:</span>
                      <span className="text-right font-mono text-black">{paymentReceipt.paidAt}</span>
                    </div>
                  </div>
                )
              )}

              {/* Rating Component */}
              {!ratingSubmitted ? (
                <div className="p-3.5 rounded-xl bg-zinc-900 border border-white/10 space-y-2">
                  <span className="text-xs font-semibold text-zinc-300 block text-center">
                    Rate your captain {matchedDriver?.name || 'Rajesh Kumar'}
                  </span>
                  <div className="flex justify-center gap-2">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        onClick={() => setRating(s)}
                        className={`text-2xl transition-transform hover:scale-125 ${
                          s <= rating ? 'text-orange-400' : 'text-zinc-600'
                        }`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setRatingSubmitted(true)}
                    className="w-full py-2 rounded-lg bg-black hover:bg-zinc-800 border border-white/15 text-xs font-bold text-white transition"
                  >
                    Submit {rating}★ Rating
                  </button>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-orange-500/15 border border-orange-500/30 text-orange-300 text-xs text-center font-semibold">
                  Thank you for rating {rating}★! Feedback sent to Captain & Admin Ops.
                </div>
              )}

              <button
                onClick={() => {
                  setRatingSubmitted(false);
                  resetRide();
                }}
                className="w-full py-3.5 rounded-xl bg-white hover:bg-zinc-200 text-black font-extrabold text-sm transition"
              >
                Book New Ride
              </button>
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
