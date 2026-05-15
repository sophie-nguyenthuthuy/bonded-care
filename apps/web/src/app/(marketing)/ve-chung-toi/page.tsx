import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-white">
      <header className="border-b border-slate-200">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link href="/" className="text-xl font-bold text-brand-700">
            Bonded Care
          </Link>
          <Link href="/dang-ky">
            <Button size="sm">Đăng ký</Button>
          </Link>
        </div>
      </header>
      <article className="prose mx-auto max-w-3xl px-4 py-16">
        <h1 className="mb-6 text-3xl font-bold text-slate-900">Về Bonded Care</h1>
        <p className="text-slate-700">
          Bonded Care ra đời từ một câu hỏi đơn giản: làm sao để các gia đình Việt Nam có thể yên
          tâm giao con nhỏ, bố mẹ già, hay căn nhà của mình cho một người lao động chưa từng quen
          biết?
        </p>
        <p className="mt-4 text-slate-700">
          Câu trả lời của chúng tôi là <strong>niềm tin tổ chức</strong>. Mọi người giúp việc gia
          đình hay bảo mẫu trên Bonded Care đều được xác thực eKYC, lấy lý lịch tư pháp tại Sở Tư
          pháp, đào tạo có chứng chỉ, đóng BHXH bắt buộc theo Luật 2024, và được bảo hiểm cho cả
          rủi ro lao động lẫn rủi ro tài sản cho gia chủ.
        </p>
        <p className="mt-4 text-slate-700">
          Chúng tôi không cạnh tranh với Btaskee bằng giá — chúng tôi cạnh tranh bằng độ tin cậy.
          Mức phí cao hơn một chút đổi lại sự an tâm tuyệt đối.
        </p>
        <h2 className="mt-12 text-xl font-semibold text-slate-900">Sứ mệnh</h2>
        <p className="mt-2 text-slate-700">
          Đưa nghề giúp việc gia đình thành một công việc được tôn trọng, có hợp đồng rõ ràng, có
          BHXH, có cơ hội phát triển kỹ năng.
        </p>
        <h2 className="mt-12 text-xl font-semibold text-slate-900">Tuân thủ pháp luật</h2>
        <ul className="mt-2 space-y-2 text-slate-700">
          <li>Luật BHXH 2024, hiệu lực 2025 — bảo hiểm xã hội bắt buộc cho lao động giúp việc.</li>
          <li>Nghị định 13/2023/NĐ-CP — bảo vệ dữ liệu cá nhân.</li>
          <li>Bộ luật Lao động 2019, Điều 161-165 — hợp đồng lao động giúp việc gia đình.</li>
          <li>Luật An ninh mạng 2018 — lưu trữ dữ liệu tại Việt Nam.</li>
        </ul>
      </article>
    </main>
  );
}
