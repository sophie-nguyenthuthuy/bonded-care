import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from './providers';

const inter = Inter({ subsets: ['latin', 'vietnamese'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'Bonded Care — Người giúp việc & bảo mẫu đã xác thực',
  description:
    'Nền tảng cung cấp người giúp việc gia đình & bảo mẫu được xác thực eKYC, lý lịch tư pháp, có bảo hiểm và đóng BHXH bắt buộc.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={inter.variable}>
      <body className="font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
