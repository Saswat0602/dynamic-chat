import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.use(cookieParser());

  const allowedOrigins = [
    'http://localhost:3000',
    'https://giggle-indol.vercel.app',
    'https://next-web.d3g9b6nl5i2mpi.amplifyapp.com', // Removed trailing slash
  ];

  app.enableCors({
    origin: (origin, callback) => {
      console.log('🔍 CORS Debug - Origin received:', origin);
      console.log('🔍 CORS Debug - Allowed origins:', allowedOrigins);

      // Allow requests with no origin (mobile apps, Postman, curl, etc.)
      if (!origin) {
        console.log('✅ CORS - No origin, allowing request');
        return callback(null, true);
      }

      // Check if origin is in allowed list
      if (allowedOrigins.includes(origin)) {
        console.log('✅ CORS - Origin allowed:', origin);
        return callback(null, true);
      }

      // Also check without trailing slash
      const originWithoutSlash = origin.endsWith('/') ? origin.slice(0, -1) : origin;
      if (allowedOrigins.includes(originWithoutSlash)) {
        console.log('✅ CORS - Origin allowed (without slash):', originWithoutSlash);
        return callback(null, true);
      }

      console.log('❌ CORS - Origin not allowed:', origin);
      return callback(new Error(`CORS: Origin ${origin} not allowed`), false);
    },
    credentials: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders: 'Content-Type,Authorization,Accept,Origin,X-Requested-With',
    preflightContinue: false,
    optionsSuccessStatus: 204,
  });

  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    transform: true,
    forbidNonWhitelisted: true,
  }));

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
  console.log('🔒 CORS enabled for origins:', allowedOrigins);

  await app.listen(port);
}
bootstrap();
