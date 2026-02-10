import {
  Table,
  Column,
  Model,
  DataType,
  Index,
  CreatedAt,
} from 'sequelize-typescript';

/**
 * COLD STORAGE: Insert-only historical vehicle telemetry
 * Optimized for time-series analytics queries
 */
@Table({
  tableName: 'vehicle_telemetry_history',
  timestamps: false,
  indexes: [
    {
      name: 'idx_vehicle_history_vehicle_time',
      fields: ['vehicle_id', 'timestamp'],
    },
    {
      name: 'idx_vehicle_history_time',
      fields: ['timestamp'],
    },
  ],
})
export class VehicleTelemetryHistory extends Model {
  @Column({
    type: DataType.UUID,
    defaultValue: DataType.UUIDV4,
    primaryKey: true,
  })
  declare id: string;

  @Index
  @Column({
    type: DataType.STRING,
    allowNull: false,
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

  @Index
  @Column({
    type: DataType.DATE,
    allowNull: false,
  })
  timestamp: Date;

  @CreatedAt
  @Column({
    type: DataType.DATE,
    defaultValue: DataType.NOW,
  })
  ingested_at: Date;
}
