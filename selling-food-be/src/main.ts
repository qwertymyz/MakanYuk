import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,       // buang field yang tidak ada di DTO
      forbidNonWhitelisted: true, // error jika ada field tidak dikenal
      transform: true,       // otomatis konversi tipe data (string -> number, dll)
    }),
  );

  const corsOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim())
    : ['http://localhost:3000', 'http://localhost:3001'];

  app.enableCors({ origin: corsOrigins, credentials: true });
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
