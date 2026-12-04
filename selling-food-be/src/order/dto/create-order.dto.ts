import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { OrderType, PaymentMethod } from '@prisma/client';

export class OrderItemInputDto {
  @IsInt()
  @Min(1)
  foodId!: number;

  @IsInt()
  @Min(1)
  quantity!: number;
}

export class CreateOrderDto {
  @IsEnum(OrderType)
  orderType!: OrderType;

  @ValidateIf((o: CreateOrderDto) => o.orderType === OrderType.DELIVERY)
  @IsNotEmpty({ message: 'Alamat wajib diisi untuk pesanan delivery' })
  @IsString()
  address?: string;

  @IsOptional()
  @IsEnum(PaymentMethod)
  paymentMethod?: PaymentMethod;

  @IsArray()
  @ArrayMinSize(1, { message: 'Pesanan minimal memiliki 1 item makanan' })
  @ValidateNested({ each: true })
  @Type(() => OrderItemInputDto)
  items!: OrderItemInputDto[];
}
