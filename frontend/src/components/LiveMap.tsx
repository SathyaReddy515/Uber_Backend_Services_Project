import React, { useEffect, useRef, useCallback, useState } from 'react';
import { useRide } from '../context/RideContext';
import L from 'leaflet';
import { LocateFixed, Navigation, Clock, Sun, Moon } from 'lucide-react';
import { LatLngPoint } from '../utils/routing';

function findClosestPointIndex(route: LatLngPoint[], pos: LatLngPoint): number {
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < route.length; i++) {
    const d = Math.hypot(route[i].lat - pos.lat, route[i].lng - pos.lng);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  return bestIdx;
}

export const LiveMap: React.FC = () => {
  const {
    pickup,
    drop,
    driverPosition,
    driverHeading,
    tripRoute,
    driverRoute,
    etaSeconds,
    distanceKm,
    isMatching,
    activeRide,
  } = useRide();

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  const pickupMarkerRef = useRef<L.Marker | null>(null);
  const dropMarkerRef = useRef<L.Marker | null>(null);
  const driverMarkerRef = useRef<L.Marker | null>(null);

  // Route layers
  const tripGlowRef = useRef<L.Polyline | null>(null);
  const tripLineRef = useRef<L.Polyline | null>(null);
  const activeGlowRef = useRef<L.Polyline | null>(null);
  const activeLineRef = useRef<L.Polyline | null>(null);
  const traveledLineRef = useRef<L.Polyline | null>(null);
  const radarCircleRef = useRef<L.Circle | null>(null);
  const [darkMap, setDarkMap] = useState(true);

  const fitActiveBounds = useCallback(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const points: [number, number][] = [
      [pickup.lat, pickup.lng],
      [drop.lat, drop.lng],
    ];

    if (
      driverPosition &&
      (activeRide?.status === 'ACCEPTED' ||
        activeRide?.status === 'DRIVER_ARRIVING' ||
        activeRide?.status === 'RIDE_STARTED')
    ) {
      points.push([driverPosition.lat, driverPosition.lng]);
    }

    const bounds = L.latLngBounds(points);
    map.fitBounds(bounds, { padding: [64, 64], maxZoom: 15, animate: true });
  }, [pickup.lat, pickup.lng, drop.lat, drop.lng, driverPosition, activeRide?.status]);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [pickup.lat, pickup.lng],
      zoom: 14,
      zoomControl: false,
    });

    const googleMapsKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN;

    // 100% Free OpenStreetMap tiles (zero API keys, zero 401/watermarks on Vercel)
    let tileUrl = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
    let attribution =
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
    let subdomains: string | string[] = '';

    if (googleMapsKey && googleMapsKey.trim().length > 0) {
      tileUrl = `https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}&key=${googleMapsKey.trim()}`;
      attribution = '&copy; Google Maps';
      subdomains = '0123';
    } else if (mapboxToken && mapboxToken.trim().length > 0) {
      tileUrl = `https://api.mapbox.com/styles/v1/mapbox/dark-v11/tiles/{z}/{x}/{y}?access_token=${mapboxToken.trim()}`;
      attribution = '&copy; Mapbox &copy; OpenStreetMap';
      subdomains = 'abcd';
    }

    L.tileLayer(tileUrl, {
      maxZoom: 19,
      attribution,
      subdomains,
    }).addTo(map);

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update Pickup & Drop Markers + Start-to-End Trip Route
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Pickup Marker (Emerald Start Pin)
    const pickupHtml = `
      <div class="relative flex items-center justify-center">
        <div class="w-5 h-5 bg-emerald-500 rounded-full border-2 border-white shadow-xl animate-pulse"></div>
        <div class="absolute -bottom-6 bg-zinc-950/90 border border-emerald-500/40 text-emerald-400 font-bold text-[10px] px-2 py-0.5 rounded-md shadow whitespace-nowrap">
          Start • Pickup
        </div>
      </div>
    `;
    const pickupIcon = L.divIcon({
      html: pickupHtml,
      className: 'custom-pin',
      iconSize: [20, 20],
      iconAnchor: [10, 10],
    });

    if (pickupMarkerRef.current) {
      pickupMarkerRef.current.setLatLng([pickup.lat, pickup.lng]);
    } else {
      pickupMarkerRef.current = L.marker([pickup.lat, pickup.lng], { icon: pickupIcon }).addTo(map);
    }

    // Drop Marker (Red Destination Pin)
    const dropHtml = `
      <div class="relative flex items-center justify-center">
        <div class="w-5 h-5 bg-red-500 rounded-full border-2 border-white shadow-xl"></div>
        <div class="absolute -bottom-6 bg-zinc-950/90 border border-red-500/40 text-red-400 font-bold text-[10px] px-2 py-0.5 rounded-md shadow whitespace-nowrap">
          End • Drop
        </div>
      </div>
    `;
    const dropIcon = L.divIcon({
      html: dropHtml,
      className: 'custom-pin',
      iconSize: [20, 20],
      iconAnchor: [10, 10],
    });

    if (dropMarkerRef.current) {
      dropMarkerRef.current.setLatLng([drop.lat, drop.lng]);
    } else {
      dropMarkerRef.current = L.marker([drop.lat, drop.lng], { icon: dropIcon }).addTo(map);
    }

    // Start-to-End Trip Route (Pickup -> Drop)
    const baseLatLngs: [number, number][] =
      tripRoute.length >= 2
        ? tripRoute.map((p) => [p.lat, p.lng])
        : [
            [pickup.lat, pickup.lng],
            [drop.lat, drop.lng],
          ];

    const isDriverComingToPickup =
      activeRide?.status === 'ACCEPTED' || activeRide?.status === 'DRIVER_ARRIVING';
    const isRideInProgress = activeRide?.status === 'RIDE_STARTED';

    if (tripGlowRef.current) {
      tripGlowRef.current.setLatLngs(baseLatLngs);
      tripGlowRef.current.setStyle({ opacity: isRideInProgress ? 0.1 : 0.22 });
    } else {
      tripGlowRef.current = L.polyline(baseLatLngs, {
        color: '#3B82F6',
        weight: 9,
        opacity: 0.22,
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(map);
    }

    if (tripLineRef.current) {
      tripLineRef.current.setLatLngs(baseLatLngs);
      tripLineRef.current.setStyle({
        opacity: isDriverComingToPickup ? 0.5 : isRideInProgress ? 0.25 : 0.9,
        dashArray: isDriverComingToPickup || isRideInProgress ? '8, 8' : undefined,
      });
    } else {
      tripLineRef.current = L.polyline(baseLatLngs, {
        color: '#3B82F6',
        weight: 4,
        opacity: 0.9,
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(map);
    }
  }, [pickup.lat, pickup.lng, drop.lat, drop.lng, tripRoute, activeRide?.status]);

  // Fit bounds when pickup/drop or ride status changes
  useEffect(() => {
    fitActiveBounds();
  }, [pickup.lat, pickup.lng, drop.lat, drop.lng, activeRide?.status]);

  // Live Active Driver Route (Driver -> Pickup when arriving, Driver -> Drop + Traveled path when riding)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const clearActiveRoutes = () => {
      activeGlowRef.current?.remove();
      activeGlowRef.current = null;
      activeLineRef.current?.remove();
      activeLineRef.current = null;
      traveledLineRef.current?.remove();
      traveledLineRef.current = null;
    };

    if (
      !driverPosition ||
      !activeRide ||
      (activeRide.status !== 'ACCEPTED' &&
        activeRide.status !== 'DRIVER_ARRIVING' &&
        activeRide.status !== 'RIDE_STARTED')
    ) {
      clearActiveRoutes();
      return;
    }

    const isToPickup =
      activeRide.status === 'ACCEPTED' || activeRide.status === 'DRIVER_ARRIVING';

    const sourceRoute =
      driverRoute.length >= 2
        ? driverRoute
        : isToPickup
        ? [driverPosition, pickup]
        : [driverPosition, drop];

    const closestIdx = findClosestPointIndex(sourceRoute, driverPosition);
    const remainingPts: [number, number][] = [
      [driverPosition.lat, driverPosition.lng],
      ...sourceRoute.slice(closestIdx + 1).map((p) => [p.lat, p.lng] as [number, number]),
    ];

    if (remainingPts.length < 2) {
      const target = isToPickup ? pickup : drop;
      remainingPts.push([target.lat, target.lng]);
    }

    const activeColor = isToPickup ? '#10B981' : '#38BDF8';

    if (activeGlowRef.current) {
      activeGlowRef.current.setLatLngs(remainingPts);
      activeGlowRef.current.setStyle({ color: activeColor });
    } else {
      activeGlowRef.current = L.polyline(remainingPts, {
        color: activeColor,
        weight: 10,
        opacity: 0.25,
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(map);
    }

    if (activeLineRef.current) {
      activeLineRef.current.setLatLngs(remainingPts);
      activeLineRef.current.setStyle({ color: activeColor });
    } else {
      activeLineRef.current = L.polyline(remainingPts, {
        color: activeColor,
        weight: 4.5,
        opacity: 0.95,
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(map);
    }

    // Show traveled trail behind driver during active trip
    if (!isToPickup && closestIdx > 0) {
      const traveledPts: [number, number][] = [
        ...sourceRoute.slice(0, closestIdx + 1).map((p) => [p.lat, p.lng] as [number, number]),
        [driverPosition.lat, driverPosition.lng],
      ];
      if (traveledLineRef.current) {
        traveledLineRef.current.setLatLngs(traveledPts);
      } else {
        traveledLineRef.current = L.polyline(traveledPts, {
          color: '#10B981',
          weight: 4,
          opacity: 0.55,
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(map);
      }
    } else {
      traveledLineRef.current?.remove();
      traveledLineRef.current = null;
    }
  }, [driverPosition, driverRoute, activeRide?.status, pickup, drop]);

  // Radar Animation during Matching
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (isMatching) {
      if (!radarCircleRef.current) {
        radarCircleRef.current = L.circle([pickup.lat, pickup.lng], {
          radius: 1200,
          color: '#06C167',
          fillColor: '#06C167',
          fillOpacity: 0.15,
          weight: 1.5,
        }).addTo(map);
      } else {
        radarCircleRef.current.setLatLng([pickup.lat, pickup.lng]);
      }
    } else {
      if (radarCircleRef.current) {
        radarCircleRef.current.remove();
        radarCircleRef.current = null;
      }
    }
  }, [isMatching, pickup]);

  // Driver Car Marker Movement & Rotation
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (
      driverPosition &&
      (activeRide?.status === 'ACCEPTED' ||
        activeRide?.status === 'DRIVER_ARRIVING' ||
        activeRide?.status === 'RIDE_STARTED')
    ) {
      const carHtml = `
        <div style="transform: rotate(${driverHeading}deg); transition: transform 0.5s ease;" class="relative flex items-center justify-center">
          <div class="w-10 h-10 bg-black text-white rounded-full flex items-center justify-center border-2 border-emerald-400 shadow-2xl">
            <svg class="w-6 h-6 text-emerald-400" viewBox="0 0 24 24" fill="currentColor">
              <path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z"/>
            </svg>
          </div>
        </div>
      `;

      const carIcon = L.divIcon({
        html: carHtml,
        className: 'driver-car-marker',
        iconSize: [40, 40],
        iconAnchor: [20, 20],
      });

      if (driverMarkerRef.current) {
        driverMarkerRef.current.setLatLng([driverPosition.lat, driverPosition.lng]);
        driverMarkerRef.current.setIcon(carIcon);
      } else {
        driverMarkerRef.current = L.marker([driverPosition.lat, driverPosition.lng], {
          icon: carIcon,
        }).addTo(map);
      }
    } else {
      if (driverMarkerRef.current) {
        driverMarkerRef.current.remove();
        driverMarkerRef.current = null;
      }
    }
  }, [driverPosition, driverHeading, activeRide?.status]);

  const formatEta = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const s = sec % 60;
    return `${mins}m ${s < 10 ? '0' : ''}${s}s`;
  };

  const routeStatusLabel = isMatching
    ? 'Scanning nearby drivers...'
    : activeRide?.status === 'ACCEPTED'
    ? 'Captain → Pickup Route'
    : activeRide?.status === 'DRIVER_ARRIVING'
    ? 'Captain Arrived at Pickup'
    : activeRide?.status === 'RIDE_STARTED'
    ? 'Live Trip Route → Destination'
    : activeRide?.status === 'COMPLETED'
    ? 'Arrived at Destination'
    : `${pickup.address.split(' ')[0]} → ${drop.address.split(' ')[0]}`;

  return (
    <div
      className={`relative w-full h-full min-h-[420px] lg:min-h-full rounded-2xl overflow-hidden border border-white/10 shadow-2xl ${
        darkMap && !import.meta.env.VITE_GOOGLE_MAPS_API_KEY && !import.meta.env.VITE_MAPBOX_TOKEN
          ? 'dark-osm-tiles'
          : ''
      }`}
    >
      <div ref={mapContainerRef} className="w-full h-full min-h-[420px]" />

      {/* Top Route HUD Overlay */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 z-[400] flex items-start justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2.5 rounded-xl bg-zinc-950/90 backdrop-blur-md border border-white/15 px-3.5 py-2 shadow-xl">
          <Navigation
            className={`w-4 h-4 shrink-0 ${
              activeRide?.status === 'ACCEPTED' || activeRide?.status === 'DRIVER_ARRIVING'
                ? 'text-emerald-400'
                : 'text-sky-400'
            }`}
          />
          <div className="text-xs">
            <div className="font-bold text-white leading-tight">{routeStatusLabel}</div>
            <div className="text-[11px] text-zinc-400 flex items-center gap-2 font-mono mt-0.5">
              <span>{distanceKm} km trip</span>
              {activeRide &&
                activeRide.status !== 'COMPLETED' &&
                activeRide.status !== 'CANCELLED' &&
                !isMatching && (
                  <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                    <Clock className="w-3 h-3" /> {formatEta(etaSeconds)}
                  </span>
                )}
            </div>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            onClick={() => setDarkMap((prev) => !prev)}
            title="Toggle Dark / Light Map"
            className="flex items-center gap-1.5 rounded-xl bg-zinc-950/90 hover:bg-zinc-900 backdrop-blur-md border border-white/15 px-2.5 py-2 text-xs font-semibold text-zinc-200 shadow-xl transition"
          >
            {darkMap ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-sky-400" />}
          </button>

          <button
            onClick={fitActiveBounds}
            title="Recenter full route"
            className="flex items-center gap-1.5 rounded-xl bg-zinc-950/90 hover:bg-zinc-900 backdrop-blur-md border border-white/15 px-3 py-2 text-xs font-semibold text-zinc-200 shadow-xl transition"
          >
            <LocateFixed className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">Fit Route</span>
          </button>
        </div>
      </div>

      {/* Bottom-left Route Legend */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex flex-wrap items-center gap-2 rounded-xl bg-zinc-950/85 backdrop-blur-md border border-white/10 px-3 py-1.5 text-[10px] text-zinc-300 font-mono">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> Pickup
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block" /> Drop
        </span>
        {(activeRide?.status === 'ACCEPTED' || activeRide?.status === 'DRIVER_ARRIVING') && (
          <span className="inline-flex items-center gap-1.5 text-emerald-400">
            <span className="w-3 h-0.5 bg-emerald-400 inline-block" /> Driver Route
          </span>
        )}
        <span className="inline-flex items-center gap-1.5 text-sky-400">
          <span className="w-3 h-0.5 bg-sky-400 inline-block" /> Trip Route
        </span>
      </div>
    </div>
  );
};
