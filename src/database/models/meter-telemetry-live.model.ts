import {
  Table,
  Column,
  Model,
  DataType,
  Index,
  UpdatedAt,
} from 'sequelize-typescript';

/**
 * HOT STORAGE: Latest meter state (UPSERT on meter_id)
 * Provides real-time access to current meter readings
 */
@Table({
  tableName: 'meter_telemetry_live',
  timestamps: false,
  indexes: [
    {
      name: 'idx_meter_live_meter_id',
      unique: true,
      fields: ['meter_id'],
    },
  ],
})
export class MeterTelemetryLive extends Model {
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
