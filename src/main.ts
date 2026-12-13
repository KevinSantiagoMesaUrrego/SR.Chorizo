import 'reflect-metadata';
import { join } from 'path';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { registerHbs } from './web/hbs-setup';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // --- Vista (MVC): plantillas Handlebars en /views, archivos estáticos en /public ---
  const views = join(__dirname, '..', 'views');
  app.setBaseViewsDir(views);
  app.setViewEngine('hbs');
  registerHbs(views);
  app.useStaticAssets(join(__dirname, '..', 'public'));

  // Las páginas viven en la raíz (/login, /caja, ...); la API JSON bajo /api (prefijo en cada controlador).
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }),
  );
  app.enableCors({ origin: process.env.CORS_ORIGIN ?? '*' });

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
  console.log(`Sr. Chorizón listo -> abre http://localhost:${port}`);
}
bootstrap();
