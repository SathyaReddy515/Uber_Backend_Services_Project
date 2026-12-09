import React, { useEffect, useRef } from 'react';
import { useRide } from '../context/RideContext';
import L from 'leaflet';

export const LiveMap: React.FC = () => {
  const {
    pickup,
    drop,
    driverPosition,
    driverHeading,
    isMatching,
    activeRide,
  } = useRide();

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  const pickupMarkerRef = useRef<L.Marker | null>(null);
  const dropMarkerRef = useRef<L.Marker | null>(null);
  const driverMarkerRef = useRef<L.Marker | null>(null);
  const polylineRef = useRef<L.Polyline | null>(null);
  const radarCircleRef = useRef<L.Circle | null>(null);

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

    // Stadia Maps AlidadeSmoothDark — FREE, no API key, beautiful dark theme, zero watermarks
    // Falls back through Google → Mapbox → OpenStreetMap
    let tileUrl = 'https://tiles.stadiamaps.com/tiles/alidade_smooth_dark/{z}/{x}/{y}{r}.png';
    let attribution = '&copy; <a href="https://stadiamaps.com/">Stadia Maps</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
    let subdomains: string | string[] = '';

    if (googleMapsKey && googleMapsKey.trim().length > 0) {
      // Official Google Maps Standard Road tiles
      tileUrl = `https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}&key=${googleMapsKey.trim()}`;
      attribution = '&copy; Google Maps';
      subdomains = '0123';
    } else if (mapboxToken && mapboxToken.trim().length > 0) {
      // Mapbox Dark-v11 tiles
      tileUrl = `https://api.mapbox.com/styles/v1/mapbox/dark-v11/tiles/{z}/{x}/{y}?access_token=${mapboxToken.trim()}`;
      attribution = '&copy; Mapbox &copy; OpenStreetMap';
      subdomains = 'abcd';
    }

    L.tileLayer(tileUrl, {
      maxZoom: 20,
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

  // Update Pickup & Drop Markers & Polyline
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Pickup Marker (Green Dot)
    const pickupHtml = `
      <div class="relative flex items-center justify-center">
        <div class="w-5 h-5 bg-emerald-500 rounded-full border-2 border-white shadow-xl animate-pulse"></div>
        <div class="absolute -bottom-6 bg-black/80 text-emerald-400 font-bold text-[10px] px-1.5 py-0.5 rounded shadow whitespace-nowrap">
          Pickup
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

    // Drop Marker (Red Dot)
    const dropHtml = `
      <div class="relative flex items-center justify-center">
        <div class="w-5 h-5 bg-red-500 rounded-full border-2 border-white shadow-xl"></div>
        <div class="absolute -bottom-6 bg-black/80 text-red-400 font-bold text-[10px] px-1.5 py-0.5 rounded shadow whitespace-nowrap">
          Drop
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

    // Polyline Route
    const latlngs: [number, number][] = [
      [pickup.lat, pickup.lng],
      [drop.lat, drop.lng],
    ];

    if (polylineRef.current) {
      polylineRef.current.setLatLngs(latlngs);
    } else {
      polylineRef.current = L.polyline(latlngs, {
        color: '#276EF1',
        weight: 4,
        opacity: 0.8,
        dashArray: '8, 8',
      }).addTo(map);
    }

    // Auto-fit bounds
    const bounds = L.latLngBounds([
      [pickup.lat, pickup.lng],
      [drop.lat, drop.lng],
    ]);
    map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
  }, [pickup.lat, pickup.lng, drop.lat, drop.lng]);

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

    if (driverPosition && (activeRide?.status === 'ACCEPTED' || activeRide?.status === 'DRIVER_ARRIVING' || activeRide?.status === 'RIDE_STARTED')) {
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

  return (
    <div className="relative w-full h-full min-h-[400px] lg:min-h-full rounded-2xl overflow-hidden border border-white/10 shadow-2xl">
      <div ref={mapContainerRef} className="w-full h-full min-h-[420px]" />
    </div>
  );
};
