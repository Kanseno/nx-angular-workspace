import { Controller, Get, NotFoundException, Param, Res } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { Response } from 'express';
import { existsSync } from 'node:fs';
import { MERCHANT_LOGOS_PATH } from './merchant.mapper';
import { MerchantsService } from './merchants.service';

/** Only names the service generates: no path traversal, no other files. */
const LOGO_FILE = /^[a-z0-9-]+\.(png|jpg|webp)$/;

/** Serves uploaded logos. Names change on every upload, so they are cached forever. */
@ApiExcludeController()
@Controller(MERCHANT_LOGOS_PATH)
export class MerchantLogosController {
  constructor(private readonly merchants: MerchantsService) {}

  @Get(':file')
  serve(@Param('file') file: string, @Res() res: Response): void {
    const path = this.merchants.logoPath(file);
    if (!LOGO_FILE.test(file) || !existsSync(path)) {
      throw new NotFoundException();
    }
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(path);
  }
}
