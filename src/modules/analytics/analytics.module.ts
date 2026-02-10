import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { AnalyticsController } from './analytics.controller';
import { VehicleTelemetryHistory, VehicleTelemetryLive } from '../../database/models';

@Module({
  imports: [
    SequelizeModule.forFeature([
      VehicleTelemetryHistory,
      VehicleTelemetryLive,
    ]),
  ],
  controllers: [AnalyticsController],
  providers: [], // No services - using pure functions!
})
export class AnalyticsModule {}
