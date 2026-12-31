# 🚖 RideFlow — Distributed Ride-Hailing Platform

> **Event-driven microservices platform built with Spring Boot 3.5, Apache Kafka, Redis GEO, MySQL/Flyway, Resilience4j, and React + TypeScript + Leaflet.**

[![Java 21](https://img.shields.io/badge/Java-21-ED8B00?logo=openjdk&logoColor=white)](https://openjdk.org/)
[![Spring Boot 3.5](https://img.shields.io/badge/Spring%20Boot-3.5.0-6DB33F?logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![Apache Kafka](https://img.shields.io/badge/Apache%20Kafka-Event%20Streaming-231F20?logo=apachekafka&logoColor=white)](https://kafka.apache.org/)
[![Redis GEO](https://img.shields.io/badge/Redis-GEO%20%26%20Locks-DC382D?logo=redis&logoColor=white)](https://redis.io/)
[![MySQL + Flyway](https://img.shields.io/badge/MySQL%208-Flyway%20Migrations-4479A1?logo=mysql&logoColor=white)](https://www.mysql.com/)
[![React 18 + Vite](https://img.shields.io/badge/React%2018-TypeScript%20%2B%20Leaflet-61DAFB?logo=react&logoColor=black)](https://vitejs.dev/)
[![Docker](https://img.shields.io/badge/Docker-Compose%20%26%20Render-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)

**RideFlow** models the core backend engineering challenges behind high-throughput urban mobility platforms (Uber / Rapido): sub-second geospatial driver discovery, race-condition-free driver reservation, guaranteed event delivery via the Transactional Outbox pattern, circuit-broken service calls, optimistic wallet locking, and real-time ride tracking in a single RBAC-enabled web client.

---

## ✨ Engineering Highlights (At a Glance)

| Problem Solved | Engineering Pattern Implemented | Where |
|---|---|---|
| **Dual-write inconsistency** between DB & Kafka | **Transactional Outbox** (`ride_outbox_events` + scheduled publisher) | [`ride-service`](./ride-service/ride-service) |
| **Double-booking one driver** across concurrent requests | **Atomic Redis Driver Lease** (`reserve` / `release`) during matching | [`location-service`](./location-service/location-service) & [`matching-service`](./matching-service/matching-service) |
| **Cascading failure** when geospatial lookup degrades | **Resilience4j Circuit Breaker + TimeLimiter** around OpenFeign | [`LocationServiceClient.java`](./matching-service/matching-service/src/main/java/com/rideshare/matchingservice/client/LocationServiceClient.java) |
| **Poison-pill / failed Kafka events** | **Exponential Backoff Retries + Dead Letter Queues** (`*.DLQ`) | [`KafkaConfig.java`](./ride-service/ride-service/src/main/java/com/rideshare/rideservice/config/KafkaConfig.java) |
| **Wallet race conditions** on concurrent payouts | **JPA Optimistic Locking** (`@Version`) + double-entry ledger (80/20 split) | [`payment-service`](./payment-service/payment-service) |
| **Brute-force OTP & unauthorized access** | **Stateless HMAC-SHA256 JWT**, Redis OTP attempt limits, resource ownership checks | [`auth-service`](./auth-service/auth-service) & OAuth2 Resource Servers |
| **Live rider updates without polling** | **Authenticated Server-Sent Events (SSE)** stream per user | [`RideNotificationController.java`](./ride-service/ride-service/src/main/java/com/rideshare/rideservice/controller/RideNotificationController.java) |
| **Zero-drift database schemas** | **Flyway SQL migrations** with isolated schema history tables per service | `src/main/resources/db/migration/` |

---

## 🏛️ System Architecture

![System Architecture Hierarchy](./diagrams/architecture-hierarchy.png)

### Service Topology

```text
                       ┌───────────────────────────────────────┐
                       │   React 18 + TypeScript Web App       │
                       │  (Rider • Captain • Admin RBAC Views) │
                       └──────────────────┬────────────────────┘
                                          │ REST / JWT / SSE
        ┌─────────────────────┬───────────┼───────────┬─────────────────────┐
        ▼                     ▼           ▼           ▼                     ▼
┌──────────────┐     ┌──────────────┐ ┌──────────┐ ┌──────────────┐ ┌──────────────┐
│ auth-service │     │location-svc  │ │ ride-svc │ │matching-svc  │ │ payment-svc  │
│  (:8081)     │     │   (:8082)    │ │ (:8083)  │ │   (:8084)    │ │   (:8085)    │
└──────┬───────┘     └──────┬───────┘ └────┬─────┘ └──────┬───────┘ └──────┬───────┘
       │                    │              │              │                │
       │                    │        Outbox│Kafka         │ OpenFeign +    │
       │                    │              ▼              │ CircuitBreaker │
       │                    │      [ride.requested] ─────►│                │
       │                    │◄────────────────────────────┤                │
       │                    │      (nearby + lease)       │                │
       │                    │◄──── [ride.matched] ────────┘                │
       │                    │              │                               │
       ▼                    ▼              ▼                               ▼
 ┌───────────┐        ┌───────────┐  ┌───────────┐                   ┌───────────┐
 │  auth_db  │        │ Redis GEO │  │  ride_db  │                   │payment_db │
 │  (MySQL)  │        │ & Leases  │  │ + Outbox  │                   │ + Wallets │
 └───────────┘        └───────────┘  └───────────┘                   └───────────┘
```

### Kafka Event Flow

![Kafka Event-Driven Flow](./diagrams/kafka-event-flow.png)

| Topic | Producer | Consumer | Role |
|---|---|---|---|
| `ride.requested` | `ride-service` | `matching-service` | Triggers geospatial candidate lookup & weighted scoring (`0.6` proximity + `0.4` rating) |
| `ride.matched` | `matching-service` | `ride-service` | Atomically transitions ride state `REQUESTED/MATCHING → ACCEPTED` and pushes SSE update |
| `ride.requested.DLQ` | Kafka Retry | Ops Inspection | Captures unprocessable booking events after 3 exponential-backoff attempts |
| `ride.matched.DLQ` | Kafka Retry | Ops Inspection | Captures match-consumption failures for replay/auditing |

---

## 📦 Microservices & API Surface

| Service | Default Port | Data Store | Key Endpoints & Responsibilities |
|---|---|---|---|
| **[`auth-service`](./auth-service/auth-service)** | `8081` | MySQL (`auth_db`), Redis | `POST /api/v1/auth/register`, `/login`, `/otp/send`, `/otp/verify`, `GET /me` — JWT (JJWT 0.12.6), RBAC (`RIDER`, `DRIVER`, `ADMIN`), Redis OTP rate limiting (max 5 attempts) |
| **[`location-service`](./location-service/location-service)** | `8082` | Redis GEO | `POST /api/v1/locations/drivers/update`, `GET /drivers/nearby`, `POST/DELETE /drivers/{id}/reserve` — geospatial radius search & atomic reservation leases |
| **[`ride-service`](./ride-service/ride-service)** | `8083` | MySQL (`ride_db`), Kafka | `POST /api/v1/rides/request`, `PUT /{id}/arriving\|start\|complete\|cancel`, `GET /api/v1/notifications/rides/{userId}` — state machine, Haversine fare calculation, Outbox + SSE |
| **[`matching-service`](./matching-service/matching-service)** | `8084` | Stateless (Kafka + Feign) | Deterministic proximity/rating scoring, Resilience4j circuit breaker (50% threshold / 3s timeout), concurrent reservation retry |
| **[`payment-service`](./payment-service/payment-service)** | `8085` | MySQL (`payment_db`) | `POST /api/v1/payments/initiate`, `/process`, `GET/POST /wallet/**` — rider debit, 80% captain payout / 20% platform commission, optimistic locking |

---

## 🖥️ Web Application (`frontend/`)

Built with **React 18, TypeScript, Tailwind CSS, and Leaflet Maps** as a unified single-page application supporting 3 RBAC workspaces:

- **Rider Portal:** Preset landmark routing with live OSRM driving geometry (plus curved offline fallback), 4 vehicle tiers (*Bike, Auto, Go/Mini, Premier Sedan*), dynamic fare breakdown, matching radar, live driver approach route (`Driver → Pickup`) & active trip progress (`Pickup → Destination`), ride PIN, and checkout/rating.
- **Captain Portal:** Online/Offline availability toggle, incoming ride alert with 15s countdown, pickup arrival + PIN verification, and 80% net earnings preview.
- **Admin Ops Console:** Live fleet map, microservice health & latency monitor, Kafka stream status, and ride ledger audit table.
- **Authentication:** Mobile OTP login (`123456` in demo mode) plus **1-Click Demo Fast Pass** for instant recruiter/interviewer testing even when backend containers are asleep or offline.

---

## 📸 Screenshots & Runtime Proof

<details>
<summary>Click to view Docker, Kafka, MySQL, and API flow screenshots</summary>

| Container Stack & Kafka Topics | Ride Lifecycle & Geospatial Matching |
|---|---|
| ![Docker Running](./screenshots/docker-running.png) | ![Nearby Drivers](./screenshots/nearby-drivers.png) |
| ![Kafka Flow](./screenshots/kafka-flow.png) | ![Ride Accepted](./screenshots/ride-accepted.png) |
| ![Kafka Topics](./screenshots/kafka-topics.png) | ![Ride Completed](./screenshots/ride-completed.png) |

</details>

---

## 🚀 Quick Start (Local Development)

### Prerequisites
- **Docker & Docker Compose** (or **Java 21 + Maven 3.9+** for local service builds)
- **Node.js 18+** & `npm`

### 1. Start the Backend Stack (9 Containers)
```bash
git clone https://github.com/SathyaReddy515/Uber_Backend_Services_Project.git
cd Uber_Backend_Services_Project

# Create environment config (edit secrets as needed; DEMO_OTP_ENABLED=true enables 123456)
copy .env.example .env

# Build and start MySQL, Redis, Zookeeper, Kafka + all 5 Spring Boot services
docker compose up --build -d
```

### 2. Start the Frontend
```bash
cd frontend
npm install
npm run dev
```
Open **`http://localhost:5173`** and click **Sign in** → choose **Rider / Captain / Admin** (or use **1-Click Demo Fast Pass**).

---

## ☁️ Production / Free-Tier Cloud Deployment

Pre-configured for zero-cost, zero-external-database cloud hosting via **[`render.yaml`](./render.yaml)** and **[`frontend/vercel.json`](./frontend/vercel.json)**:
- **Frontend:** **Vercel** (`frontend/` root directory, single `VITE_API_URL` env var, SPA routing).
- **Live Demo Backend:** **Render Free Tier** ([`demo-backend/`](./demo-backend)) — 1 lightweight Spring Boot 3.5 Docker service (embedded H2 + in-memory Geo + SSE + JWT, `256m` heap cap for 512 MB containers, `/actuator/health` check) requiring **no external DB/Redis/Kafka accounts**.
- **Full Distributed Stack:** [`docker-compose.yml`](./docker-compose.yml) runs all 5 Spring Boot microservices with MySQL, Redis, Zookeeper, and Kafka for full local/VM deployment.

See **[`DEPLOYMENT.md`](./DEPLOYMENT.md)** for full 3-step cloud deployment instructions.

---

## 👨‍💻 Author

**Sathya Vardhan Reddy Gurreddy**
Backend & Full-Stack Engineer — Java • Spring Boot • Apache Kafka • Redis • Microservices • React/TypeScript
