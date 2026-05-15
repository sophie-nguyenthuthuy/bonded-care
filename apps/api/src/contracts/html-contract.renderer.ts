import { Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import type {
  ContractRenderInput,
  ContractRenderResult,
  ContractRenderer,
} from './contract-renderer.interface';

/**
 * Renders the contract to HTML and returns the HTML bytes as a placeholder PDF
 * buffer. In production, hand the HTML to a Playwright/Chromium worker (or
 * Gotenberg) to produce real PDF bytes — keep the HTML stable so signatures
 * verify across re-renders.
 */
@Injectable()
export class HtmlContractRenderer implements ContractRenderer {
  async render(input: ContractRenderInput): Promise<ContractRenderResult> {
    const html = `<!doctype html>
<html lang="vi">
<head><meta charset="utf-8"><title>Hợp đồng dịch vụ chăm sóc</title></head>
<body>
  <h1>HỢP ĐỒNG DỊCH VỤ</h1>
  <p>Bên A (Khách hàng): ${escape(input.customer.fullName)}</p>
  <p>Bên B (Người giúp việc): ${escape(input.helper.user.fullName)}</p>
  <p>Mã đặt lịch: ${input.booking.id}</p>
  <p>Loại dịch vụ: ${input.booking.serviceType}</p>
  <p>Thời gian bắt đầu: ${input.booking.startAt.toISOString()}</p>
  <p>Tổng giá trị: ${input.booking.totalPriceVnd.toLocaleString('vi-VN')} VND</p>
  <p>Phiên bản hợp đồng: v${input.contract.version}</p>
  <p>Hợp đồng này được ký bởi cả ba bên: Khách hàng, Người giúp việc, và Bonded Care
     (đại diện nền tảng).</p>
</body>
</html>`;
    const pdfBytes = Buffer.from(html, 'utf8');
    const hashSha256 = createHash('sha256').update(pdfBytes).digest('hex');
    return { pdfBytes, htmlSource: html, hashSha256 };
  }
}

function escape(s: string): string {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}
