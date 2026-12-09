package com.rideshare.locationservice.service;

import com.rideshare.locationservice.dto.DriverLocationRequest;
import com.rideshare.locationservice.dto.NearByDriverResponse;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.data.geo.*;

import org.springframework.data.redis.connection.RedisGeoCommands;
import org.springframework.data.redis.core.RedisTemplate;

import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
@Slf4j
public class LocationService {

    private final RedisTemplate<String, String> redisTemplate;

    // Redis key
    private static final String DRIVER_LOCATION_KEY = "drivers";
    private static final String DRIVER_RESERVATION_PREFIX = "driver:reservation:";
    private static final long RESERVATION_SECONDS = 30;

    /**
     * Update driver location in Redis
     */
    public void updateDriverLocation(
            DriverLocationRequest request
    ) {

        Point point = new Point(
                request.getLongitude(),
                request.getLatitude()
        );

        redisTemplate.opsForGeo().add(
                DRIVER_LOCATION_KEY,
                point,
                request.getDriverId()
        );

        log.info(
                "Driver location updated: {} -> ({}, {})",
                request.getDriverId(),
                request.getLatitude(),
                request.getLongitude()
        );
    }

    /**
     * Find nearby drivers within radius
     */
    public List<NearByDriverResponse> findNearByDrivers(

            double latitude,
            double longitude,
            double radiusInKm
    )
    {
        log.info("Finding drivers near lat : {} long {} with {}Km",latitude,longitude,radiusInKm);

        Point riderLocation = new Point(
                longitude,
                latitude
        );

        Distance distance = new Distance(radiusInKm, Metrics.KILOMETERS);

        Circle searchArea = new Circle(
                riderLocation,
                distance
        );

        GeoResults<RedisGeoCommands.GeoLocation<String>> results =
                redisTemplate.opsForGeo().radius(
                        DRIVER_LOCATION_KEY,
                        searchArea,
                        RedisGeoCommands.GeoRadiusCommandArgs.newGeoRadiusArgs()
                                .includeCoordinates()
                                .includeDistance()
                                .sortAscending()
                                .limit(10)
                );

        List<NearByDriverResponse> nearbyDrivers =
                new ArrayList<>();

        if (results == null) {
            return nearbyDrivers;
        }

        for (
                GeoResult<
                        RedisGeoCommands.GeoLocation<String>
                        > result
                : results
        ) {

            String driverId =
                    result
                            .getContent()
                            .getName();

            Point point =
                    result
                            .getContent()
                            .getPoint();

            double driverLongitude =
                    point.getX();

            double driverLatitude =
                    point.getY();

            double distanceInKm =
                    result
                            .getDistance()
                            .getValue();

            NearByDriverResponse response =
                    new NearByDriverResponse(
                            driverId,
                            driverLatitude,
                            driverLongitude,
                            distanceInKm
                    );

            nearbyDrivers.add(
                    response
            );
        }

        log.info(
                "Found {} nearby drivers",
                nearbyDrivers.size()
        );

        return nearbyDrivers;
    }

    /**
     * Remove driver when offline
     */
    public void removeDriver(String driverId) {

        redisTemplate.opsForGeo().remove(
                DRIVER_LOCATION_KEY,
                driverId
        );
        redisTemplate.delete(DRIVER_RESERVATION_PREFIX + driverId);

        log.info(
                "Driver removed: {}",
                driverId
        );
    }

    /**
     * Atomically reserves a driver for a ride. Redis SETNX prevents two
     * concurrent matching requests from selecting the same driver.
     */
    public boolean reserveDriver(String driverId, String rideId) {
        Boolean reserved = redisTemplate.opsForValue().setIfAbsent(
                DRIVER_RESERVATION_PREFIX + driverId,
                rideId,
                RESERVATION_SECONDS,
                TimeUnit.SECONDS);
        return Boolean.TRUE.equals(reserved);
    }

    public void releaseDriverReservation(String driverId, String rideId) {
        String key = DRIVER_RESERVATION_PREFIX + driverId;
        String reservation = redisTemplate.opsForValue().get(key);
        if (rideId.equals(reservation)) {
            redisTemplate.delete(key);
        }
    }
}