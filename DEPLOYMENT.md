# RideFlow Simple Free Deployment Guide (1 Render Service + Vercel)

No external databases or brokers needed — **zero TiDB, zero Upstash, zero Redpanda, zero local Docker**.

- **Backend (`demo-backend/`):** 1 Spring Boot 3.5 service on **Render Free Tier** (embedded H2 + in-memory Geo + SSE + JWT)
- **Frontend (`frontend/`):** React + Vite + Leaflet on **Vercel**

*(The full 5-microservice + MySQL + Redis + Kafka architecture remains in the repository and [`docker-compose.yml`](./docker-compose.yml) for local/architecture review.)*

---

## Step 1: Push to GitHub

```powershell
git add .
git commit -m "Add lightweight all-in-one demo backend for Render + Vercel"
git push origin main
```

---

## Step 2: Deploy Backend on Render Free Tier (1 Click, Zero Env Setup)

1. Go to **[dashboard.render.com](https://dashboard.render.com)** → **New + → Blueprint**.
2. Select **`SathyaReddy515/Uber_Backend_Services_Project`** (`main`).
3. Render automatically reads [`render.yaml`](./render.yaml) and configures **`rideflow-demo`** (free plan, `ALLOWED_ORIGINS` already allows `https://*.vercel.app`, `JWT_SECRET` auto-generated).
4. Click **Apply** and wait ~2 minutes for `https://rideflow-demo.onrender.com/actuator/health` to return `{"status":"UP"}`.

---

## Step 3: Deploy Frontend on Vercel (1 Env Variable)

1. Go to **[vercel.com](https://vercel.com)** → **Add New… → Project**.
2. Import **`SathyaReddy515/Uber_Backend_Services_Project`**.
3. Set **Root Directory** to **`frontend`**.
4. Expand **Environment Variables** and add **one variable**:
   ```env
   VITE_API_URL=https://rideflow-demo.onrender.com
   ```
   *(Replace with your exact Render URL if Render adds a suffix.)*
5. Click **Deploy**.

---

## Step 4: Verify Live App
1. Open your Vercel URL → click **Sign in**.
2. Sign in with any 10-digit mobile + OTP **`123456`** (hits live `rideflow-demo` on Render and stores user in H2 + returns a real JWT) or use **1-Click Demo Fast Pass**.
3. Switch between **Rider View**, **Captain View**, and **Admin Ops** (`/actuator/health` pings the live Render service!).
