export interface LatLngPoint {
  lat: number;
  lng: number;
}

/**
 * Generates a smooth curved multi-point path between two coordinates.
 * Used immediately before OSRM resolves and as a zero-failure offline fallback.
 */
export function generateCurvedRoute(start: LatLngPoint, end: LatLngPoint, segments = 24): LatLngPoint[] {
  const dLat = end.lat - start.lat;
  const dLng = end.lng - start.lng;
  const dist = Math.hypot(dLat, dLng);

  if (dist < 0.0001) {
    return [start, end];
  }

  // Slight perpendicular offset to mimic urban road curvature
  const perpLat = -dLng;
  const perpLng = dLat;
  const curveFactor = 0.14;
  const ctrl: LatLngPoint = {
    lat: (start.lat + end.lat) / 2 + perpLat * curveFactor,
    lng: (start.lng + end.lng) / 2 + perpLng * curveFactor,
  };

  const points: LatLngPoint[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const oneMinusT = 1 - t;
    points.push({
      lat: oneMinusT * oneMinusT * start.lat + 2 * oneMinusT * t * ctrl.lat + t * t * end.lat,
      lng: oneMinusT * oneMinusT * start.lng + 2 * oneMinusT * t * ctrl.lng + t * t * end.lng,
    });
  }
  return points;
}

const routeCache = new Map<string, LatLngPoint[]>();

function cacheKey(start: LatLngPoint, end: LatLngPoint): string {
  return `${start.lat.toFixed(4)},${start.lng.toFixed(4)}->${end.lat.toFixed(4)},${end.lng.toFixed(4)}`;
}

/**
 * Fetches a real driving route from OSRM (OpenStreetMap road network).
 * Falls back cleanly to a smooth curved route if offline or timed out.
 */
export async function fetchRoadRoute(start: LatLngPoint, end: LatLngPoint): Promise<LatLngPoint[]> {
  const key = cacheKey(start, end);
  const cached = routeCache.get(key);
  if (cached) return cached;

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 3000);

  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${start.lng},${start.lat};${end.lng},${end.lat}?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`OSRM status ${res.status}`);

    const data = await res.json();
    const coords: [number, number][] | undefined = data?.routes?.[0]?.geometry?.coordinates;
    if (!coords || coords.length < 2) throw new Error('Empty OSRM geometry');

    const route: LatLngPoint[] = coords.map(([lng, lat]) => ({ lat, lng }));
    routeCache.set(key, route);
    return route;
  } catch {
    return generateCurvedRoute(start, end);
  } finally {
    window.clearTimeout(timeoutId);
  }
}

/**
 * Computes compass bearing in degrees (0 = North) from p1 to p2.
 */
export function calculateBearing(p1: LatLngPoint, p2: LatLngPoint): number {
  const dLng = p2.lng - p1.lng;
  const dLat = p2.lat - p1.lat;
  return (Math.atan2(dLng, dLat) * 180) / Math.PI;
}
