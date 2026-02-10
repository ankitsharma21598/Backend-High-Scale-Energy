import {
  Controller,
  Get,
  Param,
  HttpCode,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { getVehiclePerformance24h } from './analytics.functions';

@ApiTags('Analytics')
@Controller('v1/analytics')
export class AnalyticsController {
  constructor(
    @InjectConnection() private readonly sequelize: Sequelize,
  ) {}

  @Get('performance/:vehicleId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get 24-hour vehicle performance summary',
    description:
      'Returns aggregated vehicle performance metrics for the last 24 hours. ' +
      'Includes AC vs DC charging breakdown, efficiency, and battery temperature.',
  })
  @ApiParam({
    name: 'vehicleId',
    description: 'Unique vehicle identifier',
    example: 'VEH-001',
  })
  @ApiResponse({
    status: 200,
    description: 'Performance summary retrieved successfully',
    schema: {
      example: {
        vehicle_id: 'VEH-001',
        period_start: '2026-02-09T16:00:35.000Z',
        period_end: '2026-02-10T16:00:35.000Z',
        total_ac_charge_kwh: 45.6,
        total_dc_charge_kwh: 78.3,
        ac_percentage: 36.81,
        dc_percentage: 63.19,
        avg_charge_efficiency_percent: 94.5,
        avg_battery_temperature_celsius: 32.1,
        data_points: 144,
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'No data found for vehicle in the last 24 hours',
  })
  async getVehiclePerformance(@Param('vehicleId') vehicleId: string) {
    const summary = await getVehiclePerformance24h(vehicleId, this.sequelize);

    if (!summary) {
      throw new NotFoundException(
        `No performance data found for vehicle ${vehicleId} in the last 24 hours`,
      );
    }

    return summary;
  }
}
