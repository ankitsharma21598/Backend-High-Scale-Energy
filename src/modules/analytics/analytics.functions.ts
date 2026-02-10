import { Sequelize, QueryTypes } from 'sequelize';

export interface VehiclePerformanceSummary {
  vehicle_id: string;
  period_start: Date;
  period_end: Date;
  total_ac_charge_kwh: number;
  total_dc_charge_kwh: number;
  ac_percentage: number;
  dc_percentage: number;
  avg_charge_efficiency_percent: number;
  avg_battery_temperature_celsius: number;
  data_points: number;
}

/**
 * FUNCTION-BASED: Get 24-hour vehicle performance summary
 * 
 * PERFORMANCE OPTIMIZATION:
 * - Uses indexed composite key (vehicle_id, timestamp)
 * - Aggregates data at DB level to minimize data transfer
 * - Filters by time range to avoid full table scan
 * - Raw SQL query for maximum performance
 */
export async function getVehiclePerformance24h(
  vehicleId: string,
  sequelize: Sequelize,
): Promise<VehiclePerformanceSummary | null> {
  // Calculate 24-hour window
  const endTime = new Date();
  const startTime = new Date(endTime.getTime() - 24 * 60 * 60 * 1000);

  // Raw SQL query using indexed columns for optimal performance
  const query = `
    SELECT 
      vehicle_id,
      :startTime::timestamp AS period_start,
      :endTime::timestamp AS period_end,
      SUM(ac_charge_kwh) AS total_ac_charge_kwh,
      SUM(dc_charge_kwh) AS total_dc_charge_kwh,
      ROUND(
        (SUM(ac_charge_kwh) / NULLIF(SUM(ac_charge_kwh) + SUM(dc_charge_kwh), 0) * 100)::numeric, 
        2
      ) AS ac_percentage,
      ROUND(
        (SUM(dc_charge_kwh) / NULLIF(SUM(ac_charge_kwh) + SUM(dc_charge_kwh), 0) * 100)::numeric, 
        2
      ) AS dc_percentage,
      ROUND(AVG(charge_efficiency_percent)::numeric, 2) AS avg_charge_efficiency_percent,
      ROUND(AVG(battery_temperature_celsius)::numeric, 2) AS avg_battery_temperature_celsius,
      COUNT(*) AS data_points
    FROM vehicle_telemetry_history
    WHERE 
      vehicle_id = :vehicleId
      AND timestamp >= :startTime
      AND timestamp <= :endTime
    GROUP BY vehicle_id
  `;

  const results = await sequelize.query<VehiclePerformanceSummary>(query, {
    replacements: {
      vehicleId,
      startTime: startTime.toISOString(),
      endTime: endTime.toISOString(),
    },
    type: QueryTypes.SELECT,
  });

  return results.length > 0 ? results[0] : null;
}

/**
 * FUNCTION-BASED: Get current vehicle live state
 */
export async function getVehicleLiveState(
  vehicleId: string,
  sequelize: Sequelize,
): Promise<any> {
  const query = `
    SELECT 
      vehicle_id,
      ac_charge_kwh,
      dc_charge_kwh,
      battery_temperature_celsius,
      charge_efficiency_percent,
      timestamp,
      updated_at
    FROM vehicle_telemetry_live
    WHERE vehicle_id = :vehicleId
  `;

  const results = await sequelize.query(query, {
    replacements: { vehicleId },
    type: QueryTypes.SELECT,
  });

  return results.length > 0 ? results[0] : null;
}
