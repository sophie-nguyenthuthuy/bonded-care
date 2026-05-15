import Link from 'next/link';
import {
  Award,
  Camera,
  CheckCircle2,
  FileBadge,
  HeartHandshake,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

const PILLARS = [
  { icon: ShieldCheck, title: 'Xác thực eKYC', desc: 'CCCD + selfie + liveness chuẩn ngân hàng.' },
  { icon: FileBadge, title: 'Lý lịch tư pháp', desc: 'Số 1/Số 2 do Sở Tư pháp cấp, lưu hồ sơ.' },
  { icon: Camera, title: 'Camera giám sát', desc: 'RTSP/HLS do khách hàng kiểm soát, mã hoá.' },
  { icon: HeartHandshake, title: 'Bảo hiểm', desc: 'Tai nạn cho người giúp việc & trách nhiệm dân sự.' },
  { icon: Award, title: 'BHXH bắt buộc', desc: 'Đóng BHXH theo Luật 2024 hiệu lực 2025.' },
  { icon: CheckCircle2, title: 'Đào tạo có chứng chỉ', desc: 'Trẻ sơ sinh, người cao tuổi, sơ cấp cứu.' },
];

const PRICING = [
  { name: 'STARTER', price: '0₫', features: ['1 hộ gia đình', 'Tìm người giúp việc', 'Bảo hiểm cơ bản'] },
  {
    name: 'PRO',
    price: '299.000 ₫/tháng',
    features: ['Camera giám sát', 'Bảo hiểm mở rộng', 'BHXH bao gồm', 'Hỗ trợ 24/7'],
  },
  {
    name: 'ENTERPRISE',
    price: 'Liên hệ',
    features: ['Nhiều hộ gia đình', 'Quản lý nhân sự nội bộ', 'SLA riêng', 'Tích hợp HRIS'],
  },
];

const FAQ = [
  {
    q: 'Bonded Care khác Btaskee thế nào?',
    a: 'Chúng tôi là nền tảng niềm tin tổ chức: mọi người giúp việc đều có eKYC, lý lịch tư pháp, được đào tạo có chứng chỉ, được đóng BHXH và bảo hiểm.',
  },
  {
    q: 'Camera có bắt buộc không?',
    a: 'Không. Camera là tuỳ chọn, do khách hàng cài đặt và đồng ý theo từng đặt lịch. URL stream được mã hoá AES-GCM, có thể thu hồi bất kỳ lúc nào.',
  },
  {
    q: 'Ai đóng BHXH cho người giúp việc?',
    a: 'Theo Luật BHXH 2024, người sử dụng lao động phải đóng BHXH cho lao động giúp việc gia đình. Trên Bonded Care, nền tảng chịu trách nhiệm đóng phần của người sử dụng lao động và khấu trừ phần của người lao động qua kỳ chi trả.',
  },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link href="/" className="text-xl font-bold text-brand-700">
            Bonded Care
          </Link>
          <nav className="flex items-center gap-3">
            <Link
              href="/ve-chung-toi"
              className="text-sm text-slate-600 hover:text-slate-900"
            >
              Về chúng tôi
            </Link>
            <Link href="/dang-nhap">
              <Button variant="ghost" size="sm">Đăng nhập</Button>
            </Link>
            <Link href="/dang-ky">
              <Button size="sm">Đăng ký</Button>
            </Link>
          </nav>
        </div>
      </header>

      <section className="bg-gradient-to-b from-brand-50 to-white py-20">
        <div className="mx-auto max-w-3xl px-4 text-center">
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Người giúp việc & bảo mẫu đã xác thực, có bảo hiểm và BHXH
          </h1>
          <p className="mt-6 text-lg text-slate-600">
            Yên tâm giao việc nhà, chăm con, chăm người cao tuổi cho người lao động được xác thực
            đa lớp. Mọi ca làm việc đều có hợp đồng, bảo hiểm, và lựa chọn camera giám sát.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <Link href="/dang-ky">
              <Button size="lg">Bắt đầu miễn phí</Button>
            </Link>
            <Link href="/ve-chung-toi">
              <Button variant="secondary" size="lg">
                Cách chúng tôi hoạt động
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="mb-10 text-center text-2xl font-semibold text-slate-900">
            Sáu trụ cột niềm tin
          </h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {PILLARS.map((p) => {
              const Icon = p.icon;
              return (
                <Card key={p.title}>
                  <CardContent className="flex items-start gap-4">
                    <div className="rounded-md bg-brand-50 p-2 text-brand-600">
                      <Icon className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">{p.title}</h3>
                      <p className="mt-1 text-sm text-slate-600">{p.desc}</p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-slate-50 py-16">
        <div className="mx-auto max-w-4xl px-4">
          <h2 className="mb-10 text-center text-2xl font-semibold text-slate-900">
            Cách thức hoạt động
          </h2>
          <ol className="space-y-6">
            {[
              'Tạo tài khoản & mô tả nhu cầu (giúp việc giờ, ở lại, hậu sản, chăm người cao tuổi).',
              'Hệ thống đề xuất các ứng viên đã qua eKYC, lý lịch tư pháp, có chứng chỉ phù hợp.',
              'Ký hợp đồng điện tử ba bên: Khách hàng — Người giúp việc — Bonded Care.',
              'Theo dõi qua camera tuỳ chọn, báo cáo sự cố tức thì, có bảo hiểm hỗ trợ.',
              'Bonded Care đóng BHXH hàng tháng và xử lý kỳ chi trả cho người lao động.',
            ].map((step, i) => (
              <li key={i} className="flex gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-600 font-semibold text-white">
                  {i + 1}
                </span>
                <p className="pt-1 text-slate-700">{step}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="mb-10 text-center text-2xl font-semibold text-slate-900">Gói dịch vụ</h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {PRICING.map((tier) => (
              <Card key={tier.name}>
                <CardContent className="space-y-3">
                  <p className="text-sm font-medium text-brand-700">{tier.name}</p>
                  <p className="text-3xl font-bold text-slate-900">{tier.price}</p>
                  <ul className="space-y-1 text-sm text-slate-600">
                    {tier.features.map((f) => (
                      <li key={f} className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-trust-500" /> {f}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-slate-50 py-16">
        <div className="mx-auto max-w-3xl px-4">
          <h2 className="mb-10 text-center text-2xl font-semibold text-slate-900">
            Câu hỏi thường gặp
          </h2>
          <div className="space-y-4">
            {FAQ.map((item) => (
              <Card key={item.q}>
                <CardContent>
                  <p className="font-medium text-slate-900">{item.q}</p>
                  <p className="mt-2 text-sm text-slate-600">{item.a}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white py-8 text-center text-sm text-slate-500">
        © {new Date().getFullYear()} Bonded Care — MIT License
      </footer>
    </main>
  );
}
