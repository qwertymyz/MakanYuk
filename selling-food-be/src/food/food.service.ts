import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateFoodDto } from './dto/create-food.dto';
import { UpdateFoodDto } from './dto/update-food.dto';

@Injectable()
export class FoodService {
  constructor(private prisma: PrismaService) {}

  // CREATE FOOD
  async create(data: CreateFoodDto) {
    const category = await this.prisma.category.findUnique({
      where: { id: data.categoryId },
    });

    if (!category) {
      throw new NotFoundException('Kategori tidak ditemukan');
    }

    const food = await this.prisma.food.create({
      data: {
        ...data,
        image: data.image?.trim() || null,
        origin: data.origin?.trim() || undefined,
      },
      include: { category: { select: { id: true, name: true } } },
    });

    return {
      message: 'Makanan berhasil ditambahkan',
      data: food,
    };
  }

  // GET ALL FOODS
  async findAll(categoryId?: number, available?: boolean) {
    const foods = await this.prisma.food.findMany({
      where: {
        ...(categoryId !== undefined ? { categoryId } : {}),
        ...(available !== undefined ? { isAvailable: available } : {}),
      },
      include: {
        category: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      message: 'Berhasil mengambil semua makanan',
      data: foods,
    };
  }

  // GET FOOD BY ID
  async findOne(id: number) {
    const food = await this.prisma.food.findUnique({
      where: { id },
      include: {
        category: { select: { id: true, name: true } },
      },
    });

    if (!food) {
      throw new NotFoundException('Makanan tidak ditemukan');
    }

    return {
      message: 'Berhasil mengambil data makanan',
      data: food,
    };
  }

  // UPDATE FOOD
  async update(id: number, data: UpdateFoodDto) {
    const food = await this.prisma.food.findUnique({ where: { id } });

    if (!food) {
      throw new NotFoundException('Makanan tidak ditemukan');
    }

    if (data.categoryId) {
      const category = await this.prisma.category.findUnique({
        where: { id: data.categoryId },
      });

      if (!category) {
        throw new NotFoundException('Kategori tidak ditemukan');
      }
    }

    const updated = await this.prisma.food.update({
      where: { id },
      data: {
        ...data,
        ...(data.image !== undefined
          ? { image: data.image.trim() || null }
          : {}),
        ...(data.origin !== undefined
          ? { origin: data.origin.trim() || 'Malang' }
          : {}),
      },
      include: { category: { select: { id: true, name: true } } },
    });

    return {
      message: 'Makanan berhasil diperbarui',
      data: updated,
    };
  }

  // DELETE FOOD
  async remove(id: number) {
    const food = await this.prisma.food.findUnique({
      where: { id },
      include: { _count: { select: { orderItems: true } } },
    });

    if (!food) {
      throw new NotFoundException('Makanan tidak ditemukan');
    }

    if (food._count.orderItems > 0) {
      throw new ConflictException(
        'Makanan tidak bisa dihapus karena sudah memiliki riwayat pesanan',
      );
    }

    await this.prisma.food.delete({ where: { id } });

    return {
      message: 'Makanan berhasil dihapus',
    };
  }

  // TOGGLE AVAILABILITY
  async toggleAvailability(id: number) {
    const food = await this.prisma.food.findUnique({ where: { id } });

    if (!food) {
      throw new NotFoundException('Makanan tidak ditemukan');
    }

    const updated = await this.prisma.food.update({
      where: { id },
      data: { isAvailable: !food.isAvailable },
      select: { id: true, name: true, isAvailable: true },
    });

    return {
      message: `Makanan ${updated.isAvailable ? 'diaktifkan' : 'dinonaktifkan'}`,
      data: updated,
    };
  }
}
