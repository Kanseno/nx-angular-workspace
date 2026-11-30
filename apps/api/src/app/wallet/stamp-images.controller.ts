import { Controller, Get, NotFoundException, Param, Res } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { Response } from 'express';
import { MerchantsService } from '../merchants/merchants.service';
import { renderStampImage, stampImageVersion } from './stamp-image';

/** Public path of the stamp images (read by Google Wallet). */
export const STAMP_IMAGES_PATH = 'wallet/images';

const STAMP_FILE = /^(\d{1,3})\.png$/;

/**
 * Serves the stamp image of a merchant, `{stamps}.png`. The URL carries a version
 * that changes with the merchant, so images are cached forever.
 */
@ApiExcludeController()
@Controller(STAMP_IMAGES_PATH)
export class StampImagesController {
  private readonly cache = new Map<string, Buffer>();

  constructor(private readonly merchants: MerchantsService) {}

  @Get(':merchantId/:file')
  serve(
    @Param('merchantId') merchantId: string,
    @Param('file') file: string,
    @Res() res: Response,
  ): void {
    const match = STAMP_FILE.exec(file);
    if (!match) {
      throw new NotFoundException();
    }
    const merchant = this.merchants.getActive(merchantId);
    const stamps = Number(match[1]);
    if (stamps > merchant.stampsRequired) {
      throw new NotFoundException();
    }
    const key = `${merchant.id}:${stampImageVersion(merchant)}:${stamps}`;
    let png = this.cache.get(key);
    if (!png) {
      png = renderStampImage(merchant.colors, merchant.stampsRequired, stamps);
      this.cache.set(key, png);
    }
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(png);
  }
}
