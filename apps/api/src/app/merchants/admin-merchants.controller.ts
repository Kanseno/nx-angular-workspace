import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiPayloadTooLargeResponse,
  ApiTags,
  ApiUnsupportedMediaTypeResponse,
} from '@nestjs/swagger';
import { CreateMerchantDto } from './dto/create-merchant.dto';
import { MerchantDto } from './dto/merchant.dto';
import { UpdateMerchantDto } from './dto/update-merchant.dto';
import { toMerchantDto } from './merchant.mapper';
import { MAX_LOGO_BYTES } from './merchant.model';
import { MerchantsService } from './merchants.service';

/** The part of a multer in-memory file this controller reads. */
interface UploadedLogoFile {
  buffer: Buffer;
  mimetype: string;
}

/** Back-office CRUD. Local only: no guard yet, kept under `/admin` to add one later. */
@ApiTags('admin-merchants')
@Controller('admin/merchants')
export class AdminMerchantsController {
  constructor(private readonly merchants: MerchantsService) {}

  @Get()
  @ApiOperation({
    operationId: 'listMerchants',
    summary: 'All merchants, active or not, sorted by name',
  })
  @ApiOkResponse({ type: MerchantDto, isArray: true })
  list(): MerchantDto[] {
    return this.merchants.list().map(toMerchantDto);
  }

  @Post()
  @ApiOperation({
    operationId: 'createMerchant',
    summary: 'Create an inactive merchant with default reward and colors',
  })
  @ApiCreatedResponse({ type: MerchantDto })
  @ApiBadRequestResponse()
  create(@Body() body: CreateMerchantDto): MerchantDto {
    return toMerchantDto(this.merchants.create(body));
  }

  @Get(':id')
  @ApiOperation({ operationId: 'getMerchant', summary: 'One merchant' })
  @ApiOkResponse({ type: MerchantDto })
  @ApiNotFoundResponse()
  get(@Param('id') id: string): MerchantDto {
    return toMerchantDto(this.merchants.get(id));
  }

  @Patch(':id')
  @ApiOperation({
    operationId: 'updateMerchant',
    summary: 'Change the name, template or active flag',
  })
  @ApiOkResponse({ type: MerchantDto })
  @ApiBadRequestResponse()
  @ApiNotFoundResponse()
  update(
    @Param('id') id: string,
    @Body() body: UpdateMerchantDto,
  ): MerchantDto {
    return toMerchantDto(this.merchants.update(id, body));
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({
    operationId: 'deleteMerchant',
    summary: 'Delete a merchant and its logo',
  })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  remove(@Param('id') id: string): void {
    this.merchants.remove(id);
  }

  @Put(':id/logo')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: MAX_LOGO_BYTES } }),
  )
  @ApiOperation({
    operationId: 'uploadMerchantLogo',
    summary: 'Replace the logo (PNG, JPEG or WebP, 1 MB max)',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @ApiOkResponse({ type: MerchantDto })
  @ApiBadRequestResponse()
  @ApiNotFoundResponse()
  @ApiPayloadTooLargeResponse()
  @ApiUnsupportedMediaTypeResponse()
  uploadLogo(
    @Param('id') id: string,
    @UploadedFile() file: UploadedLogoFile | undefined,
  ): MerchantDto {
    if (!file) {
      throw new BadRequestException('Missing "file" field');
    }
    return toMerchantDto(
      this.merchants.setLogo(id, {
        buffer: file.buffer,
        mimetype: file.mimetype,
      }),
    );
  }

  @Delete(':id/logo')
  @ApiOperation({
    operationId: 'deleteMerchantLogo',
    summary: 'Remove the logo',
  })
  @ApiOkResponse({ type: MerchantDto })
  @ApiNotFoundResponse()
  removeLogo(@Param('id') id: string): MerchantDto {
    return toMerchantDto(this.merchants.removeLogo(id));
  }
}
