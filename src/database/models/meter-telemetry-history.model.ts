import {
  Table,
  Column,
  Model,
  DataType,
  Index,
  CreatedAt,
} from 'sequelize-typescript';

/**
 * COLD STORAGE: Insert-only historical meter telemetry
 * Optimized for time-series queries with composite indexes
 */
@Table({
  tableName: 'meter_telemetry_history',
  timestamps: false,
  indexes: [
    {
      name: 'idx_meter_history_meter_time',
      fields: ['meter_id', 'timestamp'],
    },
    {
      name: 'idx_meter_history_time',
      fields: ['timestamp'],
    },
  ],
})
export class MeterTelemetryHistory extends Model {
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
  meter_id: string;

  @Column({
    type: DataType.FLOAT,
    allowNull: false,
  })
  ac_consumption_kwh: number;

  @Column({
    type: DataType.FLOAT,
    allowNull: false,
  })
  dc_consumption_kwh: number;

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
