package com.rideshare.demo.controller;

import com.rideshare.demo.service.InMemoryGeoService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/locations")
@RequiredArgsConstructor
public class LocationController {

    private final InMemoryGeoService geoService;

    @PostMapping("/drivers/update")
    public ResponseEntity<String> updateDriverLocation(@RequestBody Map<String, Object> req) {
        String driverId = String.valueOf(req.get("driverId"));
        double lat = ((Number) req.get("latitude")).doubleValue();
        double lng = ((Number) req.get("longitude")).doubleValue();
        geoService.upsertDriver(driverId, lat, lng);
        return ResponseEntity.ok("Driver location updated");
    }

    @GetMapping("/drivers/nearby")
    public ResponseEntity<List<InMemoryGeoService.DriverSpot>> getNearby(
            @RequestParam double latitude,
            @RequestParam double longitude,
            @RequestParam(defaultValue = "5.0") double radius) {
        return ResponseEntity.ok(geoService.findNearby(latitude, longitude, radius));
    }

    @DeleteMapping("/drivers/{driverId}")
    public ResponseEntity<String> removeDriver(@PathVariable String driverId) {
        geoService.removeDriver(driverId);
        return ResponseEntity.ok("Driver removed");
    }

    @PostMapping("/drivers/{driverId}/reserve")
    public ResponseEntity<Map<String, Boolean>> reserve(
            @PathVariable String driverId,
            @RequestParam String rideId) {
        return ResponseEntity.ok(Map.of("reserved", geoService.reserveDriver(driverId, rideId)));
    }
}
