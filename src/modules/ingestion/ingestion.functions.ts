import { Sequelize } from 'sequelize-typescript';
import {
  MeterTelemetryHistory,
  MeterTelemetryLive,
  VehicleTelemetryHistory,
  VehicleTelemetryLive,
} from '../../database/models';

/**
 * Telemetry Types
 */
export enum TelemetryType {
  METER = 'meter',
  VEHICLE = 'vehicle',
}

export interface MeterTelemetryPayload {
  type: TelemetryType.METER;
  meter_id: string;
  ac_consumption_kwh: number;
  dc_consumption_kwh: number;
  timestamp: string | Date;
}

export interface VehicleTelemetryPayload {
  type: TelemetryType.VEHICLE;
  vehicle_id: string;
  ac_charge_kwh: number;
  dc_charge_kwh: number;
  battery_temperature_celsius: number;
  charge_efficiency_percent: number;
  timestamp: string | Date;
}

export type TelemetryPayload = MeterTelemetryPayload | VehicleTelemetryPayload;

/**
 * FUNCTION-BASED: Ingest meter telemetry
 * - INSERT into history table (cold storage)
 * - UPSERT into live table (hot storage)
 */
export async function ingestMeterTelemetry(
  payload: MeterTelemetryPayload,
  sequelize: Sequelize,
): Promise<{ historyId: string; liveId: string }> {
  const transaction = await sequelize.transaction();

  try {
    const timestamp = new Date(payload.timestamp);

    // INSERT into history (cold storage - append-only)
    const historyRecord = await MeterTelemetryHistory.create(
      {
        meter_id: payload.meter_id,
        ac_consumption_kwh: payload.ac_consumption_kwh,
        dc_consumption_kwh: payload.dc_consumption_kwh,
        timestamp,
      },
      { transaction },
    );

    // UPSERT into live (hot storage - latest state)
    const [liveRecord] = await MeterTelemetryLive.upsert(
      {
        meter_id: payload.meter_id,
        ac_consumption_kwh: payload.ac_consumption_kwh,
        dc_consumption_kwh: payload.dc_consumption_kwh,
        timestamp,
      },
      {
        transaction,
        conflictFields: ['meter_id'], // Upsert based on meter_id
      },
    );

    await transaction.commit();

    return {
      historyId: historyRecord.id,
      liveId: liveRecord.id,
    };
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

/**
 * FUNCTION-BASED: Ingest vehicle telemetry
 * - INSERT into history table (cold storage)
 * - UPSERT into live table (hot storage)
 */
export async function ingestVehicleTelemetry(
  payload: VehicleTelemetryPayload,
  sequelize: Sequelize,
): Promise<{ historyId: string; liveId: string }> {
  const transaction = await sequelize.transaction();

  try {
    const timestamp = new Date(payload.timestamp);

    // INSERT into history (cold storage - append-only)
    const historyRecord = await VehicleTelemetryHistory.create(
      {
        vehicle_id: payload.vehicle_id,
        ac_charge_kwh: payload.ac_charge_kwh,
        dc_charge_kwh: payload.dc_charge_kwh,
        battery_temperature_celsius: payload.battery_temperature_celsius,
        charge_efficiency_percent: payload.charge_efficiency_percent,
        timestamp,
      },
      { transaction },
    );

    // UPSERT into live (hot storage - latest state)
    const [liveRecord] = await VehicleTelemetryLive.upsert(
      {
        vehicle_id: payload.vehicle_id,
        ac_charge_kwh: payload.ac_charge_kwh,
        dc_charge_kwh: payload.dc_charge_kwh,
        battery_temperature_celsius: payload.battery_temperature_celsius,
        charge_efficiency_percent: payload.charge_efficiency_percent,
        timestamp,
      },
      {
        transaction,
        conflictFields: ['vehicle_id'], // Upsert based on vehicle_id
      },
    );

    await transaction.commit();

    return {
      historyId: historyRecord.id,
      liveId: liveRecord.id,
    };
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

/**
 * POLYMORPHIC FUNCTION: Route telemetry to appropriate handler
 */
export async function ingestTelemetry(
  payload: TelemetryPayload,
  sequelize: Sequelize,
): Promise<{ historyId: string; liveId: string }> {
  if (payload.type === TelemetryType.METER) {
    return ingestMeterTelemetry(payload, sequelize);
  } else if (payload.type === TelemetryType.VEHICLE) {
    return ingestVehicleTelemetry(payload, sequelize);
  } else {
    throw new Error(`Unknown telemetry type: ${(payload as any).type}`);
  }
}
