import { IsIn } from 'class-validator';
import { PaymentStatus } from '@prisma/client';

export class VerifyPaymentDto {
  @IsIn([PaymentStatus.PAID, PaymentStatus.REJECTED], {
    message: 'Status verifikasi hanya boleh PAID atau REJECTED',
  })
  status!: 'PAID' | 'REJECTED';
}
