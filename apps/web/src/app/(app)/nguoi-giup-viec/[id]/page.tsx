'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Award, Calendar, FileBadge, ShieldCheck, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { api } from '@/lib/api-client';
import { formatVnd } from '@bonded-care/shared/vnd';

interface HelperDetail {
  id: string;
  fullName: string;
  photoUrl: string | null;
  bio: string | null;
  yearsExperience: number;
  hourlyRateVnd: number;
  trustScore: number;
  trustBreakdown: { label: string; value: number }[];
  skills: string[];
  languages: string[];
  ratingAvg: number;
  ratingCount: number;
  tenureMonths: number;
  district: string | null;
  kycPassed: boolean;
  bgCheckClear: boolean;
  bhxhActive: boolean;
  certifications: { id: string; type: string; issuer: string; expiresAt: string | null }[];
  recentReviews: { id: string; rating: number; comment: string; createdAt: string }[];
}

export default function HelperDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, error } = useQuery({
    queryKey: ['helper', id],
    queryFn: () => api<HelperDetail>(`/helpers/${id}`),
    enabled: Boolean(id),
  });

  if (isLoading) return <p className="text-sm text-slate-500">Đang tải…</p>;
  if (error || !data) return <p className="text-sm text-red-600">Không tìm thấy người giúp việc.</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start gap-6 rounded-lg border border-slate-200 bg-white p-6">
        <div className="h-24 w-24 shrink-0 overflow-hidden rounded-full bg-slate-200">
          {data.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={data.photoUrl} alt={data.fullName} className="h-full w-full object-cover" />
          ) : null}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold text-slate-900">{data.fullName}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {data.yearsExperience} năm kinh nghiệm · {data.district ?? 'Khu vực: —'} · gắn bó nền tảng {data.tenureMonths} tháng
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            <Badge tone={data.trustScore >= 80 ? 'success' : data.trustScore >= 60 ? 'brand' : 'warning'}>
              <ShieldCheck className="mr-1 h-3 w-3" /> Trust {data.trustScore}/100
            </Badge>
            {data.kycPassed && <Badge tone="success">eKYC</Badge>}
            {data.bgCheckClear && <Badge tone="success">Lý lịch tư pháp</Badge>}
            {data.bhxhActive && <Badge tone="brand">BHXH đang đóng</Badge>}
            <span className="flex items-center gap-1 text-slate-600">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" /> {data.ratingAvg.toFixed(1)} ({data.ratingCount})
            </span>
            <span className="font-semibold text-slate-900">{formatVnd(data.hourlyRateVnd)}/giờ</span>
          </div>
        </div>
        <Link href={`/dat-lich?helperId=${data.id}`}>
          <Button size="lg">Đặt lịch ngay</Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent>
            <h2 className="text-lg font-semibold text-slate-900">Giới thiệu</h2>
            <p className="mt-3 whitespace-pre-line text-sm text-slate-600">{data.bio ?? 'Chưa có giới thiệu.'}</p>
            <div className="mt-4">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Kỹ năng</p>
              <div className="mt-2 flex flex-wrap gap-1">
                {data.skills.map((s) => (
                  <span key={s} className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700">{s}</span>
                ))}
              </div>
            </div>
            <div className="mt-4">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Ngôn ngữ</p>
              <p className="mt-1 text-sm text-slate-700">{data.languages.join(', ') || '—'}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <h2 className="text-lg font-semibold text-slate-900">Chi tiết trust score</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {data.trustBreakdown.map((row) => (
                <li key={row.label} className="flex items-center justify-between border-b border-slate-100 pb-2 last:border-0">
                  <span className="text-slate-600">{row.label}</span>
                  <span className="font-medium text-slate-900">+{row.value}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent>
          <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
            <FileBadge className="h-5 w-5 text-brand-600" /> Chứng chỉ
          </h2>
          {data.certifications.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">Chưa có chứng chỉ nào được xác minh.</p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {data.certifications.map((c) => (
                <li key={c.id} className="flex items-center justify-between rounded border border-slate-200 p-3">
                  <div className="flex items-center gap-2">
                    <Award className="h-4 w-4 text-trust-500" />
                    <div>
                      <p className="font-medium text-slate-900">{c.type}</p>
                      <p className="text-xs text-slate-500">{c.issuer}</p>
                    </div>
                  </div>
                  <span className="text-xs text-slate-500">
                    {c.expiresAt ? `Hết hạn ${new Date(c.expiresAt).toLocaleDateString('vi-VN')}` : 'Không thời hạn'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
            <Calendar className="h-5 w-5 text-brand-600" /> Đánh giá gần đây
          </h2>
          {data.recentReviews.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">Chưa có đánh giá.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {data.recentReviews.map((r) => (
                <li key={r.id} className="border-b border-slate-100 pb-3 last:border-0">
                  <div className="flex items-center gap-1 text-sm text-amber-500">
                    {Array.from({ length: r.rating }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  <p className="mt-1 text-sm text-slate-700">{r.comment}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {new Date(r.createdAt).toLocaleDateString('vi-VN')}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
