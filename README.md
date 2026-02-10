# High-Scale Energy Ingestion Engine

A **function-based** NestJS backend system for ingesting and analyzing energy telemetry data from meters and vehicles using the **hot/cold storage** pattern.

---

## 🏗️ Architecture Overview

### **Core Principles**
1. ✅ **Function-based code** (NOT class-based services)
2. ✅ **Sequelize ORM** with PostgreSQL
3. ✅ **Hot/Cold storage pattern** for optimal performance
4. ✅ **Polymorphic API** for multiple telemetry types
5. ✅ **Performance-first** with indexed queries

---

## 📁 Project Structure

```
src/
├── config/
│   └── database.config.ts          # Sequelize connection config
├── database/
│   └── models/
│       ├── meter-telemetry-history.model.ts    # Cold storage (meter)
│       ├── meter-telemetry-live.model.ts       # Hot storage (meter)
│       ├── vehicle-telemetry-history.model.ts  # Cold storage (vehicle)
│       ├── vehicle-telemetry-live.model.ts     # Hot storage (vehicle)
│       └── index.ts
├── modules/
│   ├── ingestion/
│   │   ├── ingestion.functions.ts   # Pure functions (NO services!)
│   │   ├── ingestion.controller.ts
│   │   └── ingestion.module.ts
│   └── analytics/
│       ├── analytics.functions.ts   # Pure functions (NO services!)
│       ├── analytics.controller.ts
│       └── analytics.module.ts
├── app.module.ts
└── main.ts
```

---

## 🗄️ Database Schema

### **Hot Storage (Live State)**
- `meter_telemetry_live` - Latest meter readings (UPSERT on `meter_id`)
- `vehicle_telemetry_live` - Latest vehicle state (UPSERT on `vehicle_id`)

### **Cold Storage (Historical)**
- `meter_telemetry_history` - All meter readings (INSERT-only)
- `vehicle_telemetry_history` - All vehicle readings (INSERT-only)

### **Indexes for Performance**
```sql
-- Composite indexes for time-series queries
idx_vehicle_history_vehicle_time (vehicle_id, timestamp)
idx_vehicle_history_time (timestamp)
idx_meter_history_meter_time (meter_id, timestamp)
idx_meter_history_time (timestamp)

-- Unique indexes for upserts
idx_vehicle_live_vehicle_id (vehicle_id UNIQUE)
idx_meter_live_meter_id (meter_id UNIQUE)
```

---

## 🚀 Getting Started

### **1. Prerequisites**
- Node.js 18+
- PostgreSQL 14+
- pnpm (or npm)

### **2. Installation**
```bash
pnpm install
```

### **3. Database Setup**
```bash
# Create PostgreSQL database
createdb energy_ingestion

# Or using psql
psql -U postgres -c "CREATE DATABASE energy_ingestion;"
```

### **4. Environment Configuration**
```bash
cp .env.example .env
# Edit .env with your database credentials
```

### **5. Run the Application**
```bash
# Development mode (auto-reload)
pnpm start:dev

# Production build
pnpm build
pnpm start:prod
```

---

## 📡 API Endpoints

### **Ingestion API**

#### `POST /api/v1/ingest/telemetry`
Polymorphic endpoint for meter and vehicle telemetry.

**Meter Telemetry Example:**
```json
{
  "type": "meter",
  "meter_id": "METER-001",
  "ac_consumption_kwh": 12.5,
  "dc_consumption_kwh": 8.3,
  "timestamp": "2026-02-10T15:30:00Z"
}
```

**Vehicle Telemetry Example:**
```json
{
  "type": "vehicle",
  "vehicle_id": "VEH-001",
  "ac_charge_kwh": 15.2,
  "dc_charge_kwh": 32.8,
  "battery_temperature_celsius": 28.5,
  "charge_efficiency_percent": 94.2,
  "timestamp": "2026-02-10T15:30:00Z"
}
```

**Response:**
```json
{
  "success": true,
  "historyId": "550e8400-e29b-41d4-a716-446655440000",
  "liveId": "660e8400-e29b-41d4-a716-446655440001"
}
```

---

### **Analytics API**

#### `GET /api/v1/analytics/performance/:vehicleId`
Get 24-hour vehicle performance summary.

**Example Request:**
```bash
curl http://localhost:3000/api/v1/analytics/performance/VEH-001
```

**Response:**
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

---

## 🎯 Key Design Decisions

### **1. Function-Based Architecture**
**Why?** Simplicity, testability, and avoiding over-engineering.

```typescript
// ❌ Class-based (NOT used)
@Injectable()
export class IngestionService {
  async ingest() { ... }
}

// ✅ Function-based (USED)
export async function ingestTelemetry(
  payload: TelemetryPayload,
  sequelize: Sequelize
) { ... }
```

### **2. Hot/Cold Storage Pattern**
**Why?** Optimize for both real-time access and analytical queries.

- **Hot (Live)**: Fast UPSERT for latest state
- **Cold (History)**: Append-only for time-series analytics

### **3. Polymorphic Ingestion**
**Why?** Single API endpoint handles multiple telemetry types, reducing API surface area.

```typescript
export type TelemetryPayload = 
  | MeterTelemetryPayload 
  | VehicleTelemetryPayload;
```

### **4. Performance-Optimized Analytics**
**Why?** Avoid full table scans on large datasets.

- Uses composite indexes `(vehicle_id, timestamp)`
- Aggregates at database level
- Raw SQL for complex queries

---

## 📊 Performance Characteristics

### **Ingestion**
- **Transactional writes** to both hot and cold storage
- **UPSERT** on hot storage (O(1) with unique index)
- **INSERT** on cold storage (append-only)

### **Analytics**
- **Indexed time-range queries** avoid full table scans
- **DB-level aggregation** minimizes data transfer
- **24-hour window** limits query scope

---

## 🧪 Testing

```bash
# Unit tests
pnpm test

# E2E tests
pnpm test:e2e

# Coverage
pnpm test:cov
```

---

## 📚 API Documentation

Swagger docs available at: **http://localhost:3000/api/docs**

---

## 🔒 Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DB_HOST` | PostgreSQL host | `localhost` |
| `DB_PORT` | PostgreSQL port | `5432` |
| `DB_USERNAME` | Database user | `postgres` |
| `DB_PASSWORD` | Database password | `postgres` |
| `DB_NAME` | Database name | `energy_ingestion` |
| `PORT` | Application port | `3000` |
| `NODE_ENV` | Environment | `development` |

---

## 📈 Scalability Considerations

1. **Database Partitioning**: Partition `*_history` tables by timestamp
2. **Read Replicas**: Route analytics queries to read replicas
3. **Caching**: Add Redis for frequently accessed live state
4. **Message Queue**: Decouple ingestion with RabbitMQ/Kafka
5. **Horizontal Scaling**: Stateless design allows easy replication

---

## 🛠️ Technology Stack

- **Framework**: NestJS 11
- **ORM**: Sequelize 6 with TypeScript
- **Database**: PostgreSQL 14+
- **Language**: TypeScript 5
- **API Docs**: Swagger/OpenAPI

---

## 📝 License

UNLICENSED - Private project

---

### **Why Sequelize over TypeORM?**
Per requirements. Sequelize offers:
- Mature PostgreSQL support
- Better migration tooling
- Raw SQL flexibility

### **Migration Strategy**
For production, use Sequelize migrations:
```bash
npx sequelize-cli migration:generate --name init-schema
```

---

**Built with ❤️ using function-based architecture**
