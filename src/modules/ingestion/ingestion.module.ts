import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { IngestionController } from './ingestion.controller';
import {
  MeterTelemetryHistory,
  MeterTelemetryLive,
  VehicleTelemetryHistory,
  VehicleTelemetryLive,
} from '../../database/models';

@Module({
  imports: [
    SequelizeModule.forFeature([
      MeterTelemetryHistory,
      MeterTelemetryLive,
      VehicleTelemetryHistory,
      VehicleTelemetryLive,
    ]),
  ],
  controllers: [IngestionController],
  providers: [], // No services - using pure functions!
})
export class IngestionModule {}
