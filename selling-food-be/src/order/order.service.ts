import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OrderStatus, OrderType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';

const ORDER_INCLUDE = {
  user: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
  orderItems: {
    include: {
      food: {
        select: {
          id: true,
          name: true,
          image: true,
          origin: true,
        },
      },
    },
  },
  payment: true,
};

@Injectable()
export class OrderService {
  constructor(private prisma: PrismaService) {}

  // CREATE ORDER
  async create(userId: number, data: CreateOrderDto) {
    const trimmedAddress = data.address?.trim();
    if (data.orderType === OrderType.DELIVERY && !trimmedAddress) {
      throw new BadRequestException(
        'Alamat wajib diisi untuk pesanan delivery',
      );
    }

    // Gabungkan item dengan foodId yang sama agar validasi stok akurat
    const mergedQuantities = new Map<number, number>();
    for (const item of data.items) {
      mergedQuantities.set(
        item.foodId,
        (mergedQuantities.get(item.foodId) ?? 0) + item.quantity,
      );
    }
    const normalizedItems = Array.from(mergedQuantities.entries()).map(
      ([foodId, quantity]) => ({ foodId, quantity }),
    );

    const order = await this.prisma.$transaction(async (tx) => {
      const foodIds = normalizedItems.map((i) => i.foodId);
      const foods = await tx.food.findMany({
        where: { id: { in: foodIds } },
      });
      const foodMap = new Map(foods.map((f) => [f.id, f]));

      let totalPrice = 0;
      const orderItemsData: {
        foodId: number;
        quantity: number;
        price: number;
        subtotal: number;
      }[] = [];

      for (const item of normalizedItems) {
        const food = foodMap.get(item.foodId);
        if (!food) {
          throw new NotFoundException(
            `Makanan dengan ID ${item.foodId} tidak ditemukan`,
          );
        }
        if (!food.isAvailable) {
          throw new BadRequestException(
            `Makanan "${food.name}" sedang tidak tersedia`,
          );
        }
        if (food.stock < item.quantity) {
          throw new BadRequestException(
            `Stok "${food.name}" tidak mencukupi (tersisa ${food.stock})`,
          );
        }

        // Update stok secara atomik agar aman dari race condition
        const updated = await tx.food.updateMany({
          where: { id: food.id, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (updated.count === 0) {
          throw new BadRequestException(
            `Stok "${food.name}" tidak mencukupi`,
          );
        }

        const subtotal = food.price * item.quantity;
        totalPrice += subtotal;
        orderItemsData.push({
          foodId: food.id,
          quantity: item.quantity,
          price: food.price,
          subtotal,
        });
      }

      return tx.order.create({
        data: {
          userId,
          orderType: data.orderType,
          address: trimmedAddress || null,
          totalPrice,
          orderItems: {
            create: orderItemsData,
          },
          ...(data.paymentMethod
            ? {
                payment: {
                  create: {
                    method: data.paymentMethod,
                    amount: totalPrice,
                  },
                },
              }
            : {}),
        },
        include: ORDER_INCLUDE,
      });
    });

    return {
      message: 'Pesanan berhasil dibuat',
      data: order,
    };
  }

  // GET ALL ORDERS (ADMIN)
  async findAll(status?: OrderStatus) {
    const orders = await this.prisma.order.findMany({
      where: status ? { status } : undefined,
      include: ORDER_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });

    return {
      message: 'Berhasil mengambil semua pesanan',
      data: orders,
    };
  }

  // GET MY ORDERS (CUSTOMER / AUTHENTICATED USER)
  async findMyOrders(userId: number) {
    const orders = await this.prisma.order.findMany({
      where: { userId },
      include: ORDER_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });

    return {
      message: 'Berhasil mengambil riwayat pesanan',
      data: orders,
    };
  }

  // GET ORDER BY ID
  async findOne(id: number, user: { id: number; role: string }) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: ORDER_INCLUDE,
    });

    if (!order) {
      throw new NotFoundException('Pesanan tidak ditemukan');
    }

    if (user.role !== 'ADMIN' && order.userId !== user.id) {
      throw new ForbiddenException('Anda tidak memiliki akses ke pesanan ini');
    }

    return {
      message: 'Berhasil mengambil detail pesanan',
      data: order,
    };
  }

  // UPDATE ORDER STATUS (ADMIN)
  async updateStatus(id: number, nextStatus: OrderStatus) {
    const updated = await this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id },
        include: { orderItems: true },
      });

      if (!order) {
        throw new NotFoundException('Pesanan tidak ditemukan');
      }

      if (order.status === OrderStatus.CANCELLED) {
        throw new BadRequestException(
          'Pesanan yang sudah dibatalkan tidak dapat diubah statusnya',
        );
      }

      if (order.status === OrderStatus.COMPLETED && nextStatus !== OrderStatus.COMPLETED) {
        throw new BadRequestException(
          'Pesanan yang sudah selesai tidak dapat diubah statusnya',
        );
      }

      // Kembalikan stok jika pesanan dibatalkan oleh admin
      if (nextStatus === OrderStatus.CANCELLED) {
        for (const item of order.orderItems) {
          await tx.food.update({
            where: { id: item.foodId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }

      return tx.order.update({
        where: { id },
        data: { status: nextStatus },
        include: ORDER_INCLUDE,
      });
    });

    return {
      message: 'Status pesanan berhasil diperbarui',
      data: updated,
    };
  }

  // CANCEL ORDER BY OWNER (hanya selama masih PENDING)
  async cancelMyOrder(id: number, userId: number) {
    const updated = await this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id },
        include: { orderItems: true },
      });

      if (!order) {
        throw new NotFoundException('Pesanan tidak ditemukan');
      }

      if (order.userId !== userId) {
        throw new ForbiddenException('Anda tidak memiliki akses ke pesanan ini');
      }

      if (order.status !== OrderStatus.PENDING) {
        throw new BadRequestException(
          'Hanya pesanan dengan status PENDING yang dapat dibatalkan',
        );
      }

      for (const item of order.orderItems) {
        await tx.food.update({
          where: { id: item.foodId },
          data: { stock: { increment: item.quantity } },
        });
      }

      return tx.order.update({
        where: { id },
        data: { status: OrderStatus.CANCELLED },
        include: ORDER_INCLUDE,
      });
    });

    return {
      message: 'Pesanan berhasil dibatalkan',
      data: updated,
    };
  }
}
