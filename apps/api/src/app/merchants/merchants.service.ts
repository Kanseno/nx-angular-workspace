import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { copyFileSync, existsSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  DEFAULT_COLORS,
  DEFAULT_REWARD_NAME,
  DEFAULT_STAMPS_REQUIRED,
  SEED_MERCHANTS,
} from './merchant-defaults';
import {
  CreateMerchantInput,
  LOGO_EXTENSIONS,
  MAX_LOGO_BYTES,
  MAX_NAME_LENGTH,
  MerchantRecord,
  UpdateMerchantInput,
  UploadedLogo,
} from './merchant.model';
import { MerchantsRepository } from './merchants.repository';
import { MERCHANT_LOGOS_DIR, SEED_LOGOS_DIR } from './merchants.tokens';
import { slugify, uniqueSlug } from './slugify';

const collator = new Intl.Collator('fr');

/** Merchants business rules: ids, defaults, logo files on disk. */
@Injectable()
export class MerchantsService {
  constructor(
    private readonly repository: MerchantsRepository,
    @Inject(MERCHANT_LOGOS_DIR) private readonly logosDir: string,
    @Inject(SEED_LOGOS_DIR) private readonly seedLogosDir: string | null,
  ) {
    this.seedIfEmpty();
  }

  /** All merchants, active or not, sorted by name. */
  list(): MerchantRecord[] {
    return this.repository
      .findAll()
      .sort((a, b) => collator.compare(a.name, b.name));
  }

  /** Active merchants only, sorted by name. */
  listActive(): MerchantRecord[] {
    return this.list().filter((merchant) => merchant.active);
  }

  get(id: string): MerchantRecord {
    const merchant = this.repository.findById(id);
    if (!merchant) {
      throw new NotFoundException(`Merchant "${id}" not found`);
    }
    return merchant;
  }

  /** Like `get`, but an inactive merchant is indistinguishable from a missing one. */
  getActive(id: string): MerchantRecord {
    const merchant = this.repository.findById(id);
    if (!merchant?.active) {
      throw new NotFoundException(`Merchant "${id}" not found`);
    }
    return merchant;
  }

  create(input: CreateMerchantInput): MerchantRecord {
    const name = this.validName(input.name);
    const now = new Date().toISOString();
    const merchant: MerchantRecord = {
      id: uniqueSlug(slugify(name), (id) => this.repository.exists(id)),
      name,
      template: input.template,
      active: false,
      logoFile: null,
      rewardName: DEFAULT_REWARD_NAME,
      stampsRequired: DEFAULT_STAMPS_REQUIRED,
      colors: { ...DEFAULT_COLORS },
      createdAt: now,
      updatedAt: now,
    };
    this.repository.insert(merchant);
    return merchant;
  }

  update(id: string, input: UpdateMerchantInput): MerchantRecord {
    const current = this.get(id);
    const next: MerchantRecord = {
      ...current,
      ...(input.name !== undefined && { name: this.validName(input.name) }),
      ...(input.template !== undefined && { template: input.template }),
      ...(input.active !== undefined && { active: input.active }),
      updatedAt: new Date().toISOString(),
    };
    this.repository.update(next);
    return next;
  }

  remove(id: string): void {
    const merchant = this.get(id);
    this.repository.delete(id);
    this.deleteLogoFile(merchant.logoFile);
  }

  /** Stores a new logo under a new name (busts caches) and deletes the previous file. */
  setLogo(id: string, logo: UploadedLogo): MerchantRecord {
    const merchant = this.get(id);
    const extension = LOGO_EXTENSIONS[logo.mimetype];
    if (!extension) {
      throw new UnsupportedMediaTypeException(
        'Logo must be a PNG, JPEG or WebP image',
      );
    }
    if (logo.buffer.length > MAX_LOGO_BYTES) {
      throw new PayloadTooLargeException('Logo must not exceed 1 MB');
    }
    const logoFile = this.newLogoName(id, extension);
    writeFileSync(join(this.logosDir, logoFile), logo.buffer);
    return this.replaceLogo(merchant, logoFile);
  }

  removeLogo(id: string): MerchantRecord {
    return this.replaceLogo(this.get(id), null);
  }

  /** Absolute path of a stored logo. */
  logoPath(file: string): string {
    return join(this.logosDir, file);
  }

  private replaceLogo(
    merchant: MerchantRecord,
    logoFile: string | null,
  ): MerchantRecord {
    const next: MerchantRecord = {
      ...merchant,
      logoFile,
      updatedAt: new Date().toISOString(),
    };
    this.repository.update(next);
    this.deleteLogoFile(merchant.logoFile);
    return next;
  }

  private deleteLogoFile(file: string | null): void {
    if (file) {
      rmSync(this.logoPath(file), { force: true });
    }
  }

  private newLogoName(id: string, extension: string): string {
    return `${id}-${randomBytes(3).toString('hex')}.${extension}`;
  }

  private validName(name: string): string {
    const trimmed = name.trim();
    if (trimmed.length < 1 || trimmed.length > MAX_NAME_LENGTH) {
      throw new BadRequestException(
        `Name must be 1 to ${MAX_NAME_LENGTH} characters`,
      );
    }
    return trimmed;
  }

  private seedIfEmpty(): void {
    if (this.repository.count() > 0) {
      return;
    }
    const now = new Date().toISOString();
    for (const seed of SEED_MERCHANTS) {
      this.repository.insert({
        id: seed.id,
        name: seed.name,
        template: seed.template,
        active: true,
        logoFile: this.copySeedLogo(seed.id, seed.seedLogo),
        rewardName: seed.rewardName,
        stampsRequired: seed.stampsRequired,
        colors: seed.colors,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  private copySeedLogo(id: string, seedLogo: string): string | null {
    const source = this.seedLogosDir && join(this.seedLogosDir, seedLogo);
    if (!source || !existsSync(source)) {
      return null;
    }
    const logoFile = this.newLogoName(id, 'png');
    copyFileSync(source, join(this.logosDir, logoFile));
    return logoFile;
  }
}
