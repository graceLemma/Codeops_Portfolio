import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { performance } from 'node:perf_hooks';

@Controller('debug')
export class BlockController {
  @Get('block')
  block(@Query('ms') value = '1000'): { elapsedMs: number; checksum: number } {
    const durationMs = Number(value);
    if (!Number.isInteger(durationMs) || durationMs < 1 || durationMs > 5000) {
      throw new BadRequestException('ms must be a whole number between 1 and 5000');
    }

    const startedAt = performance.now();
    const deadline = startedAt + durationMs;
    let checksum = 0;
    while (performance.now() < deadline) {
      checksum = (checksum + 1) % 1_000_000;
    }

    return { elapsedMs: performance.now() - startedAt, checksum };
  }
}
