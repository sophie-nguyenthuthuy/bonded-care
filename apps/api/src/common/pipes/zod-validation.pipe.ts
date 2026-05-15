import { BadRequestException, PipeTransform } from '@nestjs/common';
import type { ZodSchema } from 'zod';

/**
 * Convenience pipe to validate any input against a Zod schema. Useful when the
 * request body is shaped by a `@bonded-care/shared` schema rather than a
 * class-validator DTO.
 */
export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodSchema<T>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      throw new BadRequestException({
        message: result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
        error: 'ValidationError',
      });
    }
    return result.data;
  }
}
