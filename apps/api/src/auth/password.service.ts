import { Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';

/**
 * Thin wrapper around argon2id with pinned parameters. Centralising this lets
 * us swap parameters in one place when machine specs change.
 *
 * The chosen parameters target ~50ms per hash on a modern x86 server:
 * memoryCost 19 MiB, timeCost 2, parallelism 1.
 */
@Injectable()
export class PasswordService {
  private readonly opts: argon2.Options = {
    type: argon2.argon2id,
    memoryCost: 19 * 1024,
    timeCost: 2,
    parallelism: 1,
  };

  hash(plain: string): Promise<string> {
    return argon2.hash(plain, this.opts);
  }

  verify(stored: string, plain: string): Promise<boolean> {
    return argon2.verify(stored, plain, this.opts);
  }
}
