# Architecture Documentation

## System Architecture

### High-Level Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         API Gateway                              │
│                   (NestJS Controllers)                           │
└───────────────────┬─────────────────────────────────────────────┘
                    │
        ┌───────────┴───────────┐
        │                       │
┌───────▼────────┐    ┌─────────▼─────────┐
│   Ingestion    │    │    Analytics      │
│   Functions    │    │    Functions      │
│  (Pure Logic)  │    │  (Pure Logic)     │
└───────┬────────┘    └─────────┬─────────┘
        │                       │
        └───────────┬───────────┘
                    │
        ┌───────────▼───────────┐
        │   Sequelize ORM       │
        │   (PostgreSQL)        │
        └───────────┬───────────┘
                    │
    ┌───────────────┴───────────────┐
    │                               │
┌───▼──────────┐          ┌─────────▼────────┐
│ HOT Storage  │          │  COLD Storage    │
│  (Live)      │          │  (History)       │
│              │          │                  │
│ - Upserts    │          │ - Insert-only    │
│ - Latest     │          │ - Time-series    │
│   state      │          │ - Analytics      │
└──────────────┘          └──────────────────┘
```

---

## Data Flow

### Ingestion Flow

```
1. Client sends telemetry
   │
   ▼
2. Controller receives request
   │
   ▼
3. Pure function validates payload type
   │
   ├─── Meter ──────┐
   │                │
   ├─── Vehicle ────┤
   │                │
   ▼                ▼
4. Transaction starts
   │
   ├─── INSERT → history table (cold)
   │
   └─── UPSERT → live table (hot)
   │
   ▼
5. Transaction commits
   │
   ▼
6. Return IDs to client
```

### Analytics Flow

```
1. Client requests performance data
   │
   ▼
2. Controller validates vehicleId
   │
   ▼
3. Pure function builds SQL query
   │
   ├─── Filter: vehicle_id + 24h window
   │
   ├─── Aggregate: SUM, AVG, COUNT
   │
   └─── Use index: (vehicle_id, timestamp)
   │
   ▼
4. Execute on history table
   │
   ▼
5. Return aggregated summary
```

---

## Database Schema Design

### Hot Storage Tables

**Purpose**: Real-time access to current state

```sql
-- meter_telemetry_live
CREATE TABLE meter_telemetry_live (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  meter_id VARCHAR NOT NULL UNIQUE,  -- Upsert key
  ac_consumption_kwh FLOAT NOT NULL,
  dc_consumption_kwh FLOAT NOT NULL,
  timestamp TIMESTAMP NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_meter_live_meter_id 
  ON meter_telemetry_live(meter_id);

-- vehicle_telemetry_live
CREATE TABLE vehicle_telemetry_live (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vehicle_id VARCHAR NOT NULL UNIQUE,  -- Upsert key
  ac_charge_kwh FLOAT NOT NULL,
  dc_charge_kwh FLOAT NOT NULL,
  battery_temperature_celsius FLOAT NOT NULL,
  charge_efficiency_percent FLOAT NOT NULL,
  timestamp TIMESTAMP NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_vehicle_live_vehicle_id 
  ON vehicle_telemetry_live(vehicle_id);
```

### Cold Storage Tables

**Purpose**: Historical analytics and time-series queries

```sql
-- meter_telemetry_history
CREATE TABLE meter_telemetry_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  meter_id VARCHAR NOT NULL,
  ac_consumption_kwh FLOAT NOT NULL,
  dc_consumption_kwh FLOAT NOT NULL,
  timestamp TIMESTAMP NOT NULL,
  ingested_at TIMESTAMP DEFAULT NOW()
);

-- Composite index for efficient time-range queries
CREATE INDEX idx_meter_history_meter_time 
  ON meter_telemetry_history(meter_id, timestamp);

CREATE INDEX idx_meter_history_time 
  ON meter_telemetry_history(timestamp);

-- vehicle_telemetry_history
CREATE TABLE vehicle_telemetry_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vehicle_id VARCHAR NOT NULL,
  ac_charge_kwh FLOAT NOT NULL,
  dc_charge_kwh FLOAT NOT NULL,
  battery_temperature_celsius FLOAT NOT NULL,
  charge_efficiency_percent FLOAT NOT NULL,
  timestamp TIMESTAMP NOT NULL,
  ingested_at TIMESTAMP DEFAULT NOW()
);

-- Composite index for efficient time-range queries
CREATE INDEX idx_vehicle_history_vehicle_time 
  ON vehicle_telemetry_history(vehicle_id, timestamp);

CREATE INDEX idx_vehicle_history_time 
  ON vehicle_telemetry_history(timestamp);
```

---

## Performance Optimizations

### 1. Index Strategy

**Composite Indexes**: `(entity_id, timestamp)`
- Enables efficient time-range lookups
- Avoids full table scans
- Supports ORDER BY timestamp

**Example Query Plan:**
```sql
EXPLAIN ANALYZE
SELECT * FROM vehicle_telemetry_history
WHERE vehicle_id = 'VEH-001'
  AND timestamp >= '2026-02-09'
  AND timestamp <= '2026-02-10';

-- Result: Index Scan using idx_vehicle_history_vehicle_time
--         (instead of Seq Scan)
```

### 2. Aggregation at DB Level

Instead of:
```typescript
// ❌ Pull all data, aggregate in app
const records = await model.findAll({ where: ... });
const sum = records.reduce((acc, r) => acc + r.value, 0);
```

We use:
```typescript
// ✅ Aggregate in database
const [result] = await sequelize.query(`
  SELECT SUM(ac_charge_kwh), AVG(efficiency)
  FROM vehicle_telemetry_history
  WHERE ...
`);
```

### 3. Connection Pooling

```typescript
pool: {
  max: 20,      // Maximum connections
  min: 5,       // Minimum connections
  acquire: 30000,  // Max time to acquire connection
  idle: 10000,  // Max idle time before release
}
```

---

## Scalability Strategy

### Phase 1: Vertical Scaling
- Increase database resources (CPU, RAM, IOPS)
- Optimize connection pool size
- Add database read replicas

### Phase 2: Horizontal Scaling (Future)

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│  App Server  │     │  App Server  │     │  App Server  │
│   (Node 1)   │     │   (Node 2)   │     │   (Node 3)   │
└──────┬───────┘     └──────┬───────┘     └──────┬───────┘
       │                    │                    │
       └────────────────────┴────────────────────┘
                            │
                  ┌─────────▼─────────┐
                  │  Load Balancer    │
                  └─────────┬─────────┘
                            │
       ┌────────────────────┴────────────────────┐
       │                                         │
┌──────▼──────┐                         ┌────────▼────────┐
│  Primary DB │────── Replication ──────▶│  Read Replica  │
│  (Writes)   │                         │   (Analytics)   │
└─────────────┘                         └─────────────────┘
```

### Phase 3: Advanced Optimizations

1. **Table Partitioning**
   ```sql
   -- Partition by month
   CREATE TABLE vehicle_telemetry_history_2026_02
     PARTITION OF vehicle_telemetry_history
     FOR VALUES FROM ('2026-02-01') TO ('2026-03-01');
   ```

2. **Message Queue for Ingestion**
   ```
   Client → API → RabbitMQ → Worker → Database
   ```

3. **Caching Layer**
   ```
   Redis for hot storage (live state)
   PostgreSQL for cold storage (history)
   ```

---

## Code Architecture

### Function-Based Approach

**Traditional Class-Based (NOT USED):**
```typescript
@Injectable()
export class IngestionService {
  constructor(
    @InjectRepository(History) private historyRepo,
    @InjectRepository(Live) private liveRepo,
  ) {}

  async ingest(data) {
    await this.historyRepo.insert(data);
    await this.liveRepo.upsert(data);
  }
}
```

**Our Function-Based (USED):**
```typescript
export async function ingestTelemetry(
  payload: TelemetryPayload,
  sequelize: Sequelize,
) {
  // Direct database access
  // No dependency injection complexity
  // Easy to test with mocks
}
```

**Benefits:**
- ✅ Simpler code
- ✅ No DI overhead
- ✅ Pure functions (easy testing)
- ✅ Clear data flow

---

## Monitoring & Observability

### Key Metrics to Track

1. **Ingestion Metrics**
   - Throughput (requests/sec)
   - Latency (p50, p95, p99)
   - Error rate

2. **Database Metrics**
   - Connection pool usage
   - Query execution time
   - Index hit rate
   - Table sizes

3. **Business Metrics**
   - Total telemetry records
   - Active meters/vehicles
   - Data freshness (time since last update)

### Logging Strategy

```typescript
// Structured logging example
logger.info('Telemetry ingested', {
  type: payload.type,
  entityId: payload.vehicle_id || payload.meter_id,
  historyId: result.historyId,
  duration: Date.now() - startTime,
});
```

---

## Security Considerations

### Authentication (Future)
```typescript
// Add JWT authentication
@UseGuards(JwtAuthGuard)
@Post('telemetry')
async ingestTelemetry() { ... }
```

### Rate Limiting (Future)
```typescript
// Add rate limiting
@Throttle(100, 60) // 100 requests per minute
@Post('telemetry')
async ingestTelemetry() { ... }
```

### Input Validation (Future)
```typescript
// Add validation middleware
interface TelemetryDTO {
  type: 'meter' | 'vehicle';
  timestamp: Date;
  // ... field validators
}
```

---

## Testing Strategy

### Unit Tests
```typescript
describe('ingestTelemetry', () => {
  it('should insert and upsert vehicle data', async () => {
    const mockSequelize = createMockSequelize();
    const payload = { type: 'vehicle', ... };
    
    const result = await ingestTelemetry(payload, mockSequelize);
    
    expect(result.historyId).toBeDefined();
    expect(result.liveId).toBeDefined();
  });
});
```

### Integration Tests
```typescript
describe('Ingestion API', () => {
  it('POST /v1/ingest/telemetry should return 201', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/ingest/telemetry')
      .send({ type: 'meter', ... });
    
    expect(response.status).toBe(201);
  });
});
```

---

## Deployment

### Docker (Future)
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
CMD ["npm", "run", "start:prod"]
```

### Environment Checklist
- [ ] Database credentials configured
- [ ] Connection pool sized appropriately
- [ ] Indexes created
- [ ] Monitoring enabled
- [ ] Backup strategy in place

---

**Last Updated**: 2026-02-10
