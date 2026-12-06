import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseEnumPipe,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import { PaymentMethod, PaymentStatus } from '@prisma/client';
import { mkdirSync } from 'fs';
import { diskStorage } from 'multer';
import { extname, join } from 'path';

import { Roles } from '../auth/decorators/roles.decorators';
import { RolesGuard } from '../auth/guard/roles.guard';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { SubmitPaymentProofDto } from './dto/submit-proof.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import { PaymentService } from './payment.service';

interface AuthRequest {
  user: {
    id: number;
    email: string;
    role: string;
  };
}

const UPLOAD_DIR = join(process.cwd(), 'uploads', 'payments');

@Controller('payments')
@UseGuards(AuthGuard('jwt'))
export class PaymentController {
  constructor(private paymentService: PaymentService) {}

  // UPLOAD FILE BUKTI PEMBAYARAN
  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (_req, _file, cb) => {
          mkdirSync(UPLOAD_DIR, { recursive: true });
          cb(null, UPLOAD_DIR);
        },
        filename: (_req, file, cb) => {
          const ext = extname(file.originalname || '').toLowerCase() || '.png';
          const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
          cb(null, `proof-${unique}${ext}`);
        },
      }),
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        if (!file.mimetype.match(/^image\/(jpeg|jpg|png|webp)$/)) {
          cb(
            new BadRequestException(
              'Format file harus berupa gambar (JPG, PNG, atau WEBP)',
            ),
            false,
          );
          return;
        }
        cb(null, true);
      },
    }),
  )
  uploadProof(@UploadedFile() file?: { filename: string }) {
    if (!file) {
      throw new BadRequestException('File bukti pembayaran wajib diunggah');
    }
    return {
      message: 'Bukti pembayaran berhasil diupload',
      data: {
        url: `/uploads/payments/${file.filename}`,
      },
    };
  }

  // CREATE OR UPDATE PAYMENT - AUTHENTICATED USER
  @Post()
  createOrUpdate(@Req() req: AuthRequest, @Body() data: CreatePaymentDto) {
    return this.paymentService.createOrUpdate(req.user, data);
  }

  // SUBMIT PAYMENT PROOF BY ORDER ID
  @Patch('order/:orderId/proof')
  submitProof(
    @Param('orderId', ParseIntPipe) orderId: number,
    @Req() req: AuthRequest,
    @Body() data: SubmitPaymentProofDto,
  ) {
    return this.paymentService.submitProof(orderId, req.user, data);
  }

  // GET MY PAYMENTS
  @Get('my')
  findMyPayments(@Req() req: AuthRequest) {
    return this.paymentService.findMyPayments(req.user.id);
  }

  // GET ALL PAYMENTS - ADMIN ONLY
  @Get()
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  findAll(
    @Query('status', new ParseEnumPipe(PaymentStatus, { optional: true }))
    status?: PaymentStatus,
    @Query('method', new ParseEnumPipe(PaymentMethod, { optional: true }))
    method?: PaymentMethod,
  ) {
    return this.paymentService.findAll(status, method);
  }

  // LAPORAN PENDAPATAN - ADMIN ONLY
  @Get('report')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  getRevenueReport() {
    return this.paymentService.getRevenueReport();
  }

  // GET PAYMENT BY ID - OWNER OR ADMIN
  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthRequest,
  ) {
    return this.paymentService.findOne(id, req.user);
  }

  // VERIFY PAYMENT - ADMIN ONLY
  @Patch(':id/verify')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  verify(
    @Param('id', ParseIntPipe) id: number,
    @Body() data: VerifyPaymentDto,
  ) {
    return this.paymentService.verify(id, data.status);
  }
}
