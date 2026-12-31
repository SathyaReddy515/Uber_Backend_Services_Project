package com.rideshare.demo.service;

import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class InMemoryGeoService {

    public record DriverSpot(String driverId, String name, double latitude, double longitude, double rating, double distanceKm) {}

    private final Map<String, DriverSpot> drivers = new ConcurrentHashMap<>();
    private final Map<String, String> reservations = new ConcurrentHashMap<>();

    public InMemoryGeoService() {
        drivers.put("driver-001", new DriverSpot("driver-001", "Rajesh Kumar", 12.9735, 77.6012, 4.88, 0));
        drivers.put("driver-002", new DriverSpot("driver-002", "Mohammed Imran", 12.9698, 77.5892, 4.92, 0));
        drivers.put("driver-003", new DriverSpot("driver-003", "Suresh Gowda", 12.9751, 77.6115, 4.79, 0));
    }

    public void upsertDriver(String driverId, double lat, double lng) {
        DriverSpot existing = drivers.get(driverId);
        String name = existing != null ? existing.name() : "Captain " + driverId;
        double rating = existing != null ? existing.rating() : 4.8;
        drivers.put(driverId, new DriverSpot(driverId, name, lat, lng, rating, 0));
    }

    public void removeDriver(String driverId) {
        drivers.remove(driverId);
        reservations.remove(driverId);
    }

    public List<DriverSpot> findNearby(double lat, double lng, double radiusKm) {
        return drivers.values().stream()
                .map(d -> new DriverSpot(d.driverId(), d.name(), d.latitude(), d.longitude(), d.rating(),
                        haversineKm(lat, lng, d.latitude(), d.longitude())))
                .filter(d -> d.distanceKm() <= radiusKm)
                .sorted(Comparator.comparingDouble(DriverSpot::distanceKm))
                .toList();
    }

    public boolean reserveDriver(String driverId, String rideId) {
        return reservations.putIfAbsent(driverId, rideId) == null;
    }

    public void releaseDriver(String driverId, String rideId) {
        reservations.remove(driverId, rideId);
    }

    public static double haversineKm(double lat1, double lon1, double lat2, double lon2) {
        double r = 6371.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return Math.round(r * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10.0) / 10.0;
    }
}
