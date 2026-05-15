'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { RegisterSchema, type RegisterInput, type AuthResponse } from '@bonded-care/shared';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api, ApiError } from '@/lib/api-client';
import { setSession } from '@/lib/auth';

export default function RegisterPage() {
  const router = useRouter();
  const [accountType, setAccountType] = useState<'CUSTOMER' | 'HELPER'>('CUSTOMER');
  const [error, setError] = useState<string | null>(null);
  const form = useForm<RegisterInput>({ resolver: zodResolver(RegisterSchema) });

  async function onSubmit(values: RegisterInput) {
    setError(null);
    try {
      const session = await api<AuthResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ ...values, role: accountType }),
        auth: false,
      });
      setSession(session);
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof ApiError ? String(err.message) : 'Đăng ký không thành công');
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Đăng ký Bonded Care</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-4 flex rounded-md border border-slate-200 p-1 text-sm">
            <button
              type="button"
              onClick={() => setAccountType('CUSTOMER')}
              className={`flex-1 rounded px-3 py-1.5 transition ${
                accountType === 'CUSTOMER' ? 'bg-brand-600 text-white' : 'text-slate-600'
              }`}
            >
              Khách hàng
            </button>
            <button
              type="button"
              onClick={() => setAccountType('HELPER')}
              className={`flex-1 rounded px-3 py-1.5 transition ${
                accountType === 'HELPER' ? 'bg-brand-600 text-white' : 'text-slate-600'
              }`}
            >
              Người giúp việc
            </button>
          </div>
          <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
            <div>
              <Label htmlFor="organizationName">
                {accountType === 'CUSTOMER' ? 'Tên hộ gia đình' : 'Tên đơn vị làm việc'}
              </Label>
              <Input id="organizationName" {...form.register('organizationName')} />
            </div>
            <div>
              <Label htmlFor="fullName">Họ tên</Label>
              <Input id="fullName" {...form.register('fullName')} />
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" {...form.register('email')} />
            </div>
            <div>
              <Label htmlFor="phone">Số điện thoại</Label>
              <Input id="phone" {...form.register('phone')} placeholder="0901234567" />
            </div>
            <div>
              <Label htmlFor="password">Mật khẩu</Label>
              <Input id="password" type="password" {...form.register('password')} />
            </div>
            {error ? <p className="text-sm text-red-600">{error}</p> : null}
            <Button type="submit" disabled={form.formState.isSubmitting} className="w-full">
              Đăng ký
            </Button>
            <p className="text-center text-sm text-slate-500">
              Đã có tài khoản?{' '}
              <Link href="/dang-nhap" className="text-brand-600 hover:underline">
                Đăng nhập
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
