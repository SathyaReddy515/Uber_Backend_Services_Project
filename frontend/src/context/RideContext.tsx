import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  Ride,
  LocationPoint,
  VehicleOption,
  DriverInfo,
  RideStatus,
  PaymentMethod,
  PaymentReceipt,
  AuditRideRecord,
} from '../types';
import { api, VEHICLE_OPTIONS, DEMO_DRIVERS, calculateHaversine } from '../services/api';
import { useAuth } from './AuthContext';
import {
  LatLngPoint,
  fetchRoadRoute,
  generateCurvedRoute,
  calculateBearing,
} from '../utils/routing';

interface RideContextType {
  pickup: LocationPoint;
  drop: LocationPoint;
  selectedVehicle: VehicleOption;
  activeRide: Ride | null;
  matchedDriver: DriverInfo | null;
  driverPosition: LatLngPoint | null;
  driverHeading: number;
  tripRoute: LatLngPoint[];
  driverRoute: LatLngPoint[];
  etaSeconds: number;
  distanceKm: number;
  estimatedFare: number;
  ridePin: string;
  isMatching: boolean;
  isCompleted: boolean;
  isDemoFallback: boolean;
  paymentCompleted: boolean;
  paymentReceipt: PaymentReceipt | null;
  walletBalance: number;
  captainEarnings: number;
  captainCompletedTrips: number;
  lastCaptainPayout: number | null;
  auditRides: AuditRideRecord[];
  totalTripsCount: number;
  totalGmv: number;
  totalPlatformRevenue: number;
  aiSurgeMultiplier: number;
  aiSafetyAlert: string | null;
  setPickup: (p: LocationPoint) => void;
  setDrop: (d: LocationPoint) => void;
  setSelectedVehicle: (v: VehicleOption) => void;
  requestRide: () => Promise<void>;
  cancelRide: () => void;
  driverAcceptRide: () => void;
  driverArriveAtPickup: () => void;
  driverStartRide: (enteredPin?: string) => Promise<{ ok: boolean; error?: string }>;
  driverCompleteRide: () => Promise<void>;
  settlePayment: (method: PaymentMethod) => Promise<PaymentReceipt>;
  resetRide: () => void;
  dismissSafetyAlert: () => void;
}

const INITIAL_AUDIT_RIDES: AuditRideRecord[] = [
  {
    id: 'RIDE-8902',
    rider: 'Priya Sharma',
    driver: 'Rajesh Kumar',
    from: 'Indiranagar Metro',
    to: 'HSR Layout',
    fare: 224,
    status: 'COMPLETED',
    paymentStatus: 'PAID',
    paymentMethod: 'UPI',
    createdAt: '10m ago',
  },
  {
    id: 'RIDE-8903',
    rider: 'Aman Verma',
    driver: 'Mohammed Imran',
    from: 'MG Road',
    to: 'Koramangala',
    fare: 145,
    status: 'RIDE_STARTED',
    paymentStatus: 'PENDING',
    createdAt: '4m ago',
  },
  {
    id: 'RIDE-8904',
    rider: 'Sneha Patel',
    driver: 'Suresh Gowda',
    from: 'Whitefield ITPL',
    to: 'Airport (BLR)',
    fare: 780,
    status: 'ACCEPTED',
    paymentStatus: 'PENDING',
    createdAt: '2m ago',
  },
];

const RideContext = createContext<RideContextType | undefined>(undefined);

export const RideProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();

  const [pickup, setPickup] = useState<LocationPoint>({
    lat: 12.9716,
    lng: 77.5946,
    address: 'MG Road Trinity Circle',
  });

  const [drop, setDrop] = useState<LocationPoint>({
    lat: 12.9352,
    lng: 77.6245,
    address: 'Koramangala Sony Signal',
  });

  const [selectedVehicle, setSelectedVehicle] = useState<VehicleOption>(VEHICLE_OPTIONS[2]);
  const [activeRide, setActiveRide] = useState<Ride | null>(null);
  const [matchedDriver, setMatchedDriver] = useState<DriverInfo | null>(null);
  const [driverPosition, setDriverPosition] = useState<LatLngPoint | null>(null);
  const [driverHeading, setDriverHeading] = useState(0);
  const [tripRoute, setTripRoute] = useState<LatLngPoint[]>(() =>
    generateCurvedRoute(
      { lat: 12.9716, lng: 77.5946 },
      { lat: 12.9352, lng: 77.6245 }
    )
  );
  const [driverRoute, setDriverRoute] = useState<LatLngPoint[]>([]);
  const [etaSeconds, setEtaSeconds] = useState(180);
  const [ridePin] = useState('4289');
  const [isMatching, setIsMatching] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [isDemoFallback, setIsDemoFallback] = useState(false);

  // Payment, Wallet, Captain & Admin Live Ledger States
  const [paymentCompleted, setPaymentCompleted] = useState(false);
  const [paymentReceipt, setPaymentReceipt] = useState<PaymentReceipt | null>(null);
  const [walletBalance, setWalletBalance] = useState<number>(450);
  const [captainEarnings, setCaptainEarnings] = useState<number>(1420);
  const [captainCompletedTrips, setCaptainCompletedTrips] = useState<number>(8);
  const [lastCaptainPayout, setLastCaptainPayout] = useState<number | null>(null);
  const [auditRides, setAuditRides] = useState<AuditRideRecord[]>(INITIAL_AUDIT_RIDES);
  const [totalTripsCount, setTotalTripsCount] = useState<number>(1842);
  const [totalGmv, setTotalGmv] = useState<number>(324900);
  const [totalPlatformRevenue, setTotalPlatformRevenue] = useState<number>(64980);

  // AI PredictaRide States
  const [aiSurgeMultiplier, setAiSurgeMultiplier] = useState(1.15);
  const [aiSafetyAlert, setAiSafetyAlert] = useState<string | null>(null);

  const simulationRef = useRef<number | null>(null);
  const routeIndexRef = useRef<number>(0);

  const upsertAuditRide = (rideId: string, patch: Partial<AuditRideRecord>) => {
    setAuditRides((prev) => {
      const exists = prev.some((r) => r.id === rideId);
      if (exists) {
        return prev.map((r) => (r.id === rideId ? { ...r, ...patch } : r));
      }
      const created: AuditRideRecord = {
        id: rideId,
        rider: patch.rider || user?.name || 'Sathya G. (Rider)',
        driver: patch.driver || 'Searching...',
        from: patch.from || pickup.address,
        to: patch.to || drop.address,
        fare: patch.fare ?? estimatedFare,
        status: patch.status || 'MATCHING',
        paymentStatus: patch.paymentStatus || 'PENDING',
        paymentMethod: patch.paymentMethod,
        createdAt: 'Just now',
      };
      return [created, ...prev];
    });
  };

  // Fetch initial wallet balance if backend is live
  useEffect(() => {
    if (!user?.id) return;
    api
      .getWallet(user.id)
      .then((w) => {
        if (typeof w?.balance === 'number') setWalletBalance(w.balance);
      })
      .catch(() => {
        // Keep local wallet state when backend is offline
      });
  }, [user?.id]);

  // Keep Pickup -> Drop road route updated whenever pickup/drop change
  useEffect(() => {
    let cancelled = false;
    setTripRoute(generateCurvedRoute(pickup, drop));
    fetchRoadRoute(pickup, drop).then((route) => {
      if (!cancelled) setTripRoute(route);
    });
    return () => {
      cancelled = true;
    };
  }, [pickup.lat, pickup.lng, drop.lat, drop.lng]);

  // Subscribe to SSE ride updates when backend is live
  useEffect(() => {
    if (!user?.id) return;
    const controller = new AbortController();
    api
      .subscribeRideEvents(
        user.id,
        (event) => {
          setActiveRide((current) => {
            if (!current || current.id !== event.rideId) return current;
            const validStatuses: RideStatus[] = [
              'REQUESTED',
              'MATCHING',
              'ACCEPTED',
              'DRIVER_ARRIVING',
              'RIDE_STARTED',
              'COMPLETED',
              'CANCELLED',
            ];
            if (!validStatuses.includes(event.status as RideStatus)) return current;
            return { ...current, status: event.status as RideStatus };
          });
        },
        controller.signal
      )
      .catch((error) => {
        if (!controller.signal.aborted) {
          console.warn('Ride notification stream unavailable', error);
        }
      });
    return () => controller.abort();
  }, [user?.id]);

  const distanceKm = calculateHaversine(pickup.lat, pickup.lng, drop.lat, drop.lng);
  const estimatedFare = Math.round(
    (selectedVehicle.baseFare + distanceKm * selectedVehicle.perKm) * aiSurgeMultiplier
  );

  // Periodic AI surge fluctuation for realistic dynamic pricing demo
  useEffect(() => {
    const timer = setInterval(() => {
      const variation = 1.0 + Math.sin(Date.now() / 60000) * 0.35;
      setAiSurgeMultiplier(Math.max(1.0, Math.round(variation * 100) / 100));
    }, 20000);
    return () => clearInterval(timer);
  }, []);

  // Build driver active leg route whenever ride phase transitions
  useEffect(() => {
    if (!activeRide || !driverPosition) {
      setDriverRoute([]);
      return;
    }

    let cancelled = false;

    if (activeRide.status === 'ACCEPTED' || activeRide.status === 'DRIVER_ARRIVING') {
      routeIndexRef.current = 0;
      setDriverRoute(generateCurvedRoute(driverPosition, pickup));
      fetchRoadRoute(driverPosition, pickup).then((route) => {
        if (!cancelled) {
          routeIndexRef.current = 0;
          setDriverRoute(route);
        }
      });
    } else if (activeRide.status === 'RIDE_STARTED') {
      routeIndexRef.current = 0;
      setDriverRoute(tripRoute.length >= 2 ? tripRoute : generateCurvedRoute(pickup, drop));
      fetchRoadRoute(pickup, drop).then((route) => {
        if (!cancelled) {
          routeIndexRef.current = 0;
          setDriverRoute(route);
        }
      });
    } else {
      setDriverRoute([]);
    }

    return () => {
      cancelled = true;
    };
  }, [activeRide?.status, pickup.lat, pickup.lng, drop.lat, drop.lng]);

  // Smooth waypoint-following simulation along the visible route
  useEffect(() => {
    if (!activeRide || !matchedDriver || driverRoute.length < 2) return;

    const isToPickup = activeRide.status === 'ACCEPTED';
    const isToDrop = activeRide.status === 'RIDE_STARTED';
    if (!isToPickup && !isToDrop) return;

    const tickMs = isToPickup ? 900 : 850;
    simulationRef.current = window.setTimeout(() => {
      const nextIdx = routeIndexRef.current + 1;

      if (nextIdx < driverRoute.length) {
        const prevPt = driverRoute[routeIndexRef.current];
        const nextPt = driverRoute[nextIdx];
        routeIndexRef.current = nextIdx;
        setDriverPosition(nextPt);
        setDriverHeading(calculateBearing(prevPt, nextPt));

        const remainingRatio = Math.max(0, (driverRoute.length - 1 - nextIdx) / (driverRoute.length - 1));
        const totalEst = isToPickup ? 180 : Math.max(60, Math.round(distanceKm * 2.5 * 60));
        setEtaSeconds(Math.max(5, Math.round(totalEst * remainingRatio)));
      } else if (isToPickup) {
        setDriverPosition({ lat: pickup.lat, lng: pickup.lng });
        setEtaSeconds(0);
        setActiveRide((prev) => (prev ? { ...prev, status: 'DRIVER_ARRIVING' } : null));
        upsertAuditRide(activeRide.id, { status: 'DRIVER_ARRIVING' });
      } else if (isToDrop) {
        setDriverPosition({ lat: drop.lat, lng: drop.lng });
        setEtaSeconds(0);
        driverCompleteRide();
      }
    }, tickMs);

    return () => {
      if (simulationRef.current) clearTimeout(simulationRef.current);
    };
  }, [activeRide?.status, driverPosition, driverRoute]);

  const requestRide = async () => {
    setIsMatching(true);
    setIsCompleted(false);
    setPaymentCompleted(false);
    setPaymentReceipt(null);
    setIsDemoFallback(false);

    const riderId = user?.id || 'demo-rider-1';
    let createdRide: Ride;

    try {
      createdRide = await api.requestRide({
        riderId,
        riderPhone: user?.phone,
        pickupLatitude: pickup.lat,
        pickupLongitude: pickup.lng,
        pickupAddress: pickup.address,
        dropLatitude: drop.lat,
        dropLongitude: drop.lng,
        dropAddress: drop.address,
        vehicleType: selectedVehicle.id,
      });
    } catch {
      setIsDemoFallback(true);
      createdRide = {
        id: `RIDE-${Math.floor(1000 + Math.random() * 9000)}`,
        riderId,
        pickupLatitude: pickup.lat,
        pickupLongitude: pickup.lng,
        pickupAddress: pickup.address,
        dropLatitude: drop.lat,
        dropLongitude: drop.lng,
        dropAddress: drop.address,
        status: 'MATCHING',
        estimatedFare,
        vehicleType: selectedVehicle.id,
        ridePin,
        createdAt: new Date().toISOString(),
      };
    }

    const displayId = createdRide.id.length > 10 ? `RIDE-${createdRide.id.slice(0, 4).toUpperCase()}` : createdRide.id;
    setActiveRide({ ...createdRide, ridePin });
    upsertAuditRide(createdRide.id, {
      id: displayId,
      rider: user?.name || 'Sathya G. (Rider)',
      driver: 'Matching...',
      from: pickup.address,
      to: drop.address,
      fare: estimatedFare,
      status: 'MATCHING',
      paymentStatus: 'PENDING',
    });

    setTimeout(() => {
      const driver = { ...DEMO_DRIVERS[0] };
      routeIndexRef.current = 0;
      setMatchedDriver(driver);
      setDriverPosition({ lat: driver.lat, lng: driver.lng });
      setActiveRide((prev) =>
        prev && prev.status !== 'CANCELLED'
          ? { ...prev, status: 'ACCEPTED', driverId: driver.id, ridePin }
          : prev
      );
      upsertAuditRide(createdRide.id, {
        driver: driver.name,
        status: 'ACCEPTED',
      });
      setIsMatching(false);
      setEtaSeconds(180);
    }, 2600);
  };

  const driverAcceptRide = () => {
    const driver = { ...DEMO_DRIVERS[0] };
    routeIndexRef.current = 0;
    setMatchedDriver(driver);
    setDriverPosition({ lat: driver.lat, lng: driver.lng });
    setActiveRide((prev) => (prev ? { ...prev, status: 'ACCEPTED', driverId: driver.id, ridePin } : null));
    if (activeRide) {
      upsertAuditRide(activeRide.id, { driver: driver.name, status: 'ACCEPTED' });
    }
    setIsMatching(false);
  };

  const driverArriveAtPickup = () => {
    setDriverPosition({ lat: pickup.lat, lng: pickup.lng });
    setEtaSeconds(0);
    setActiveRide((prev) => (prev ? { ...prev, status: 'DRIVER_ARRIVING' } : null));
    if (activeRide) {
      upsertAuditRide(activeRide.id, { status: 'DRIVER_ARRIVING' });
    }
  };

  const driverStartRide = async (enteredPin?: string): Promise<{ ok: boolean; error?: string }> => {
    const cleanPin = (enteredPin ?? '').trim();
    if (cleanPin !== ridePin) {
      return {
        ok: false,
        error: `Invalid Ride PIN "${cleanPin || 'empty'}". Ask the rider for their 4-digit PIN (${ridePin}).`,
      };
    }

    routeIndexRef.current = 0;
    setDriverPosition({ lat: pickup.lat, lng: pickup.lng });
    setEtaSeconds(Math.max(60, Math.round(distanceKm * 2.5 * 60)));

    if (activeRide && !activeRide.id.startsWith('RIDE-')) {
      try {
        await api.startRide(activeRide.id);
      } catch {
        // Proceed cleanly in UI state
      }
    }

    setActiveRide((prev) => (prev ? { ...prev, status: 'RIDE_STARTED' } : null));
    if (activeRide) {
      upsertAuditRide(activeRide.id, { status: 'RIDE_STARTED' });
    }
    return { ok: true };
  };

  const driverCompleteRide = async () => {
    if (activeRide && !activeRide.id.startsWith('RIDE-')) {
      try {
        await api.completeRide(activeRide.id);
      } catch {
        // Proceed cleanly in UI state
      }
    }

    setActiveRide((prev) =>
      prev ? { ...prev, status: 'COMPLETED', actualFare: estimatedFare } : null
    );
    if (activeRide) {
      upsertAuditRide(activeRide.id, { status: 'COMPLETED', fare: estimatedFare });
    }
    setIsCompleted(true);
  };

  const settlePayment = async (method: PaymentMethod): Promise<PaymentReceipt> => {
    if (paymentCompleted && paymentReceipt) {
      return paymentReceipt;
    }

    const rideId = activeRide?.id || `RIDE-${Date.now()}`;
    let txId = `TXN-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;

    try {
      const res = await api.processPayment({
        rideId,
        riderId: activeRide?.riderId || user?.id || 'demo-rider-1',
        driverId: matchedDriver?.id || 'driver-001',
        amount: estimatedFare,
        method,
      });
      if (res?.transactionId) txId = res.transactionId;
    } catch {
      // Offline / demo settlement fallback
    }

    const captainShare = Math.round(estimatedFare * 0.8 * 100) / 100;
    const platformShare = Math.round(estimatedFare * 0.2 * 100) / 100;

    const receipt: PaymentReceipt = {
      id: `pay-${Date.now()}`,
      transactionId: txId,
      rideId,
      amount: estimatedFare,
      method,
      captainShare,
      platformShare,
      paidAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    if (method === 'WALLET') {
      setWalletBalance((prev) => Math.max(0, Math.round((prev - estimatedFare) * 100) / 100));
    }

    setCaptainEarnings((prev) => Math.round((prev + captainShare) * 100) / 100);
    setCaptainCompletedTrips((prev) => prev + 1);
    setLastCaptainPayout(captainShare);
    setTotalTripsCount((prev) => prev + 1);
    setTotalGmv((prev) => prev + estimatedFare);
    setTotalPlatformRevenue((prev) => Math.round((prev + platformShare) * 100) / 100);

    upsertAuditRide(rideId, {
      status: 'COMPLETED',
      fare: estimatedFare,
      paymentStatus: 'PAID',
      paymentMethod: method,
    });

    setPaymentReceipt(receipt);
    setPaymentCompleted(true);
    return receipt;
  };

  const cancelRide = () => {
    if (simulationRef.current) clearTimeout(simulationRef.current);
    if (activeRide) {
      upsertAuditRide(activeRide.id, { status: 'CANCELLED' });
    }
    setActiveRide(null);
    setIsMatching(false);
    setIsCompleted(false);
    setPaymentCompleted(false);
    setPaymentReceipt(null);
    setMatchedDriver(null);
    setDriverPosition(null);
    setDriverRoute([]);
  };

  const resetRide = () => {
    if (simulationRef.current) clearTimeout(simulationRef.current);
    setActiveRide(null);
    setIsMatching(false);
    setIsCompleted(false);
    setPaymentCompleted(false);
    setPaymentReceipt(null);
    setMatchedDriver(null);
    setDriverPosition(null);
    setDriverRoute([]);
  };

  return (
    <RideContext.Provider
      value={{
        pickup,
        drop,
        selectedVehicle,
        activeRide,
        matchedDriver,
        driverPosition,
        driverHeading,
        tripRoute,
        driverRoute,
        etaSeconds,
        distanceKm,
        estimatedFare,
        ridePin,
        isMatching,
        isCompleted,
        isDemoFallback,
        paymentCompleted,
        paymentReceipt,
        walletBalance,
        captainEarnings,
        captainCompletedTrips,
        lastCaptainPayout,
        auditRides,
        totalTripsCount,
        totalGmv,
        totalPlatformRevenue,
        aiSurgeMultiplier,
        aiSafetyAlert,
        setPickup,
        setDrop,
        setSelectedVehicle,
        requestRide,
        cancelRide,
        driverAcceptRide,
        driverArriveAtPickup,
        driverStartRide,
        driverCompleteRide,
        settlePayment,
        resetRide,
        dismissSafetyAlert: () => setAiSafetyAlert(null),
      }}
    >
      {children}
    </RideContext.Provider>
  );
};

export const useRide = () => {
  const context = useContext(RideContext);
  if (!context) throw new Error('useRide must be used within RideProvider');
  return context;
};
