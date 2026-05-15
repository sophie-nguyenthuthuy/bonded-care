'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, CalendarCheck2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api, ApiError } from '@/lib/api-client';

const SERVICE_TYPES = [
  { value: 'NANNY_HOURLY', label: 'Bảo mẫu theo giờ' },
  { value: 'NANNY_FULLTIME', label: 'Bảo mẫu trọn gói' },
  { value: 'HELPER_HOURLY', label: 'Giúp việc theo giờ' },
  { value: 'HELPER_LIVE_OUT', label: 'Giúp việc ở ngoài' },
  { value: 'HELPER_LIVE_IN', label: 'Giúp việc ở lại' },
  { value: 'ELDERLY_CARE', label: 'Chăm người cao tuổi' },
  { value: 'POSTPARTUM', label: 'Hậu sản' },
] as const;

const formSchema = z.object({
  serviceType: z.enum([
    'NANNY_HOURLY',
    'NANNY_FULLTIME',
    'HELPER_HOURLY',
    'HELPER_LIVE_OUT',
    'HELPER_LIVE_IN',
    'ELDERLY_CARE',
    'POSTPARTUM',
  ]),
  startAt: z.string().min(1, 'Bắt buộc chọn thời điểm bắt đầu'),
  endAt: z.string().optional(),
  addressLine: z.string().min(3, 'Địa chỉ quá ngắn'),
  district: z.string().min(2, 'Bắt buộc'),
  city: z.string().min(2, 'Bắt buộc'),
  notesFromCustomer: z.string().max(2000).optional(),
  preferredHelperId: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export default function NewBookingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [step, setStep] = useState<1 | 2>(1);
  const helperId = searchParams.get('helperId') ?? undefined;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { serviceType: 'NANNY_HOURLY', preferredHelperId: helperId },
  });

  const submit = useMutation({
    mutationFn: (values: FormValues) =>
      api<{ id: string }>('/bookings', { method: 'POST', body: JSON.stringify(values) }),
    onSuccess: ({ id }) => router.push(`/dat-lich/${id}`),
  });

  const onSubmit = form.handleSubmit((values) => submit.mutate(values));

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Đặt lịch mới</h1>
        <p className="mt-1 text-sm text-slate-500">
          Bước {step}/2 — {step === 1 ? 'Dịch vụ & thời gian' : 'Địa chỉ & ghi chú'}
        </p>
      </div>

      <form onSubmit={onSubmit}>
        <Card>
          <CardContent className="space-y-4">
            {step === 1 && (
              <>
                <div>
                  <Label htmlFor="serviceType">Loại dịch vụ</Label>
                  <select
                    id="serviceType"
                    {...form.register('serviceType')}
                    className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  >
                    {SERVICE_TYPES.map((s) => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="startAt">Bắt đầu</Label>
                    <Input id="startAt" type="datetime-local" {...form.register('startAt')} />
                    {form.formState.errors.startAt && (
                      <p className="mt-1 text-xs text-red-600">{form.formState.errors.startAt.message}</p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="endAt">Kết thúc (tuỳ chọn)</Label>
                    <Input id="endAt" type="datetime-local" {...form.register('endAt')} />
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button type="button" onClick={() => setStep(2)}>
                    Tiếp <ArrowRight className="ml-1 h-4 w-4" />
                  </Button>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div>
                  <Label htmlFor="addressLine">Địa chỉ</Label>
                  <Input id="addressLine" {...form.register('addressLine')} placeholder="Số 12, ngõ 50, phường…" />
                  {form.formState.errors.addressLine && (
                    <p className="mt-1 text-xs text-red-600">{form.formState.errors.addressLine.message}</p>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="district">Quận/Huyện</Label>
                    <Input id="district" {...form.register('district')} placeholder="Cầu Giấy" />
                  </div>
                  <div>
                    <Label htmlFor="city">Tỉnh/Thành phố</Label>
                    <Input id="city" {...form.register('city')} placeholder="Hà Nội" />
                  </div>
                </div>
                <div>
                  <Label htmlFor="notes">Ghi chú cho người giúp việc</Label>
                  <textarea
                    id="notes"
                    rows={4}
                    {...form.register('notesFromCustomer')}
                    className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                    placeholder="VD: Bé 14 tháng, cần dỗ ngủ trưa…"
                  />
                </div>
                {submit.error instanceof ApiError && (
                  <p className="text-sm text-red-600">Lỗi: {String(submit.error.message)}</p>
                )}
                <div className="flex justify-between">
                  <Button type="button" variant="secondary" onClick={() => setStep(1)}>
                    Quay lại
                  </Button>
                  <Button type="submit" disabled={submit.isPending}>
                    <CalendarCheck2 className="mr-2 h-4 w-4" />
                    {submit.isPending ? 'Đang gửi…' : 'Tạo lịch'}
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
