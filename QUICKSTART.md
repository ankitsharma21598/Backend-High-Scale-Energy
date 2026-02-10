# 🚀 Quick Start Guide

Get the High-Scale Energy Ingestion Engine running in 5 minutes!

---

## Prerequisites

- **Node.js** 18+ ([Download](https://nodejs.org/))
- **PostgreSQL** 14+ ([Download](https://www.postgresql.org/download/))
- **pnpm** (recommended) or npm

Install pnpm:
```bash
npm install -g pnpm
```

---

## Setup Steps

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Setup Database

**Option A: Automatic Setup (macOS/Linux)**
```bash
./scripts/setup-db.sh
```

**Option B: Manual Setup**
```bash
# Create database
createdb energy_ingestion

# Enable UUID extension
psql -d energy_ingestion -c "CREATE EXTENSION IF NOT EXISTS \"uuid-ossp\";"
```

### 3. Configure Environment

```bash
# Copy environment template
cp .env.example .env

# Edit .env with your database credentials (optional if using defaults)
```

Default configuration:
```env
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_NAME=energy_ingestion
PORT=3000
```

### 4. Build the Application

```bash
pnpm build
```

### 5. Start the Server

**Development Mode (with auto-reload):**
```bash
pnpm start:dev
```

**Production Mode:**
```bash
pnpm start:prod
```

The server will start on `http://localhost:3000`

---

## Verify Installation

### Option 1: Test Script (Recommended)

```bash
# In a new terminal, run:
node examples/test-api.js
```

You should see:
```
🚀 High-Scale Energy Ingestion Engine - API Demo
============================================================
📡 Meter Telemetry Ingestion
============================================================
Status: 201
Response: {
  "success": true,
  "historyId": "...",
  "liveId": "..."
}
...
```

### Option 2: Manual cURL Tests

**Ingest Meter Telemetry:**
```bash
curl -X POST http://localhost:3000/api/v1/ingest/telemetry \
  -H "Content-Type: application/json" \
  -d '{
    "type": "meter",
    "meter_id": "METER-001",
    "ac_consumption_kwh": 12.5,
    "dc_consumption_kwh": 8.3,
    "timestamp": "2026-02-10T15:30:00Z"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "historyId": "550e8400-e29b-41d4-a716-446655440000",
  "liveId": "660e8400-e29b-41d4-a716-446655440001"
}
```

**Ingest Vehicle Telemetry:**
```bash
curl -X POST http://localhost:3000/api/v1/ingest/telemetry \
  -H "Content-Type: application/json" \
  -d '{
    "type": "vehicle",
    "vehicle_id": "VEH-001",
    "ac_charge_kwh": 15.2,
    "dc_charge_kwh": 32.8,
    "battery_temperature_celsius": 28.5,
    "charge_efficiency_percent": 94.2,
    "timestamp": "2026-02-10T15:30:00Z"
  }'
```

**Get Vehicle Analytics:**
```bash
# After ingesting some vehicle data, get 24-hour summary:
curl http://localhost:3000/api/v1/analytics/performance/VEH-001
```

**Expected Response:**
```json
{
  "vehicle_id": "VEH-001",
  "period_start": "2026-02-09T16:00:35.000Z",
  "period_end": "2026-02-10T16:00:35.000Z",
  "total_ac_charge_kwh": 45.6,
  "total_dc_charge_kwh": 78.3,
  "ac_percentage": 36.81,
  "dc_percentage": 63.19,
  "avg_charge_efficiency_percent": 94.5,
  "avg_battery_temperature_celsius": 32.1,
  "data_points": 144
}
```

### Option 3: Swagger UI

Open your browser and navigate to:

**http://localhost:3000/api/docs**

You'll see interactive API documentation where you can:
- View all endpoints
- Test API calls directly from the browser
- See request/response schemas

---

## Project Structure

```
.
├── src/
│   ├── config/
│   │   └── database.config.ts       # Database configuration
│   ├── database/
│   │   └── models/                  # Sequelize models
│   ├── modules/
│   │   ├── ingestion/               # Ingestion logic
│   │   │   ├── ingestion.functions.ts
│   │   │   ├── ingestion.controller.ts
│   │   │   └── ingestion.module.ts
│   │   └── analytics/               # Analytics logic
│   │       ├── analytics.functions.ts
│   │       ├── analytics.controller.ts
│   │       └── analytics.module.ts
│   ├── app.module.ts
│   └── main.ts
├── scripts/
│   └── setup-db.sh                  # Database setup script
├── examples/
│   └── test-api.js                  # Example usage script
├── .env                             # Environment configuration
└── README.md                        # Full documentation
```

---

## Available Endpoints

### Ingestion

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/ingest/telemetry` | Ingest meter or vehicle telemetry |

### Analytics

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/analytics/performance/:vehicleId` | Get 24-hour vehicle performance summary |

---

## Common Issues

### Database Connection Error

**Error:** `ECONNREFUSED` or `Connection refused`

**Solution:**
1. Ensure PostgreSQL is running:
   ```bash
   # macOS with Homebrew
   brew services start postgresql@14
   
   # Check status
   pg_isready
   ```

2. Verify credentials in `.env` match your PostgreSQL setup

### Port Already in Use

**Error:** `Port 3000 is already in use`

**Solution:**
1. Change the port in `.env`:
   ```env
   PORT=3001
   ```

2. Or kill the process using port 3000:
   ```bash
   lsof -ti:3000 | xargs kill
   ```

### Tables Not Created

**Error:** `relation "vehicle_telemetry_history" does not exist`

**Solution:**
The app auto-creates tables in development mode. Ensure:
```env
NODE_ENV=development
```

For production, tables are created on first connection with:
```typescript
synchronize: true  // In database.config.ts
```

---

## Next Steps

1. **Read Architecture**: Check `ARCHITECTURE.md` for design decisions
2. **Explore Code**: Review function-based implementation
3. **Run Tests**: `pnpm test` (when tests are added)
4. **Production Setup**: Configure proper migrations for production

---

## Performance Tips

1. **Add Indexes**: Automatically created via Sequelize models
2. **Connection Pool**: Configured in `database.config.ts`
3. **Database Partitioning**: For production scale (see ARCHITECTURE.md)
4. **Monitoring**: Add logging/metrics as needed

---

## Getting Help

- 📚 **Full Docs**: See `README.md`
- 🏗️ **Architecture**: See `ARCHITECTURE.md`
- 📡 **API Docs**: http://localhost:3000/api/docs

---

**Happy Building! 🚀**
