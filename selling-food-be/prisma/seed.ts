import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const adminPassword = await bcrypt.hash('admin123', 10);
  const customerPassword = await bcrypt.hash('customer123', 10);

  await prisma.user.upsert({
    where: { email: 'admin@gmail.com' },
    update: {},
    create: {
      name: 'Admin MakanYuk',
      email: 'admin@gmail.com',
      password: adminPassword,
      role: Role.ADMIN,
    },
  });

  await prisma.user.upsert({
    where: { email: 'customer@gmail.com' },
    update: {},
    create: {
      name: 'Customer MakanYuk',
      email: 'customer@gmail.com',
      password: customerPassword,
      role: Role.CUSTOMER,
    },
  });

  const categoriesData = [
    { name: 'Makanan Berat', description: 'Nasi, mie, bakso, dan hidangan utama' },
    { name: 'Minuman', description: 'Berbagai minuman segar dingin dan hangat' },
    { name: 'Camilan', description: 'Snack ringan pendamping makan' },
  ];

  const categoryMap = new Map<string, number>();
  for (const cat of categoriesData) {
    const record = await prisma.category.upsert({
      where: { name: cat.name },
      update: {},
      create: cat,
    });
    categoryMap.set(cat.name, record.id);
  }

  const foodsData = [
    {
      name: 'Nasi Goreng Spesial',
      description: 'Nasi goreng dengan telur, ayam suwir, dan sayuran segar',
      price: 15000,
      stock: 50,
      origin: 'Malang',
      categoryName: 'Makanan Berat',
    },
    {
      name: 'Bakso Malang Komplit',
      description: 'Bakso daging sapi dengan tahu, siomay, dan pangsit goreng',
      price: 18000,
      stock: 35,
      origin: 'Malang',
      categoryName: 'Makanan Berat',
    },
    {
      name: 'Es Teh Manis',
      description: 'Teh melati pilihan disajikan dingin menyegarkan',
      price: 4000,
      stock: 100,
      origin: 'Malang',
      categoryName: 'Minuman',
    },
    {
      name: 'Es Jeruk Segar',
      description: 'Perasan jeruk manis asli tanpa pemanis buatan',
      price: 6000,
      stock: 80,
      origin: 'Malang',
      categoryName: 'Minuman',
    },
    {
      name: 'Kentang Goreng Crispy',
      description: 'Kentang goreng renyah disajikan dengan saus sambal dan tomat',
      price: 10000,
      stock: 40,
      origin: 'Malang',
      categoryName: 'Camilan',
    },
  ];

  for (const item of foodsData) {
    const categoryId = categoryMap.get(item.categoryName);
    if (!categoryId) continue;

    const existing = await prisma.food.findFirst({
      where: { name: item.name, categoryId },
    });

    if (!existing) {
      await prisma.food.create({
        data: {
          name: item.name,
          description: item.description,
          price: item.price,
          stock: item.stock,
          origin: item.origin,
          categoryId,
          isAvailable: true,
        },
      });
    }
  }

  console.log('Seed MakanYuk berhasil dijalankan!');
}

main()
  .catch((e) => {
    console.error('Seed gagal:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
