# 🚖 RideFlow — Production-Grade Ride-Hailing Platform
### Final Year Project | Microservices & Event-Driven Architecture

[![Spring Boot 3.5](https://img.shields.io/badge/Spring%20Boot-3.5.0-brightgreen.svg)](https://spring.io/projects/spring-boot)
[![Kafka](https://img.shields.io/badge/Apache%20Kafka-Distributed%20Streaming-orange.svg)](https://kafka.apache.org/)
[![Redis GEO](https://img.shields.io/badge/Redis-GEO%20Spatial-red.svg)](https://redis.io/)
[![React + Vite](https://img.shields.io/badge/Frontend-React%2018%20%2B%20Vite-blue.svg)](https://vitejs.dev/)
[![Docker](https://img.shields.io/badge/Docker-Compose%20v3.8-2496ed.svg)](https://www.docker.com/)

An enterprise-grade, event-driven urban mobility platform inspired by **Uber and Rapido**. Built with a high-throughput microservices backend powered by **Spring Boot 3.5**, **Apache Kafka**, **Redis GEO**, and **MySQL**, accompanied by a responsive **React Web Application** accessible from laptop or mobile browsers.

---

## 🏛️ System Architecture

```text
                               ┌─────────────────────────────┐
                               │   React Web Application     │
                               │  (Rider, Driver, Admin)     │
                               └──────────────┬──────────────┘
                                              │ REST / JWT
       ┌──────────────────────┬───────────────┼───────────────┬──────────────────────┐
       │                      │               │               │                      │
       ▼                      ▼               ▼               ▼                      ▼
┌──────────────┐      ┌──────────────┐ ┌──────────────┐ ┌──────────────┐      ┌──────────────┐
│ auth-service │      │location-svc  │ │ ride-service │ │matching-svc  │      │ payment-svc  │
│  (Port 8081) │      │ (Port 8082)  │ │ (Port 8083)  │ │ (Port 8084)  │      │ (Port 8085)  │
└──────┬───────┘      └──────┬───────┘ └──────┬───────┘ └──────┬───────┘      └──────┬───────┘
       │                     │                │                │                     │
       │                     │                ▼                │                     │
       │                     │       Kafka: ride.requested     │                     │
       │                     │                │                │                     │
       │                     │                └───────►────────┘                     │
       │                     │                         │                             │
       │                     │               Feign Client call                       │
       │                     │◄────────────────────────┘                             │
       │                     │                │                                      │
       │                     │       Kafka: ride.matched                             │
       │                     │                │                                      │
       │                     ▼                ▼                                      │
       │               ┌───────────┐    ┌───────────┐                                │
       │               │ Redis GEO │    │ Kafka DLQ │                                │
       │               │  Cluster  │    │  Topics   │                                │
       │               └───────────┘    └───────────┘                                │
       ▼                                      ▼                                      ▼
┌────────────────────────────────────────────────────────────────────────────────────────────┐
│                                MySQL Database (ride_db)                                    │
│             Tables: users, rides, payments, wallets, wallet_transactions                   │
└────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 📦 Microservices Breakdown

| Service | Port | Database / Storage | Key Responsibilities |
|---|---|---|---|
| **`auth-service`** | `8081` | MySQL (`users`) | JWT stateless auth, phone OTP with master test fallback (`123456`), role-based access (RIDER, DRIVER, ADMIN) |
| **`location-service`** | `8082` | Redis GEO (`drivers`) | Real-time driver GPS updates (3s heartbeats), geospatial radius querying (`GEORADIUS` / `GEOSEARCH`), driver removal |
| **`ride-service`** | `8083` | MySQL (`rides`) | Ride lifecycle state machine, Haversine estimated fare calculation, trip start/complete, Kafka event publisher |
| **`matching-service`** | `8084` | Stateless | Event consumer for `ride.requested`, Resilience4j circuit-breaker protected Feign client, deterministic scoring, producer for `ride.matched` |
| **`payment-service`** | `8085` | MySQL (`payments`, `wallets`) | Trip fare settlement, in-app wallet balance & top-up, driver net earnings distribution (80/20 split) |

---

## ⚡ Event-Driven Kafka Pipeline

| Topic | Producer | Consumer | Purpose |
|---|---|---|---|
| `ride.requested` | `ride-service` | `matching-service` | Broadcasts new ride request with pickup/drop coordinates |
| `ride.matched` | `matching-service` | `ride-service` | Assigns nearest optimal driver to the ride |
| `ride.requested.DLQ` | `Kafka Retry` | Ops / Inspection | Dead letter queue for unprocessable ride requests |
| `ride.matched.DLQ` | `Kafka Retry` | Ops / Inspection | Dead letter queue for matching failures |

---

## 🤖 PredictaRide AI Engine

PredictaRide tackles core market limitations observed in existing apps (Uber, Ola, Rapido):

1. **🔮 15-Minute Ahead Surge Forecasting:** Uses predictive time-series models to forecast localized demand spikes before they occur, alerting captains to reposition and giving riders a fair booking window.
2. **🎯 Decline-Aware Deterministic Matching:** Replaces random driver assignment with compatibility scoring that takes driver proximity and rating history into account.
3. **🛡️ Real-Time SafeGuard Route Anomaly Monitor:** Runs continuous GPS telemetry checks during active trips to identify off-route deviations or mid-trip stalls.

---

## 🌐 Responsive Web Application (`frontend/`)

Built with **React 18**, **TypeScript**, **Tailwind CSS**, and **Leaflet Maps**:
- **Rider View (`/rider`):** Where to? search with landmark presets, vehicle tier selector (Rapido Bike, Auto, Mini Cab, Sedan) with live fare computation, radar driver search animation, live driver car tracking with heading interpolation, fare breakdown & ratings.
- **Driver View (`/driver`):** Online/Offline toggle, incoming ride request modal with 15-second countdown timer, turn-by-turn navigation view, and trip earnings tracking.
- **Admin View (`/admin`):** Operations command center, live fleet heatmap, microservice health monitors (with latencies), and real-time ride database audit log.

---

## 🚀 Quick Start Guide

### Prerequisites
- Docker & Docker Compose
- Java 21 & Maven (optional for manual build)
- Node.js 18+ & npm

### 1. Launch All Backend Services with Docker
```bash
# Clone the repository
git clone https://github.com/your-username/UBER.git
cd UBER

# Create local secrets from the template and replace every value
copy .env.example .env

# Start all 5 microservices, Kafka, Redis, and MySQL
docker compose up --build
```

The Compose stack requires `MYSQL_ROOT_PASSWORD`, `MYSQL_PASSWORD`, and
`JWT_SECRET` from `.env`; these values are intentionally not committed.
Set `DEMO_OTP_ENABLED=true` only for local demonstrations. In normal mode,
OTP delivery must be provided by the configured SMS integration.

The frontend sends the JWT returned by auth-service with protected ride and
payment requests. Backend failures are surfaced to the user rather than
replaced with simulated rides, wallets, or payments.

Database schemas are created by Flyway migrations on a fresh database. Each
service has its own Flyway history table because the services currently share
an isolated development database (`auth_db`, `ride_db`, and `payment_db`).
The MySQL initialization script grants the application user access to these
databases. The initialization script runs only when the MySQL volume is first
created. If an existing database was created before this change, back it up
and migrate it deliberately before deploying; do not delete production data
to force migrations to run.

Matching atomically reserves a driver in Redis for a short lease before
publishing `ride.matched`. This prevents concurrent ride requests from being
assigned to the same driver. Failed Kafka publication is retried and the
ride-request consumer propagates failures so Kafka retry/DLQ handling can run.

## Ride notifications

The ride service exposes an authenticated Server-Sent Events stream:

```text
GET /api/v1/notifications/rides/{userId}
```

The frontend connects to this stream with the user's JWT and receives
`RIDE_REQUESTED`, `RIDE_ACCEPTED`, `DRIVER_ARRIVING`, `RIDE_STARTED`,
`RIDE_COMPLETED`, and `RIDE_CANCELLED` updates.

SMS notifications use Twilio only when explicitly enabled. Set these values
in `.env` for local testing:

```env
SMS_ENABLED=true
TWILIO_ACCOUNT_SID=your-account-sid
TWILIO_AUTH_TOKEN=your-auth-token
TWILIO_FROM=your-twilio-number
```

When `SMS_ENABLED=false` (the default), the project remains fully usable with
in-app SSE notifications and no SMS credentials. Payment gateway integration
is intentionally deferred.

### 2. Launch the Web Application
```bash
cd frontend
npm install
npm run dev
```
Open **`http://localhost:5173`** in your browser.

---

## ☁️ 100% Free Cloud Deployment Architecture

- **Frontend:** Deployed to **Vercel** (permanent URL, auto-builds on Git push).
- **Backend:** Deployed via Docker Compose to **Oracle Cloud Always Free** (2 permanent VMs, zero cost).
- **Kafka & Redis:** Serverless instances hosted on **Upstash** (free tier).
- **Database:** Hosted on **Supabase** or cloud MySQL.

---

## 👨‍💻 Author

**Sathya Gurreddy**
Backend & Distributed Systems Engineer
Java | Spring Boot | Apache Kafka | Redis | Microservices
