/**
 * URL-shape validator for camera streams. We don't open a socket here; we just
 * make sure the URL is well-formed and uses a supported protocol. In production,
 * pair this with an out-of-band worker that actually probes the stream.
 */

import { BadRequestException } from '@nestjs/common';
import type { StreamProtocol } from '@prisma/client';

const PROTOCOL_PATTERNS: Record<StreamProtocol, RegExp> = {
  RTSP: /^rtsp(s)?:\/\/.+/i,
  HLS: /^https?:\/\/.+\.m3u8(\?.*)?$/i,
  PROPRIETARY: /^[a-z][a-z0-9+.-]*:\/\/.+/i,
};

export function assertValidStreamUrl(protocol: StreamProtocol, url: string): void {
  const pattern = PROTOCOL_PATTERNS[protocol];
  if (!pattern.test(url)) {
    throw new BadRequestException(`Stream URL does not match expected ${protocol} pattern`);
  }
  if (url.length > 2048) {
    throw new BadRequestException('Stream URL too long');
  }
}
