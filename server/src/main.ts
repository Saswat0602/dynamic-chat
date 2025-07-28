import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // ✅ Custom middleware to handle CORS cache-busting for Chrome (must be first)
  app.use((req, res, next) => {
    // Add cache-busting headers for CORS preflight requests
    if (req.method === 'OPTIONS') {
      res.header('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.header('Pragma', 'no-cache');
      res.header('Expires', '0');
    }
    next();
  });

  // ✅ Enhanced CORS setup for Chrome compatibility
  app.enableCors({
    origin: [
      'http://localhost:3000',
      'https://giggle-indol.vercel.app',
      'https://next-web.d3g9b6nl5i2mpi.amplifyapp.com',
    ],
    credentials: true, // For cookies, tokens via headers
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'Origin', 'X-Requested-With'],
    preflightContinue: false,
    optionsSuccessStatus: 204,
  });

  // ✅ Global validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  // ✅ Swagger setup
  const config = new DocumentBuilder()
    .setTitle('Dynamic Chat API')
    .setDescription('API documentation for the Dynamic Chat backend')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api-docs', app, document);

  const port = process.env.PORT ?? 3000;
  console.log(`🚀 Server starting on port ${port}`);

  await app.listen(port);
}
bootstrap();
