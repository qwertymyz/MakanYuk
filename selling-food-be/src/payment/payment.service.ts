import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OrderStatus, PaymentMethod, PaymentStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { SubmitPaymentProofDto } from './dto/submit-proof.dto';

const PAYMENT_INCLUDE = {
  order: {
    include: {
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
            },
          },
        },
      },
    },
  },
};

@Injectable()
export class PaymentService {
  constructor(private prisma: PrismaService) {}

  // CREATE OR UPDATE PAYMENT FOR ORDER
  async createOrUpdate(
    user: { id: number; role: string },
    data: CreatePaymentDto,
  ) {
    const order = await this.prisma.order.findUnique({
      where: { id: data.orderId },
      include: { payment: true },
    });

    if (!order) {
      throw new NotFoundException('Pesanan tidak ditemukan');
    }

    if (user.role !== 'ADMIN' && order.userId !== user.id) {
      throw new ForbiddenException('Anda tidak memiliki akses ke pesanan ini');
    }

    if (order.status === OrderStatus.CANCELLED) {
      throw new BadRequestException(
        'Pesanan yang sudah dibatalkan tidak dapat dibayar',
      );
    }

    if (order.payment?.status === PaymentStatus.PAID) {
      throw new BadRequestException('Pesanan ini sudah dibayar lunas');
    }

    const proof = data.paymentProof?.trim() || null;
    const nextStatus =
      data.method === PaymentMethod.TRANSFER && proof
        ? PaymentStatus.WAITING_VERIFICATION
        : PaymentStatus.UNPAID;

    const payment = order.payment
      ? await this.prisma.payment.update({
          where: { id: order.payment.id },
          data: {
            method: data.method,
            amount: order.totalPrice,
            paymentProof: proof ?? order.payment.paymentProof,
            status: nextStatus,
            paidAt: null,
          },
          include: PAYMENT_INCLUDE,
        })
      : await this.prisma.payment.create({
          data: {
            orderId: order.id,
            method: data.method,
            amount: order.totalPrice,
            paymentProof: proof,
            status: nextStatus,
          },
          include: PAYMENT_INCLUDE,
        });

    return {
      message: 'Data pembayaran berhasil disimpan',
      data: payment,
    };
  }

  // SUBMIT PAYMENT PROOF (CUSTOMER / OWNER)
  async submitProof(
    orderId: number,
    user: { id: number; role: string },
    data: SubmitPaymentProofDto,
  ) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { payment: true },
    });

    if (!order) {
      throw new NotFoundException('Pesanan tidak ditemukan');
    }

    if (user.role !== 'ADMIN' && order.userId !== user.id) {
      throw new ForbiddenException('Anda tidak memiliki akses ke pesanan ini');
    }

    if (order.status === OrderStatus.CANCELLED) {
      throw new BadRequestException(
        'Pesanan yang sudah dibatalkan tidak dapat diupload bukti bayar',
      );
    }

    if (order.payment?.status === PaymentStatus.PAID) {
      throw new BadRequestException('Pembayaran untuk pesanan ini sudah lunas');
    }

    const proof = data.paymentProof.trim();
    const method = data.method ?? order.payment?.method ?? PaymentMethod.TRANSFER;

    const payment = order.payment
      ? await this.prisma.payment.update({
          where: { id: order.payment.id },
          data: {
            method,
            amount: order.totalPrice,
            paymentProof: proof,
            status: PaymentStatus.WAITING_VERIFICATION,
            paidAt: null,
          },
          include: PAYMENT_INCLUDE,
        })
      : await this.prisma.payment.create({
          data: {
            orderId: order.id,
            method,
            amount: order.totalPrice,
            paymentProof: proof,
            status: PaymentStatus.WAITING_VERIFICATION,
          },
          include: PAYMENT_INCLUDE,
        });

    return {
      message: 'Bukti pembayaran berhasil dikirim, menunggu verifikasi admin',
      data: payment,
    };
  }

  // GET MY PAYMENTS
  async findMyPayments(userId: number) {
    const payments = await this.prisma.payment.findMany({
      where: {
        order: { userId },
      },
      include: PAYMENT_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });

    return {
      message: 'Berhasil mengambil riwayat pembayaran',
      data: payments,
    };
  }

  // GET ALL PAYMENTS (ADMIN)
  async findAll(status?: PaymentStatus, method?: PaymentMethod) {
    const payments = await this.prisma.payment.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(method ? { method } : {}),
      },
      include: PAYMENT_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });

    return {
      message: 'Berhasil mengambil semua data pembayaran',
      data: payments,
    };
  }

  // LAPORAN PENDAPATAN (ADMIN)
  async getRevenueReport() {
    const paidPayments = await this.prisma.payment.findMany({
      where: { status: PaymentStatus.PAID },
      select: {
        amount: true,
        method: true,
        paidAt: true,
        updatedAt: true,
      },
    });

    const waitingCount = await this.prisma.payment.count({
      where: { status: PaymentStatus.WAITING_VERIFICATION },
    });

    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    let totalRevenue = 0;
    let todayRevenue = 0;
    let monthRevenue = 0;
    const byMethod = { TRANSFER: 0, CASH: 0 };

    // Siapkan 7 hari terakhir (dari 6 hari lalu sampai hari ini)
    const dailyMap = new Map<string, number>();
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - offset,
      );
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      dailyMap.set(key, 0);
    }

    for (const p of paidPayments) {
      const effectiveDate = p.paidAt ?? p.updatedAt;
      totalRevenue += p.amount;
      byMethod[p.method] += p.amount;

      if (effectiveDate >= startOfToday) {
        todayRevenue += p.amount;
      }
      if (effectiveDate >= startOfMonth) {
        monthRevenue += p.amount;
      }

      const key = `${effectiveDate.getFullYear()}-${String(effectiveDate.getMonth() + 1).padStart(2, '0')}-${String(effectiveDate.getDate()).padStart(2, '0')}`;
      if (dailyMap.has(key)) {
        dailyMap.set(key, (dailyMap.get(key) ?? 0) + p.amount);
      }
    }

    const daily = Array.from(dailyMap.entries()).map(([date, revenue]) => ({
      date,
      revenue,
    }));

    return {
      message: 'Berhasil mengambil laporan pendapatan',
      data: {
        totalRevenue,
        todayRevenue,
        monthRevenue,
        paidCount: paidPayments.length,
        waitingCount,
        byMethod,
        daily,
      },
    };
  }

  // GET PAYMENT BY ID
  async findOne(id: number, user: { id: number; role: string }) {
    const payment = await this.prisma.payment.findUnique({
      where: { id },
      include: PAYMENT_INCLUDE,
    });

    if (!payment) {
      throw new NotFoundException('Data pembayaran tidak ditemukan');
    }

    if (user.role !== 'ADMIN' && payment.order.userId !== user.id) {
      throw new ForbiddenException(
        'Anda tidak memiliki akses ke pembayaran ini',
      );
    }

    return {
      message: 'Berhasil mengambil detail pembayaran',
      data: payment,
    };
  }

  // VERIFY PAYMENT (ADMIN: PAID / REJECTED)
  async verify(id: number, status: 'PAID' | 'REJECTED') {
    const updated = await this.prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { id },
        include: { order: true },
      });

      if (!payment) {
        throw new NotFoundException('Data pembayaran tidak ditemukan');
      }

      if (payment.order.status === OrderStatus.CANCELLED) {
        throw new BadRequestException(
          'Tidak dapat memverifikasi pembayaran untuk pesanan yang dibatalkan',
        );
      }

      if (
        status === PaymentStatus.PAID &&
        payment.order.status === OrderStatus.PENDING
      ) {
        await tx.order.update({
          where: { id: payment.orderId },
          data: { status: OrderStatus.CONFIRMED },
        });
      }

      return tx.payment.update({
        where: { id },
        data: {
          status,
          paidAt: status === PaymentStatus.PAID ? new Date() : null,
        },
        include: PAYMENT_INCLUDE,
      });
    });

    return {
      message:
        status === PaymentStatus.PAID
          ? 'Pembayaran berhasil diverifikasi (Lunas)'
          : 'Pembayaran ditolak',
      data: updated,
    };
  }
}
