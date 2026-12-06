# MakanYuk — Aplikasi Pemesanan Makanan

Monorepo berisi backend (**NestJS + Prisma + MySQL**) dan frontend (**Next.js + Tailwind CSS**).

## Struktur Folder

- `selling-food-be/` — Backend API (NestJS, Prisma, MySQL, JWT Auth, Category, Food, Order, Payment)
- `selling-food-fe/` — Frontend Web App (Next.js App Router)

## Cara Menjalankan

### 1. Backend (`selling-food-be`)
```bash
cd selling-food-be
npm install
cp .env.example .env   # sesuaikan DATABASE_URL & JWT_SECRET
npx prisma migrate dev
npx prisma db seed     # isi akun admin/customer & contoh kategori/menu
npm run start:dev
```
Backend berjalan di `http://localhost:3000`.  
Postman collection tersedia di `selling-food-be/selling-food.postman_collection.json`.

**Akun bawaan dari `prisma db seed`:**
- **Admin:** `admin@gmail.com` / `admin123`
- **Customer:** `customer@gmail.com` / `customer123`

### 2. Frontend (`selling-food-fe`)
```bash
cd selling-food-fe
npm install
# buat .env.local berisi: NEXT_PUBLIC_API_URL=http://localhost:3000
npm run dev
```
Frontend berjalan otomatis di `http://localhost:3001`.
