import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Request, Response } from 'express';

/**
 * RFC 7807 problem+json-style response body. We keep our existing flat
 * `{ statusCode, error, message, code, path, timestamp }` shape because
 * the Pino redaction in `app.module.ts` is tuned for it, but the response
 * `Content-Type` is `application/problem+json`.
 */
interface ProblemBody {
  type: string;
  title: string;
  status: number;
  detail: string | string[];
  code?: string;
  instance: string;
  timestamp: string;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const body = this.toBody(exception, request);

    if (body.status >= 500) {
      this.logger.error(
        { err: exception, path: body.instance },
        Array.isArray(body.detail) ? body.detail.join('; ') : body.detail,
      );
    }
    response.status(body.status).type('application/problem+json').json(body);
  }

  private toBody(exception: unknown, request: Request): ProblemBody {
    const base = { instance: request.url, timestamp: new Date().toISOString() };

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const resp = exception.getResponse();
      const payload = typeof resp === 'string' ? { message: resp } : (resp as Record<string, unknown>);
      const title = (payload.error as string) ?? HttpStatus[status] ?? 'Error';
      return {
        ...base,
        type: `https://httpstatuses.io/${status}`,
        title,
        status,
        detail: (payload.message as string | string[]) ?? exception.message,
      };
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      const { status, message, code } = mapPrismaError(exception);
      return {
        ...base,
        type: 'https://bonded-care.vn/errors/prisma',
        title: 'PrismaError',
        status,
        detail: message,
        code,
      };
    }

    if (exception instanceof Prisma.PrismaClientValidationError) {
      return {
        ...base,
        type: 'https://bonded-care.vn/errors/prisma-validation',
        title: 'PrismaValidationError',
        status: HttpStatus.BAD_REQUEST,
        detail: 'Invalid request payload',
      };
    }

    return {
      ...base,
      type: 'about:blank',
      title: 'InternalServerError',
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      detail: 'An unexpected error occurred',
    };
  }
}

function mapPrismaError(e: Prisma.PrismaClientKnownRequestError): {
  status: number;
  message: string;
  code: string;
} {
  switch (e.code) {
    case 'P2002': {
      const target = (e.meta?.target as string[] | undefined)?.join(', ') ?? 'field';
      return { status: HttpStatus.CONFLICT, message: `Unique constraint failed on ${target}`, code: e.code };
    }
    case 'P2003':
      return { status: HttpStatus.BAD_REQUEST, message: 'Foreign key constraint failed', code: e.code };
    case 'P2025':
      return { status: HttpStatus.NOT_FOUND, message: 'Record not found', code: e.code };
    default:
      return { status: HttpStatus.BAD_REQUEST, message: e.message, code: e.code };
  }
}
