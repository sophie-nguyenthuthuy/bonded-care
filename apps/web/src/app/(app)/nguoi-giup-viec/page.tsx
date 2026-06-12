'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, ShieldCheck, Star } from 'lucide-react';
import { formatVnd } from '@bonded-care/shared/vnd';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';

interface HelperListItem {
  id: string;
  fullName: string;
  photoUrl: string | null;
  trustScore: number;
  ratingAvg: number;
  ratingCount: number;
  skills: string[];
  hourlyRateVnd: number;
  district: string | null;
  bhxhActive: boolean;
}

// The API returns the raw HelperProfile entity with nested relations; the list
// card consumes a flattened view, so we normalize the response here.
interface RawHelper {
  id: string;
  photoUrl: string | null;
  trustScore: number;
  ratingAvg: number;
  ratingCount: number;
  skills: string[];
  hourlyRateVnd: number;
  hometownProvince: string | null;
  user?: { fullName: string } | null;
  bhxh?: { status: string } | null;
}

const SKILLS = [
  { value: 'INFANT_CARE', label: 'Trẻ sơ sinh' },
  { value: 'CHILDCARE', label: 'Trẻ nhỏ' },
  { value: 'ELDER_CARE', label: 'Người cao tuổi' },
  { value: 'COOKING_VN', label: 'Nấu món Việt' },
  { value: 'CLEANING', label: 'Dọn nhà' },
];

export default function HelperListPage() {
  const [minTrustScore, setMinTrustScore] = useState(0);
  const [skills, setSkills] = useState<string[]>([]);
  const [district, setDistrict] = useState('');

  const { data = [], isLoading } = useQuery({
    queryKey: ['helpers', { minTrustScore, skills, district }],
    queryFn: async () => {
      const qs = new URLSearchParams();
      if (minTrustScore) qs.set('minTrustScore', String(minTrustScore));
      if (skills.length) qs.set('skills', skills.join(','));
      if (district) qs.set('district', district);
      const rows = await api<RawHelper[]>(`/helpers?${qs.toString()}`);
      return rows.map(
        (r): HelperListItem => ({
          id: r.id,
          fullName: r.user?.fullName ?? 'Ứng viên',
          photoUrl: r.photoUrl ?? null,
          trustScore: r.trustScore,
          ratingAvg: r.ratingAvg,
          ratingCount: r.ratingCount,
          skills: r.skills,
          hourlyRateVnd: r.hourlyRateVnd,
          district: r.hometownProvince ?? null,
          bhxhActive: r.bhxh?.status === 'ACTIVE',
        }),
      );
    },
  });

  const toggleSkill = (s: string) =>
    setSkills((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Người giúp việc</h1>
        <p className="mt-1 text-sm text-slate-500">
          Mọi ứng viên đã qua eKYC, lý lịch tư pháp, có bảo hiểm và đóng BHXH.
        </p>
      </div>

      <Card>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <Label htmlFor="district">Khu vực (quận/huyện)</Label>
              <Input
                id="district"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="VD: Cầu Giấy"
              />
            </div>
            <div>
              <Label htmlFor="minTrust">Trust score tối thiểu: {minTrustScore}</Label>
              <input
                id="minTrust"
                type="range"
                min={0}
                max={100}
                step={5}
                value={minTrustScore}
                onChange={(e) => setMinTrustScore(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div className="flex items-end">
              <Button variant="secondary" className="w-full" onClick={() => { setMinTrustScore(0); setSkills([]); setDistrict(''); }}>
                <Search className="mr-2 h-4 w-4" /> Đặt lại
              </Button>
            </div>
          </div>
          <div>
            <Label>Kỹ năng</Label>
            <div className="mt-2 flex flex-wrap gap-2">
              {SKILLS.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => toggleSkill(s.value)}
                  className={
                    skills.includes(s.value)
                      ? 'rounded-full border border-brand-600 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700'
                      : 'rounded-full border border-slate-300 px-3 py-1 text-xs text-slate-600 hover:border-slate-400'
                  }
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <p className="text-sm text-slate-500">Đang tải…</p>
      ) : data.length === 0 ? (
        <p className="text-sm text-slate-500">Không có ứng viên phù hợp. Thử nới điều kiện lọc.</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.map((h) => (
            <Link key={h.id} href={`/nguoi-giup-viec/${h.id}`}>
              <Card className="h-full transition hover:border-brand-400 hover:shadow-md">
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full bg-slate-200">
                      {h.photoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={h.photoUrl} alt={h.fullName} className="h-full w-full object-cover" />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-slate-900">{h.fullName}</p>
                      <p className="text-xs text-slate-500">{h.district ?? '—'}</p>
                    </div>
                    <Badge tone={h.trustScore >= 80 ? 'success' : h.trustScore >= 60 ? 'brand' : 'warning'}>
                      <ShieldCheck className="mr-1 h-3 w-3" /> {h.trustScore}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {h.skills.slice(0, 4).map((s) => (
                      <span key={s} className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700">
                        {s}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-sm">
                    <span className="flex items-center gap-1 text-slate-600">
                      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                      {h.ratingAvg.toFixed(1)} ({h.ratingCount})
                    </span>
                    <span className="font-medium text-slate-900">{formatVnd(h.hourlyRateVnd)}/giờ</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
