import { ApiProperty } from '@nestjs/swagger';

export class HealthDto {
  @ApiProperty({ enum: ['ok'], enumName: 'HealthStatus' })
  readonly status!: 'ok';

  @ApiProperty({ description: 'Process uptime in seconds' })
  readonly uptime!: number;
}
