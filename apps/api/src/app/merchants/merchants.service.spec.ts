import {
  NotFoundException,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { MAX_LOGO_BYTES } from './merchant.model';
import { MerchantsRepository } from './merchants.repository';
import { MerchantsService } from './merchants.service';
import { slugify } from './slugify';

const SEED_LOGOS_DIR = join(import.meta.dirname, '../../assets/seed-logos');
const png = { buffer: Buffer.from('png'), mimetype: 'image/png' };

describe('slugify', () => {
  it('lowercases, strips accents and joins words with dashes', () => {
    expect(slugify('  Le Fournil d’Élise ! ')).toBe('le-fournil-d-elise');
  });

  it('falls back to "restaurant" when nothing is left', () => {
    expect(slugify('!!!')).toBe('restaurant');
  });
});

describe('MerchantsService', () => {
  let logosDir: string;
  let db: DatabaseSync;
  let service: MerchantsService;

  function createService(seedLogosDir: string | null = null): MerchantsService {
    return new MerchantsService(
      new MerchantsRepository(db),
      logosDir,
      seedLogosDir,
    );
  }

  beforeEach(() => {
    logosDir = mkdtempSync(join(tmpdir(), 'merchants-logos-'));
    db = new DatabaseSync(':memory:');
    service = createService();
  });

  afterEach(() => {
    db.close();
    rmSync(logosDir, { recursive: true, force: true });
  });

  describe('seeding', () => {
    it('inserts the former mock merchants, active, sorted by name', () => {
      const merchants = service.list();

      expect(merchants.map((m) => m.id)).toEqual([
        'lumiere',
        'fournil',
        'pizzapero',
      ]);
      expect(merchants.every((m) => m.active)).toBe(true);
      expect(merchants.map((m) => m.template)).toEqual([
        'premium',
        'artisanale',
        'artisanale',
      ]);
    });

    it('starts without logos when no seed logo directory is given', () => {
      expect(service.list().every((m) => m.logoFile === null)).toBe(true);
    });

    it('copies the seed PNG logos into the logos directory', () => {
      db.exec('DELETE FROM merchants');
      const seeded = createService(SEED_LOGOS_DIR);

      const files = seeded.list().map((m) => m.logoFile);
      expect(files.every((f) => f?.endsWith('.png'))).toBe(true);
      expect(readdirSync(logosDir).sort()).toEqual((files as string[]).sort());
    });

    it('does not seed again when the table has rows', () => {
      service.remove('lumiere');
      expect(createService().list()).toHaveLength(2);
    });
  });

  describe('create', () => {
    it('derives the id from the name and applies the defaults', () => {
      const merchant = service.create({
        name: '  Café Lumière ',
        template: 'premium',
      });

      expect(merchant).toMatchObject({
        id: 'cafe-lumiere',
        name: 'Café Lumière',
        active: false,
        logoFile: null,
        rewardName: 'Une récompense offerte',
        stampsRequired: 10,
      });
      expect(merchant.colors.primary).toBe('#9a3f12');
      expect(service.get('cafe-lumiere')).toEqual(merchant);
    });

    it('suffixes the id of a homonym', () => {
      service.create({ name: 'Café Lumière', template: 'premium' });
      const second = service.create({
        name: 'Café Lumière',
        template: 'premium',
      });
      const third = service.create({
        name: 'Café Lumière',
        template: 'premium',
      });

      expect(second.id).toBe('cafe-lumiere-2');
      expect(third.id).toBe('cafe-lumiere-3');
    });

    it('rejects a blank or too long name', () => {
      expect(() =>
        service.create({ name: '   ', template: 'premium' }),
      ).toThrow(/1 to 80/);
      expect(() =>
        service.create({ name: 'x'.repeat(81), template: 'premium' }),
      ).toThrow(/1 to 80/);
    });
  });

  describe('update', () => {
    it('changes only the given fields and keeps the id', () => {
      const created = service.create({
        name: 'Chez Margot',
        template: 'premium',
      });

      const updated = service.update(created.id, {
        name: 'Chez Margot et Paul',
        active: true,
      });

      expect(updated).toMatchObject({
        id: 'chez-margot',
        name: 'Chez Margot et Paul',
        template: 'premium',
        active: true,
      });
      expect(service.get('chez-margot').active).toBe(true);
    });

    it('throws NotFoundException for an unknown id', () => {
      expect(() => service.update('nope', { active: true })).toThrow(
        NotFoundException,
      );
    });
  });

  describe('getActive', () => {
    it('returns an active merchant', () => {
      expect(service.getActive('fournil').name).toBe('Le Fournil d’Élise');
    });

    it('throws NotFoundException for an inactive merchant', () => {
      const { id } = service.create({
        name: 'Chez Margot',
        template: 'premium',
      });
      expect(() => service.getActive(id)).toThrow(NotFoundException);
    });

    it('throws NotFoundException for an unknown merchant', () => {
      expect(() => service.getActive('nope')).toThrow(NotFoundException);
    });
  });

  it('listActive leaves inactive merchants out', () => {
    service.create({ name: 'Chez Margot', template: 'premium' });
    service.update('lumiere', { active: false });

    expect(service.listActive().map((m) => m.id)).toEqual([
      'fournil',
      'pizzapero',
    ]);
  });

  describe('logos', () => {
    it('stores the logo under a new name and deletes the previous file', () => {
      const first = service.setLogo('fournil', png);
      expect(first.logoFile).toMatch(/^fournil-[0-9a-f]{6}\.png$/);
      expect(existsSync(service.logoPath(first.logoFile as string))).toBe(true);

      const second = service.setLogo('fournil', {
        buffer: Buffer.from('webp'),
        mimetype: 'image/webp',
      });

      expect(second.logoFile).toMatch(/^fournil-[0-9a-f]{6}\.webp$/);
      expect(second.logoFile).not.toBe(first.logoFile);
      expect(existsSync(service.logoPath(first.logoFile as string))).toBe(
        false,
      );
      expect(service.get('fournil').logoFile).toBe(second.logoFile);
    });

    it('removeLogo clears the logo and deletes the file', () => {
      const { logoFile } = service.setLogo('fournil', png);

      expect(service.removeLogo('fournil').logoFile).toBeNull();
      expect(existsSync(service.logoPath(logoFile as string))).toBe(false);
    });

    it('remove deletes the merchant and its logo file', () => {
      const { logoFile } = service.setLogo('fournil', png);

      service.remove('fournil');

      expect(() => service.get('fournil')).toThrow(NotFoundException);
      expect(existsSync(service.logoPath(logoFile as string))).toBe(false);
    });

    it('rejects an SVG with 415', () => {
      expect(() =>
        service.setLogo('fournil', {
          buffer: Buffer.from('<svg/>'),
          mimetype: 'image/svg+xml',
        }),
      ).toThrow(UnsupportedMediaTypeException);
    });

    it('rejects a file over 1 MB with 413', () => {
      expect(() =>
        service.setLogo('fournil', {
          buffer: Buffer.alloc(MAX_LOGO_BYTES + 1),
          mimetype: 'image/png',
        }),
      ).toThrow(PayloadTooLargeException);
      expect(readdirSync(logosDir)).toEqual([]);
    });
  });
});
