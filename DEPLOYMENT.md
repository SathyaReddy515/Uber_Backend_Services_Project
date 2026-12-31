# RideFlow Free Deployment Guide (Vercel + Render Free Tier)

This project is pre-configured to deploy 100% free:
- **Frontend:** Vercel (`frontend/`, React + Vite + Leaflet)
- **Backend (5 Microservices):** Render Free Tier via [`render.yaml`](./render.yaml) (Docker, `$PORT` binding, 512 MB RAM JVM tuning)
- **Managed Free Backing Stores:**
  - **MySQL:** [TiDB Cloud Serverless](https://tidbcloud.com/) or [Aiven Free MySQL](https://aiven.io/)
  - **Redis:** [Upstash Redis](https://upstash.com/) (Free tier, TLS enabled)
  - **Kafka:** [Upstash Kafka](https://upstash.com/) or [Aiven / Redpanda Serverless](https://redpanda.com/)

---

## Step 1: Provision Free Backing Stores

1. **MySQL (TiDB Cloud Serverless / Aiven Free):**
   - Create a database (e.g., `rideflow` or `defaultdb`).
   - Copy the JDBC URL, username, and password:
     `jdbc:mysql://<HOST>:<PORT>/<DB>?useSSL=true&allowPublicKeyRetrieval=true`
   - *Note:* Flyway in `auth-service`, `ride-service`, and `payment-service` uses separate history tables (`flyway_auth_schema_history`, `flyway_ride_schema_history`, `flyway_payment_schema_history`), so all 3 services can safely share one free MySQL database.

2. **Redis (Upstash Free):**
   - Copy the **Endpoint** (`REDIS_HOST`), **Port** (`6379`), and **Password** (`REDIS_PASSWORD`). Keep `REDIS_SSL=true`.

3. **Kafka (Upstash / Confluent / Aiven Free):**
   - Create topics `ride.requested`, `ride.matched`, `ride.requested.DLQ`, `ride.matched.DLQ` (or enable auto-create).
   - Copy `SPRING_KAFKA_BOOTSTRAP_SERVERS` and SASL JAAS config string.

---

## Step 2: Deploy Frontend on Vercel

1. Push this repository to GitHub (make sure `.env` files are NOT committed — `.gitignore` ignores them).
2. In **Vercel** → **Add New Project** → import your GitHub repo.
3. Set **Root Directory** to `frontend`.
4. Framework Preset is auto-detected as **Vite** (`npm run build` → `dist`).
5. Click **Deploy** first to get your live Vercel URL (e.g., `https://rideflow-app.vercel.app`). You will add the `VITE_*_URL` env vars right after Step 3.

---

## Step 3: Deploy Backend on Render Free Tier

1. In **Render Dashboard** → **New** → **Blueprint** → select your GitHub repo (Render reads [`render.yaml`](./render.yaml)).
2. Enter the environment variables prompted by Render:
   - **`ALLOWED_ORIGINS`**: `https://your-vercel-app.vercel.app,http://localhost:5173`
   - **`JWT_SECRET`** (MUST be identical across `rideflow-auth`, `rideflow-ride`, `rideflow-payment`):
     e.g. `VGhpc0lzQVN0cm9uZ0Jhc2U2NFNlY3JldEtleUZvclJpZGVGbG93` (any 32+ byte Base64 string)
   - **`SPRING_DATASOURCE_URL`**, **`MYSQL_USER`**, **`MYSQL_PASSWORD`** (on `auth`, `ride`, `payment`)
   - **`REDIS_HOST`** / **`SPRING_DATA_REDIS_HOST`**, **`REDIS_PASSWORD`** (on `auth` and `location`)
   - **`SPRING_KAFKA_BOOTSTRAP_SERVERS`**, **`SPRING_KAFKA_PROPERTIES_SASL_JAAS_CONFIG`** (on `ride` and `matching`)
   - **`LOCATION_SERVICE_URL`**: paste your deployed `rideflow-location` URL (e.g. `https://rideflow-location.onrender.com`) on `rideflow-matching`.

> **Render Free Tier Note:** Free instances spin down after 15 minutes of inactivity and take ~30–50s for the first cold-start request.

---

## Step 4: Connect Vercel to Render

1. In **Vercel Project Settings** → **Environment Variables**, add:
   - `VITE_AUTH_URL=https://rideflow-auth.onrender.com`
   - `VITE_LOCATION_URL=https://rideflow-location.onrender.com`
   - `VITE_RIDE_URL=https://rideflow-ride.onrender.com`
   - `VITE_MATCHING_URL=https://rideflow-matching.onrender.com`
   - `VITE_PAYMENT_URL=https://rideflow-payment.onrender.com`
2. Trigger **Redeploy** in Vercel so Vite bakes in the live backend URLs.

> Even if backend services are asleep or offline, the frontend automatically provides Demo Fast Pass (Rider / Captain / Admin) and fallback simulation so UI demos never break.
