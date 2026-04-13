'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Loader2, AlertCircle, Rocket, TrendingUp } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/store/auth.store';
import { extractError } from '@/services/api';
import { cn } from '@/lib/utils';

// ── Validation ─────────────────────────────────────────────────────────────

const schema = z.object({
  name: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(60, 'Name is too long'),
  email: z.string().email('Enter a valid email address'),
  password: z
    .string()
    .min(8, 'At least 8 characters required')
    .regex(/[A-Z]/, 'Include at least one uppercase letter')
    .regex(/[0-9]/, 'Include at least one number'),
  role: z.enum(['founder', 'investor']),
});

type FormData = z.infer<typeof schema>;

// ── Role selector card ─────────────────────────────────────────────────────

function RoleCard({
  value,
  label,
  description,
  icon: Icon,
  selected,
  onSelect,
}: {
  value: 'founder' | 'investor';
  label: string;
  description: string;
  icon: React.ElementType;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'flex flex-col rounded-xl border-2 p-4 text-left transition-all duration-200',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1',
        selected
          ? 'border-indigo-500 bg-indigo-50 shadow-sm shadow-indigo-100/50'
          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50',
      )}
    >
      <div
        className={[
          'flex h-8 w-8 items-center justify-center rounded-lg transition-colors',
          selected ? 'bg-indigo-100' : 'bg-slate-100',
        ].join(' ')}
      >
        <Icon
          className={[
            'h-4 w-4 transition-colors',
            selected ? 'text-indigo-600' : 'text-slate-500',
          ].join(' ')}
        />
      </div>
      <span
        className={[
          'mt-2.5 text-sm font-semibold transition-colors',
          selected ? 'text-indigo-900' : 'text-slate-900',
        ].join(' ')}
      >
        {label}
      </span>
      <span className="mt-0.5 text-xs leading-relaxed text-slate-500">{description}</span>

      {/* Selection indicator */}
      {selected && (
        <span className="mt-2 text-[10px] font-semibold uppercase tracking-wider text-indigo-600">
          Selected ✓
        </span>
      )}
    </button>
  );
}

// ── Password strength indicator ────────────────────────────────────────────

function PasswordHints({ value }: { value: string }) {
  const checks = [
    { label: '8+ characters', ok: value.length >= 8 },
    { label: 'Uppercase letter', ok: /[A-Z]/.test(value) },
    { label: 'Number', ok: /[0-9]/.test(value) },
  ];

  if (!value) return null;

  return (
    <div className="flex gap-3 pt-1">
      {checks.map(({ label, ok }) => (
        <span
          key={label}
          className={[
            'flex items-center gap-1 text-[11px] font-medium transition-colors',
            ok ? 'text-emerald-600' : 'text-slate-400',
          ].join(' ')}
        >
          <span className={['h-1 w-1 rounded-full', ok ? 'bg-emerald-500' : 'bg-slate-300'].join(' ')} />
          {label}
        </span>
      ))}
    </div>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function RegisterPage() {
  const setAuth = useAuthStore((s) => s.setAuth);
  const [showPw,   setShowPw]   = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { role: 'founder' },
  });

  const selectedRole = watch('role');
  const passwordVal  = watch('password') ?? '';

  const onSubmit = async (values: FormData) => {
    setApiError(null);
    try {
      const result = await authService.register(values);

      setAuth(result.user, result.accessToken);
      localStorage.setItem('refreshToken', result.refreshToken);
      localStorage.setItem('user', JSON.stringify(result.user));
      document.cookie = 'isLoggedIn=true; path=/; max-age=604800; SameSite=Lax';

      // Hard navigation so the middleware cookie is definitely picked up
      window.location.href = '/dashboard/matches';
    } catch (err) {
      setApiError(extractError(err));
    }
  };

  return (
    <Card className="w-full max-w-md shadow-xl shadow-slate-200/40 border-slate-200/80">
      <CardHeader className="pb-4">
        <CardTitle className="text-xl">Create your account</CardTitle>
        <CardDescription>Join MatchFund and start making the right connections</CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">

          {/* API error banner */}
          {apiError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
              <p className="text-sm text-red-700">{apiError}</p>
            </div>
          )}

          {/* Role selector */}
          <div className="space-y-2">
            <Label>I am a…</Label>
            <div className="grid grid-cols-2 gap-3">
              <RoleCard
                value="founder"
                label="Founder"
                description="I'm raising funding for my startup"
                icon={Rocket}
                selected={selectedRole === 'founder'}
                onSelect={() => setValue('role', 'founder', { shouldValidate: true })}
              />
              <RoleCard
                value="investor"
                label="Investor"
                description="I'm looking for deals to invest in"
                icon={TrendingUp}
                selected={selectedRole === 'investor'}
                onSelect={() => setValue('role', 'investor', { shouldValidate: true })}
              />
            </div>
            {errors.role && (
              <p className="text-xs text-red-500" role="alert">{errors.role.message}</p>
            )}
          </div>

          {/* Full name */}
          <div className="space-y-1.5">
            <Label htmlFor="name">Full name</Label>
            <Input
              id="name"
              type="text"
              placeholder="Jane Smith"
              autoComplete="name"
              aria-invalid={!!errors.name}
              {...register('name')}
            />
            {errors.name && (
              <p className="text-xs text-red-500" role="alert">{errors.name.message}</p>
            )}
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              aria-invalid={!!errors.email}
              {...register('email')}
            />
            {errors.email && (
              <p className="text-xs text-red-500" role="alert">{errors.email.message}</p>
            )}
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPw ? 'text' : 'password'}
                placeholder="Min 8 chars, 1 uppercase, 1 number"
                autoComplete="new-password"
                className="pr-10"
                aria-invalid={!!errors.password}
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPw((p) => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                tabIndex={-1}
                aria-label={showPw ? 'Hide password' : 'Show password'}
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <PasswordHints value={passwordVal} />
            {errors.password && (
              <p className="text-xs text-red-500" role="alert">{errors.password.message}</p>
            )}
          </div>

          {/* Submit */}
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting
              ? <><Loader2 className="h-4 w-4 animate-spin" /> Creating account…</>
              : 'Create account'}
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link href="/login" className="font-medium text-indigo-600 hover:text-indigo-700">
            Sign in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
