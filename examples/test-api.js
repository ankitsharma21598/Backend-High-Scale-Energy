#!/usr/bin/env node

/**
 * Example script demonstrating API usage
 * Run: node examples/test-api.js
 */

const BASE_URL = 'http://localhost:3000/api';

// Helper function for API calls
async function apiCall(method, endpoint, body = null) {
  const options = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  if (body) {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, options);
  const data = await response.json();
  return { status: response.status, data };
}

// Print formatted response
function printResponse(title, response) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`📡 ${title}`);
  console.log(`${'='.repeat(60)}`);
  console.log(`Status: ${response.status}`);
  console.log('Response:', JSON.stringify(response.data, null, 2));
}

async function main() {
  console.log('🚀 High-Scale Energy Ingestion Engine - API Demo\n');

  // 1. Ingest meter telemetry
  const meterPayload = {
    type: 'meter',
    meter_id: 'METER-001',
    ac_consumption_kwh: 12.5,
    dc_consumption_kwh: 8.3,
    timestamp: new Date().toISOString(),
  };

  const meterResponse = await apiCall(
    'POST',
    '/v1/ingest/telemetry',
    meterPayload,
  );
  printResponse('Meter Telemetry Ingestion', meterResponse);

  // 2. Ingest vehicle telemetry (multiple times for analytics)
  console.log('\n📊 Ingesting vehicle telemetry samples...');
  
  for (let i = 0; i < 5; i++) {
    const vehiclePayload = {
      type: 'vehicle',
      vehicle_id: 'VEH-001',
      ac_charge_kwh: 15.2 + Math.random() * 5,
      dc_charge_kwh: 32.8 + Math.random() * 10,
      battery_temperature_celsius: 28.5 + Math.random() * 3,
      charge_efficiency_percent: 92 + Math.random() * 5,
      timestamp: new Date(Date.now() - i * 3600000).toISOString(), // 1 hour apart
    };

    const vehicleResponse = await apiCall(
      'POST',
      '/v1/ingest/telemetry',
      vehiclePayload,
    );
    
    if (i === 0) {
      printResponse('Vehicle Telemetry Ingestion', vehicleResponse);
    } else {
      console.log(`  ✓ Sample ${i + 1} ingested`);
    }
  }

  // 3. Get analytics
  await new Promise((resolve) => setTimeout(resolve, 1000)); // Brief delay
  
  const analyticsResponse = await apiCall(
    'GET',
    '/v1/analytics/performance/VEH-001',
  );
  printResponse('24-Hour Performance Summary', analyticsResponse);

  console.log('\n✅ Demo completed!\n');
  console.log('📚 View Swagger docs: http://localhost:3000/api/docs\n');
}

main().catch((error) => {
  console.error('❌ Error:', error.message);
  console.log('\n💡 Make sure the server is running: pnpm start:dev\n');
  process.exit(1);
});
