import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoryService {
  constructor(private prisma: PrismaService) {}

  // CREATE CATEGORY
  async create(data: CreateCategoryDto) {
    const existing = await this.prisma.category.findUnique({
      where: { name: data.name },
    });

    if (existing) {
      throw new ConflictException('Nama kategori sudah ada');
    }

    const category = await this.prisma.category.create({ data });

    return {
      message: 'Kategori berhasil dibuat',
      data: category,
    };
  }

  // GET ALL CATEGORIES
  async findAll() {
    const categories = await this.prisma.category.findMany({
      include: {
        _count: { select: { foods: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      message: 'Berhasil mengambil semua kategori',
      data: categories,
    };
  }

  // GET CATEGORY BY ID
  async findOne(id: number) {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: {
        foods: {
          where: { isAvailable: true },
          select: {
            id: true,
            name: true,
            price: true,
            stock: true,
            image: true,
            isAvailable: true,
          },
        },
      },
    });

    if (!category) {
      throw new NotFoundException('Kategori tidak ditemukan');
    }

    return {
      message: 'Berhasil mengambil kategori',
      data: category,
    };
  }

  // UPDATE CATEGORY
  async update(id: number, data: UpdateCategoryDto) {
    const category = await this.prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException('Kategori tidak ditemukan');
    }

    if (data.name && data.name !== category.name) {
      const existing = await this.prisma.category.findUnique({
        where: { name: data.name },
      });

      if (existing) {
        throw new ConflictException('Nama kategori sudah digunakan');
      }
    }

    const updated = await this.prisma.category.update({
      where: { id },
      data,
    });

    return {
      message: 'Kategori berhasil diperbarui',
      data: updated,
    };
  }

  // DELETE CATEGORY
  async remove(id: number) {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { foods: true } } },
    });

    if (!category) {
      throw new NotFoundException('Kategori tidak ditemukan');
    }

    if (category._count.foods > 0) {
      throw new ConflictException(
        `Kategori tidak bisa dihapus karena masih memiliki ${category._count.foods} makanan`,
      );
    }

    await this.prisma.category.delete({ where: { id } });

    return {
      message: 'Kategori berhasil dihapus',
    };
  }
}
