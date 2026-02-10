import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { InjectConnection } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import {
  ingestTelemetry,
  type TelemetryPayload,
} from './ingestion.functions';

@ApiTags('Ingestion')
@Controller('v1/ingest')
export class IngestionController {
  constructor(
    @InjectConnection() private readonly sequelize: Sequelize,
  ) {}

  @Post('telemetry')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Ingest telemetry data (meter or vehicle)',
    description:
      'Polymorphic endpoint that accepts both meter and vehicle telemetry. ' +
      'Data is stored in both hot (live state) and cold (historical) storage.',
  })
  @ApiResponse({
    status: 201,
    description: 'Telemetry successfully ingested',
    schema: {
      example: {
        success: true,
        historyId: '550e8400-e29b-41d4-a716-446655440000',
        liveId: '660e8400-e29b-41d4-a716-446655440001',
      },
    },
  })
  async ingestTelemetry(@Body() payload: TelemetryPayload) {
    const result = await ingestTelemetry(payload, this.sequelize);
    return {
      success: true,
      ...result,
    };
  }
}
