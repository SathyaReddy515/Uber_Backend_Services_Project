import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { Ride, LocationPoint, VehicleOption, DriverInfo, RideStatus } from '../types';
import { api, VEHICLE_OPTIONS, DEMO_DRIVERS, calculateHaversine } from '../services/api';
import { useAuth } from './AuthContext';

interface RideContextType {
  pickup: LocationPoint;
  drop: LocationPoint;
  selectedVehicle: VehicleOption;
  activeRide: Ride | null;
  matchedDriver: DriverInfo | null;
  driverPosition: { lat: number; lng: number } | null;
  driverHeading: number;
  etaSeconds: number;
  distanceKm: number;
  estimatedFare: number;
  isMatching: boolean;
  isCompleted: boolean;
  aiSurgeMultiplier: number;
  aiSafetyAlert: string | null;
  setPickup: (p: LocationPoint) => void;
  setDrop: (d: LocationPoint) => void;
  setSelectedVehicle: (v: VehicleOption) => void;
  requestRide: () => Promise<void>;
  cancelRide: () => void;
  driverAcceptRide: () => void;
  driverStartRide: () => void;
  driverCompleteRide: () => void;
  resetRide: () => void;
  dismissSafetyAlert: () => void;
}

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

  const [selectedVehicle, setSelectedVehicle] = useState<VehicleOption>(VEHICLE_OPTIONS[2]); // Mini Cab default
  const [activeRide, setActiveRide] = useState<Ride | null>(null);
  const [matchedDriver, setMatchedDriver] = useState<DriverInfo | null>(null);
  const [driverPosition, setDriverPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [driverHeading, setDriverHeading] = useState(0);
  const [etaSeconds, setEtaSeconds] = useState(180);
  const [isMatching, setIsMatching] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);

  // AI PredictaRide States
  const [aiSurgeMultiplier, setAiSurgeMultiplier] = useState(1.15);
  const [aiSafetyAlert, setAiSafetyAlert] = useState<string | null>(null);

  const simulationRef = useRef<number | null>(null);

  useEffect(() => {
    if (!user?.id) return;
    const controller = new AbortController();
    api.subscribeRideEvents(user.id, (event) => {
      setActiveRide((current) => {
        if (!current || current.id !== event.rideId) return current;
        const validStatuses: RideStatus[] = [
          'REQUESTED', 'MATCHING', 'ACCEPTED', 'DRIVER_ARRIVING',
          'RIDE_STARTED', 'COMPLETED', 'CANCELLED',
        ];
        if (!validStatuses.includes(event.status as RideStatus)) return current;
        return { ...current, status: event.status as RideStatus };
      });
    }, controller.signal).catch((error) => {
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

  const requestRide = async () => {
    setIsMatching(true);
    setIsCompleted(false);

    const riderId = user?.id || 'demo-rider-1';
    const newRide = await api.requestRide({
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

    setActiveRide(newRide);

    // Realistic driver matching animation delay
    setTimeout(() => {
      const driver = { ...DEMO_DRIVERS[0] };
      setMatchedDriver(driver);
      setDriverPosition({ lat: driver.lat, lng: driver.lng });
      setActiveRide((prev) => (prev ? { ...prev, status: 'ACCEPTED', driverId: driver.id } : null));
      setIsMatching(false);
      setEtaSeconds(180); // 3 minutes ETA
    }, 3200);
  };

  // Driver movement simulation loop
  useEffect(() => {
    if (!activeRide || !matchedDriver || !driverPosition) return;

    if (activeRide.status === 'ACCEPTED' || activeRide.status === 'DRIVER_ARRIVING') {
      // Move driver towards pickup
      const target = pickup;
      const step = 0.0003;
      const dLat = target.lat - driverPosition.lat;
      const dLng = target.lng - driverPosition.lng;
      const dist = Math.sqrt(dLat * dLat + dLng * dLng);

      if (dist > 0.0005) {
        simulationRef.current = window.setTimeout(() => {
          const newLat = driverPosition.lat + (dLat / dist) * step;
          const newLng = driverPosition.lng + (dLng / dist) * step;
          const heading = (Math.atan2(dLng, dLat) * 180) / Math.PI;
          setDriverPosition({ lat: newLat, lng: newLng });
          setDriverHeading(heading);
          setEtaSeconds((prev) => Math.max(15, prev - 4));
        }, 1200);
      } else {
        setActiveRide((prev) => (prev ? { ...prev, status: 'DRIVER_ARRIVING' } : null));
      }
    } else if (activeRide.status === 'RIDE_STARTED') {
      // Move driver towards drop destination
      const target = drop;
      const step = 0.0004;
      const dLat = target.lat - driverPosition.lat;
      const dLng = target.lng - driverPosition.lng;
      const dist = Math.sqrt(dLat * dLat + dLng * dLng);

      if (dist > 0.0005) {
        simulationRef.current = window.setTimeout(() => {
          const newLat = driverPosition.lat + (dLat / dist) * step;
          const newLng = driverPosition.lng + (dLng / dist) * step;
          const heading = (Math.atan2(dLng, dLat) * 180) / Math.PI;
          setDriverPosition({ lat: newLat, lng: newLng });
          setDriverHeading(heading);
          setEtaSeconds((prev) => Math.max(10, prev - 3));
        }, 1000);
      } else {
        driverCompleteRide();
      }
    }

    return () => {
      if (simulationRef.current) clearTimeout(simulationRef.current);
    };
  }, [activeRide?.status, driverPosition]);

  const driverAcceptRide = () => {
    const driver = { ...DEMO_DRIVERS[0] };
    setMatchedDriver(driver);
    setDriverPosition({ lat: driver.lat, lng: driver.lng });
    setActiveRide((prev) => (prev ? { ...prev, status: 'ACCEPTED', driverId: driver.id } : null));
    setIsMatching(false);
  };

  const driverStartRide = () => {
    setActiveRide((prev) => (prev ? { ...prev, status: 'RIDE_STARTED' } : null));
    setEtaSeconds(Math.round(distanceKm * 2.5 * 60)); // ETA based on distance
  };

  const driverCompleteRide = () => {
    setActiveRide((prev) =>
      prev ? { ...prev, status: 'COMPLETED', actualFare: estimatedFare } : null
    );
    setIsCompleted(true);
  };

  const cancelRide = () => {
    setActiveRide((prev) => (prev ? { ...prev, status: 'CANCELLED' } : null));
    setIsMatching(false);
    setMatchedDriver(null);
    setDriverPosition(null);
  };

  const resetRide = () => {
    setActiveRide(null);
    setIsMatching(false);
    setIsCompleted(false);
    setMatchedDriver(null);
    setDriverPosition(null);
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
        etaSeconds,
        distanceKm,
        estimatedFare,
        isMatching,
        isCompleted,
        aiSurgeMultiplier,
        aiSafetyAlert,
        setPickup,
        setDrop,
        setSelectedVehicle,
        requestRide,
        cancelRide,
        driverAcceptRide,
        driverStartRide,
        driverCompleteRide,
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
