import { BadRequestException, InternalServerErrorException, UnauthorizedException } from '@nestjs/common';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';

export function handleAuthError(err: any, context: string = 'auth'): never {
  // Prisma unique constraint violations
  if (err instanceof PrismaClientKnownRequestError && err.code === 'P2002') {
    const target = err.meta?.target as string[];
    let field = 'Field';
    if (target?.includes('phoneNumber')) field = 'Phone number';
    else if (target?.includes('email')) field = 'Email';
    else if (target?.length) field = target[0];
    throw new BadRequestException({
      status: 'error',
      message: `${field} already exists`,
      code: `${field.toUpperCase().replace(/ /g, '_')}_EXISTS`,
      statusCode: 400,
      context,
    });
  }

  // BadRequestException from service or validation
  if (err instanceof BadRequestException) {
    throw new BadRequestException({
      status: 'error',
      message: err.message,
      code: 'BAD_REQUEST',
      statusCode: 400,
      context,
    });
  }

  // UnauthorizedException
  if (err instanceof UnauthorizedException) {
    throw new UnauthorizedException({
      status: 'error',
      message: err.message,
      code: 'UNAUTHORIZED',
      statusCode: 401,
      context,
    });
  }

  // Email sending errors
  if (err.message?.includes('Failed to send verification email')) {
    throw new InternalServerErrorException({
      status: 'error',
      message: 'Failed to send verification email. Please try again later.',
      code: 'EMAIL_SEND_FAILED',
      statusCode: 500,
      context,
    });
  }

  // Generic server error
  throw new InternalServerErrorException({
    status: 'error',
    message: 'Operation failed. Please try again later.',
    code: 'GENERIC_AUTH_ERROR',
    statusCode: 500,
    context,
  });
} 