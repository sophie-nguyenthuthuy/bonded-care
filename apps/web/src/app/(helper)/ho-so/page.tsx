'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, Circle, IdCard } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api, ApiError } from '@/lib/api-client';

interface OnboardingStatus {
  profileComplete: boolean;
  kycStatus: 'NONE' | 'PENDING' | 'PASSED' | 'FAILED' | 'EXPIRED';
  bgCheckStatus: 'NONE' | 'PENDING' | 'CLEAR' | 'FLAGGED' | 'FAILED';
  bhxhStatus: 'NONE' | 'DRAFT' | 'SUBMITTED' | 'ACTIVE';
  certificationsCount: number;
}

const kycSchema = z.object({
  idType: z.enum(['CCCD', 'CMND', 'PASSPORT']),
  idNumber: z.string().regex(/^\d{9,12}$/, 'Số CCCD/CMND không hợp lệ'),
  idFrontUrl: z.string().url(),
  idBackUrl: z.string().url(),
  selfieUrl: z.string().url(),
});

type KycValues = z.infer<typeof kycSchema>;

export default function HelperProfilePage() {
  const qc = useQueryClient();
  const [step, setStep] = useState(1);
  const { data: status } = useQuery({
    queryKey: ['helper-onboarding'],
    queryFn: () => api<OnboardingStatus>('/helpers/me/onboarding'),
  });

  const form = useForm<KycValues>({ resolver: zodResolver(kycSchema), defaultValues: { idType: 'CCCD' } });

  const submitKyc = useMutation({
    mutationFn: (v: KycValues) => api('/kyc/submit', { method: 'POST', body: JSON.stringify(v) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['helper-onboarding'] }),
  });

  const stepDone = (s: number): boolean => {
    if (!status) return false;
    if (s === 1) return status.profileComplete;
    if (s === 2) return status.kycStatus === 'PASSED';
    if (s === 3) return status.bgCheckStatus === 'CLEAR';
    if (s === 4) return status.certificationsCount > 0;
    if (s === 5) return status.bhxhStatus === 'ACTIVE' || status.bhxhStatus === 'SUBMITTED';
    return false;
  };

  const steps = [
    { n: 1, label: 'Thông tin cá nhân' },
    { n: 2, label: 'eKYC (CCCD + selfie)' },
    { n: 3, label: 'Lý lịch tư pháp' },
    { n: 4, label: 'Chứng chỉ đào tạo' },
    { n: 5, label: 'Đăng ký BHXH' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Hồ sơ & eKYC</h1>
        <p className="mt-1 text-sm text-slate-500">
          Hoàn thành 5 bước dưới đây để bắt đầu nhận booking. Mỗi bước được lưu tự động.
        </p>
      </div>

      <Card>
        <CardContent>
          <ol className="space-y-3">
            {steps.map((s) => {
              const done = stepDone(s.n);
              const Icon = done ? CheckCircle2 : Circle;
              return (
                <li key={s.n} className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(s.n)}
                    className="flex items-center gap-3 text-left text-sm hover:underline"
                  >
                    <Icon className={done ? 'h-5 w-5 text-trust-500' : 'h-5 w-5 text-slate-300'} />
                    <span className={done ? 'text-slate-900' : 'text-slate-600'}>
                      Bước {s.n}: {s.label}
                    </span>
                  </button>
                  {done && <Badge tone="success">Xong</Badge>}
                </li>
              );
            })}
          </ol>
        </CardContent>
      </Card>

      {step === 2 && (
        <Card>
          <CardContent>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <IdCard className="h-5 w-5 text-brand-600" /> Bước 2 — Gửi eKYC
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Ảnh CCCD mặt trước/sau + selfie. Hệ thống đối chiếu chống giả mạo.
            </p>
            <form className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2" onSubmit={form.handleSubmit((v) => submitKyc.mutate(v))}>
              <div>
                <Label htmlFor="idType">Loại giấy tờ</Label>
                <select id="idType" {...form.register('idType')} className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
                  <option value="CCCD">Căn cước công dân</option>
                  <option value="CMND">CMND</option>
                  <option value="PASSPORT">Hộ chiếu</option>
                </select>
              </div>
              <div>
                <Label htmlFor="idNumber">Số</Label>
                <Input id="idNumber" {...form.register('idNumber')} placeholder="012345678901" />
                {form.formState.errors.idNumber && (
                  <p className="mt-1 text-xs text-red-600">{form.formState.errors.idNumber.message}</p>
                )}
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="idFrontUrl">URL ảnh mặt trước</Label>
                <Input id="idFrontUrl" {...form.register('idFrontUrl')} placeholder="https://..." />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="idBackUrl">URL ảnh mặt sau</Label>
                <Input id="idBackUrl" {...form.register('idBackUrl')} placeholder="https://..." />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="selfieUrl">URL selfie (cầm CCCD)</Label>
                <Input id="selfieUrl" {...form.register('selfieUrl')} placeholder="https://..." />
              </div>
              {submitKyc.error instanceof ApiError && (
                <p className="md:col-span-2 text-sm text-red-600">Lỗi: {String(submitKyc.error.message)}</p>
              )}
              <div className="md:col-span-2">
                <Button type="submit" disabled={submitKyc.isPending}>
                  {submitKyc.isPending ? 'Đang gửi…' : 'Gửi eKYC'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {step !== 2 && (
        <Card>
          <CardContent>
            <p className="text-sm text-slate-500">
              Bước {step} sẽ được xử lý bởi đội ngũ OPS. Bạn sẽ nhận thông báo khi hoàn tất.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
