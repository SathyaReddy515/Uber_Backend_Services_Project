import { User, Ride, DriverInfo, VehicleOption, WalletInfo } from '../types';

const UNIFIED_API_URL = import.meta.env.VITE_API_URL;
const AUTH_URL = import.meta.env.VITE_AUTH_URL || UNIFIED_API_URL || 'http://localhost:8081';
const LOCATION_URL = import.meta.env.VITE_LOCATION_URL || UNIFIED_API_URL || 'http://localhost:8082';
const RIDE_URL = import.meta.env.VITE_RIDE_URL || UNIFIED_API_URL || 'http://localhost:8083';
const PAYMENT_URL = import.meta.env.VITE_PAYMENT_URL || UNIFIED_API_URL || 'http://localhost:8085';

export const RIDE_URL_BASE = RIDE_URL;

class ApiError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('rideflow_token');
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', 'Bearer ' + token);
  const response = await fetch(url, { ...options, headers });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const body = await response.json();
      message = body.message || body.error || message;
    } catch {
      // Preserve the status-based message when the server does not return JSON.
    }
    throw new ApiError(message, response.status);
  }

  return response.status === 204 ? (undefined as T) : response.json();
}

export const VEHICLE_OPTIONS: VehicleOption[] = [
  {
    id: 'bike',
    name: 'Rapido Bike',
    tagline: 'Beat the traffic, fastest arrival',
    multiplier: 0.65,
    baseFare: 25,
    perKm: 8,
    etaMinutes: 3,
    capacity: 1,
    icon: 'bike',
  },
  {
    id: 'auto',
    name: 'Auto Rickshaw',
    tagline: 'Everyday budget ride, no meter fuss',
    multiplier: 0.9,
    baseFare: 35,
    perKm: 11,
    etaMinutes: 4,
    capacity: 3,
    icon: 'auto',
  },
  {
    id: 'mini',
    name: 'Uber Go / Mini',
    tagline: 'Affordable compact AC hatchback',
    multiplier: 1.0,
    baseFare: 50,
    perKm: 14,
    etaMinutes: 5,
    capacity: 4,
    icon: 'mini',
  },
  {
    id: 'sedan',
    name: 'Uber Premier Sedan',
    tagline: 'Top-rated drivers, spacious sedans',
    multiplier: 1.35,
    baseFare: 75,
    perKm: 18,
    etaMinutes: 6,
    capacity: 4,
    icon: 'sedan',
  },
];

// Presets for quick Bangalore demos
export const PRESET_LOCATIONS = [
  { name: 'Indiranagar Metro Station', lat: 12.9784, lng: 77.6408 },
  { name: 'Koramangala Sony Signal', lat: 12.9352, lng: 77.6245 },
  { name: 'MG Road Trinity Circle', lat: 12.9716, lng: 77.5946 },
  { name: 'HSR Layout BDA Complex', lat: 12.9116, lng: 77.6389 },
  { name: 'Whitefield ITPL Main Gate', lat: 12.9856, lng: 77.7344 },
  { name: 'Kempegowda Airport (BLR)', lat: 13.1986, lng: 77.7066 },
];

export const DEMO_DRIVERS: DriverInfo[] = [
  {
    id: 'driver-001',
    name: 'Rajesh Kumar',
    phone: '+91 98765 43210',
    vehicleNumber: 'KA 05 AB 1234',
    vehicleModel: 'White Swift Dzire',
    rating: 4.88,
    totalTrips: 1420,
    lat: 12.9735,
    lng: 77.6012,
    distanceKm: 0.8,
    isOnline: true,
  },
  {
    id: 'driver-002',
    name: 'Mohammed Imran',
    phone: '+91 98451 23456',
    vehicleNumber: 'KA 01 MJ 5678',
    vehicleModel: 'Silver WagonR',
    rating: 4.92,
    totalTrips: 2180,
    lat: 12.9698,
    lng: 77.5892,
    distanceKm: 1.2,
    isOnline: true,
  },
  {
    id: 'driver-003',
    name: 'Suresh Gowda',
    phone: '+91 97412 88990',
    vehicleNumber: 'KA 03 EQ 9012',
    vehicleModel: 'Hero Splendor Plus',
    rating: 4.79,
    totalTrips: 890,
    lat: 12.9751,
    lng: 77.6115,
    distanceKm: 1.5,
    isOnline: true,
  },
];

export const api = {
  // Auth
  async sendOtp(phone: string): Promise<{ message: string }> {
    return request(`${AUTH_URL}/api/v1/auth/otp/send`, {
      method: 'POST',
      body: JSON.stringify({ phone }),
    });
  },

  async verifyOtp(phone: string, otp: string, role: string = 'RIDER', name?: string): Promise<{ token: string; user: User }> {
    return request(`${AUTH_URL}/api/v1/auth/otp/verify`, {
      method: 'POST',
      body: JSON.stringify({ phone, otp, role, name }),
    });
  },

  // Rides
  async requestRide(rideData: {
    riderId: string;
    riderPhone?: string;
    pickupLatitude: number;
    pickupLongitude: number;
    pickupAddress: string;
    dropLatitude: number;
    dropLongitude: number;
    dropAddress: string;
    vehicleType?: string;
  }): Promise<Ride> {
    return request(`${RIDE_URL}/api/v1/rides/request`, {
      method: 'POST',
      body: JSON.stringify(rideData),
    });
  },

  async subscribeRideEvents(
    userId: string,
    onEvent: (event: { type: string; rideId: string; status: string; message: string }) => void,
    signal: AbortSignal
  ): Promise<void> {
    const token = localStorage.getItem('rideflow_token');
    const response = await fetch(`${RIDE_URL}/api/v1/notifications/rides/${userId}`, {
      headers: token ? { Authorization: 'Bearer ' + token } : {},
      signal,
    });
    if (!response.ok || !response.body) {
      throw new ApiError(`Notification stream failed with status ${response.status}`, response.status);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    while (!signal.aborted) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const events = buffer.split('\n\n');
      buffer = events.pop() || '';
      for (const raw of events) {
        const data = raw.split('\n')
          .find((line) => line.startsWith('data:'))
          ?.slice(5)
          .trim();
        if (data) onEvent(JSON.parse(data));
      }
    }
  },

  async getRide(rideId: string): Promise<Ride | null> {
    try {
      return await request<Ride>(`${RIDE_URL}/api/v1/rides/${rideId}`);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  },

  async startRide(rideId: string): Promise<Ride | null> {
    return request(`${RIDE_URL}/api/v1/rides/${rideId}/start`, { method: 'PUT' });
  },

  async completeRide(rideId: string): Promise<Ride | null> {
    return request(`${RIDE_URL}/api/v1/rides/${rideId}/complete`, { method: 'PUT' });
  },

  async getRecentRides(): Promise<Ride[]> {
    return request<Ride[]>(`${RIDE_URL}/api/v1/rides/recent`);
  },

  // Wallet & Payments
  async getWallet(userId: string): Promise<WalletInfo> {
    return request(`${PAYMENT_URL}/api/v1/payments/wallet/${userId}`);
  },

  async processPayment(paymentData: {
    rideId: string;
    riderId: string;
    driverId?: string;
    amount: number;
    method: string;
  }): Promise<any> {
    const initData = await request<{ id: string }>(`${PAYMENT_URL}/api/v1/payments/initiate`, {
        method: 'POST',
        body: JSON.stringify(paymentData),
      });
    return request(`${PAYMENT_URL}/api/v1/payments/process`, {
      method: 'POST',
      body: JSON.stringify({ paymentId: initData.id }),
    });
  },
};

export function calculateHaversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}
