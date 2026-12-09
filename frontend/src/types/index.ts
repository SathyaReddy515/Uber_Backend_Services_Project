export type Role = 'RIDER' | 'DRIVER' | 'ADMIN';

export interface User {
  id: string;
  phone: string;
  name: string;
  email?: string;
  role: Role;
  profilePictureUrl?: string;
  status: string;
}

export type RideStatus =
  | 'REQUESTED'
  | 'MATCHING'
  | 'ACCEPTED'
  | 'DRIVER_ARRIVING'
  | 'RIDE_STARTED'
  | 'COMPLETED'
  | 'CANCELLED';

export interface LocationPoint {
  lat: number;
  lng: number;
  address: string;
}

export interface Ride {
  id: string;
  riderId: string;
  driverId?: string;
  pickupLatitude: number;
  pickupLongitude: number;
  pickupAddress: string;
  dropLatitude: number;
  dropLongitude: number;
  dropAddress: string;
  status: RideStatus;
  estimatedFare: number;
  actualFare?: number;
  vehicleType?: string;
  createdAt?: string;
  startedAt?: string;
  completedAt?: string;
}

export interface DriverInfo {
  id: string;
  name: string;
  phone: string;
  vehicleNumber: string;
  vehicleModel: string;
  rating: number;
  totalTrips: number;
  lat: number;
  lng: number;
  distanceKm?: number;
  isOnline: boolean;
}

export interface VehicleOption {
  id: string;
  name: string;
  tagline: string;
  multiplier: number;
  baseFare: number;
  perKm: number;
  etaMinutes: number;
  capacity: number;
  icon: 'bike' | 'auto' | 'mini' | 'sedan';
}

export interface WalletInfo {
  id: string;
  userId: string;
  balance: number;
}
