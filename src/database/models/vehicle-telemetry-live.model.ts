import {
  Table,
  Column,
  Model,
  DataType,
  Index,
  UpdatedAt,
} from 'sequelize-typescript';

/**
 * HOT STORAGE: Latest vehicle state (UPSERT on vehicle_id)
 * Provides real-time access to current vehicle status
 */
@Table({
  tableName: 'vehicle_telemetry_live',
  timestamps: false,
  indexes: [
    {
      name: 'idx_vehicle_live_vehicle_id',
      unique: true,
      fields: ['vehicle_id'],
    },
  ],
})
export class VehicleTelemetryLive extends Model {
  @Column({
    type: DataType.UUID,
    defaultValue: DataType.UUIDV4,
    primaryKey: true,
  })
  declare id: string;

  @Index({ unique: true })
  @Column({
    type: DataType.STRING,
    allowNull: false,
    unique: true,
  })
  vehicle_id: string;

  @Column({
    type: DataType.FLOAT,
    allowNull: false,
  })
  ac_charge_kwh: number;

  @Column({
    type: DataType.FLOAT,
    allowNull: false,
  })
  dc_charge_kwh: number;

  @Column({
    type: DataType.FLOAT,
    allowNull: false,
  })
  battery_temperature_celsius: number;

  @Column({
    type: DataType.FLOAT,
    allowNull: false,
  })
  charge_efficiency_percent: number;

  @Column({
    type: DataType.DATE,
    allowNull: false,
  })
  timestamp: Date;

  @UpdatedAt
  @Column({
    type: DataType.DATE,
    defaultValue: DataType.NOW,
  })
  updated_at: Date;
}
