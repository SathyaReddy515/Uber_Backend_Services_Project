# 🚕 Uber Backend Microservices Platform

A scalable event-driven Uber-like ride booking backend built using **Spring Boot Microservices**, **Kafka**, **Redis GEO**, **MySQL**, and **Docker Compose**.

This system demonstrates real-world backend architecture including:

- Ride creation & lifecycle management
- Event-driven driver matching
- Geospatial driver lookup
- Asynchronous communication using Kafka
- Dockerized deployment

---

# 📌 Project Overview

The platform allows riders to:

✅ Request a Ride  
✅ Discover Nearby Drivers  
✅ Match Driver Automatically  
✅ Start Ride  
✅ Complete Ride

Built using **Microservices Architecture** with **Kafka Event Streaming**.

---

# 🏗 High Level Architecture


![Architecture](./diagrams/architecture-hierarchy.png)

---

# ⚡ Kafka Event Flow

![Kafka Flow](./diagrams/kafka-event-flow.png)

---

# 🏛 System Architecture

```text
Rider
 ↓
Ride Service
 ↓
Kafka (ride.requested)
 ↓
Matching Service
 ↓
Location Service
 ↓
Redis GEO
 ↓
Kafka (ride.matched)
 ↓
Ride Service
 ↓
MySQL
```

---

# 🧱 Tech Stack

| Layer | Technology |
|--------|-----------|
| Backend | Spring Boot |
| Database | MySQL |
| Cache | Redis GEO |
| Messaging | Apache Kafka |
| Containerization | Docker |
| Build Tool | Maven |
| API Testing | Postman |
| Service Communication | OpenFeign |

---

# 📂 Project Structure

```text
UBER/
│
├── ride-service/
│
├── matching-service/
│
├── location-service/
│
├── docker-compose.yml
│
├── screenshots/
│
├── diagrams/
│
└── README.md
```

---

# 🐳 Dockerized Deployment

All infrastructure and services run using Docker Compose.

Services:

- MySQL
- Redis
- Kafka
- Zookeeper
- Ride Service
- Matching Service
- Location Service

Start project:

```bash
docker compose up --build
```

Stop:

```bash
docker compose down
```

---

# 🚀 Running Services

| Service | Port |
|----------|------|
| Ride Service | 8083 |
| Matching Service | 8084 |
| Location Service | 8082 |
| MySQL | 3306 |
| Redis | 6379 |
| Kafka | 9092 |

---

# ❤️ Health Check

## Ride Service

```http
GET /actuator/health
```

## Location Service

```http
GET /actuator/health
```

## Matching Service

```http
GET /actuator/health
```

---

# 📡 API Documentation

---

## Update Driver Location

```http
POST /api/v1/locations/drivers/update
```

Request:

```json
{
 "driverId":"driver1",
 "latitude":12.9716,
 "longitude":77.5946
}
```

---

## Find Nearby Drivers

```http
GET /api/v1/locations/drivers/nearby
```

Params:

```text
latitude
longitude
radius
```

---

## Request Ride

```http
POST /api/v1/rides/request
```

Request:

```json
{
 "riderId":"rider1",
 "pickupLatitude":12.9716,
 "pickupLongitude":77.5946,
 "pickupAddress":"MG Road",
 "dropLatitude":12.9352,
 "dropLongitude":77.6245,
 "dropAddress":"KM Mall"
}
```

---

## Get Ride

```http
GET /api/v1/rides/{rideId}
```

---

## Start Ride

```http
PUT /api/v1/rides/{rideId}/start
```

---

## Complete Ride

```http
PUT /api/v1/rides/{rideId}/complete
```

---

## Remove Driver

```http
DELETE /api/v1/locations/drivers/{driverId}
```

---

# 🔄 Ride Lifecycle

```text
REQUESTED
   ↓
MATCHING
   ↓
ACCEPTED
   ↓
RIDE_STARTED
   ↓
COMPLETED
```

---

# 📷 Screenshots

## Docker Containers


![Docker](./screenshots/docker-running.png)

---

## Add Driver

![Add Driver](./screenshots/add-driver.png)

---

## Nearby Drivers

![Nearby](./screenshots/nearby-drivers.png)

---

## Ride Request

![Ride Request](./screenshots/request-ride.png)

---
## Kafka Matching

![Kafka](./screenshots/kafka-flow.png)

---
## Ride Accepted

![Accepted](./screenshots/ride-accepted.png)

---

## Ride Started

![Started](./screenshots/ride-started.png)

---

## Ride Completed

![Completed](./screenshots/ride-completed.png)

---

## Remove Driver

![Driver Removed](./screenshots/remove-driver.png)

---
## MySQL Persistence

![MySQL](./screenshots/mysql-data.png)
---
## Kafka Topics

![Kafka Topics](./screenshots/kafka-topics.png)

---

# 🔁 End-to-End Flow

```text
Start Infra
     ↓
Add Drivers
     ↓
Find Nearby Drivers
     ↓
Request Ride
     ↓
Kafka Event Processing
     ↓
Assign Driver
     ↓
Start Ride
     ↓
Complete Ride
```

---

# 🔮 Future Improvements

- Authentication & Authorization
- Driver Availability Tracking
- API Gateway
- Service Discovery
- Monitoring (Prometheus + Grafana)
- Kubernetes Deployment
- CI/CD Pipeline

---

# 👨‍💻 Author

Sathya Gurreddy

Backend Engineer | Java | Spring Boot | Kafka | Microservices