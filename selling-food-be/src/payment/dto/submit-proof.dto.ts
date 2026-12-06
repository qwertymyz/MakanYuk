import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaymentMethod } from '@prisma/client';

export class SubmitPaymentProofDto {
  @IsNotEmpty({ message: 'Bukti pembayaran wajib diisi' })
  @IsString()
  @MaxLength(191)
  paymentProof!: string;

  @IsOptional()
  @IsEnum(PaymentMethod)
  method?: PaymentMethod;
}
