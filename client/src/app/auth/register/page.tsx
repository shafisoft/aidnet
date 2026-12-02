'use client'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Trans, useTranslation } from 'react-i18next'
import { useAuth } from '@/hooks/useAuth'
import { usePageTitle } from '@/hooks/usePageTitle'
import { AuthLayout } from '@/components/layout/AuthLayout'
import {
  EmailVerificationNotice,
  ResendState,
} from '@/components/auth/EmailVerificationNotice'

const consentLinkClass =
  'font-medium text-primary hover:text-primary hover:underline'

function RegisterContent() {
  const { t } = useTranslation()
  const { signUp, resendVerificationEmail } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  const next = searchParams.get('next')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState('')
  const [resendState, setResendState] = useState<ResendState>('idle')
  const [resendError, setResendError] = useState('')
  const [loading, setLoading] = useState(false)

  usePageTitle(t('titles.createAccount'))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!email || !password || !confirmPassword) {
      setError(t('auth.fillRequiredFields'))
      return
    }

    if (password !== confirmPassword) {
      setError(t('auth.passwordsDoNotMatch'))
      return
    }

    if (password.length < 6) {
      setError(t('auth.passwordTooShort'))
      return
    }

    try {
      setLoading(true)
      const result = await signUp(email, password, fullName || undefined)
      if (result.needsVerification) {
        // Email confirmation is enabled: no session was issued, so keep the
        // user here and tell them to verify instead of bouncing them into
        // the dashboard unauthenticated.
        setPendingVerificationEmail(email)
      } else if (result.error) {
        setError(result.error)
      } else {
        const dest = next || '/dashboard'
        router.push(dest)
      }
    } catch (error) {
      setError(
        error instanceof Error ? error.message : t('auth.failedToCreateAccount')
      )
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    setResendError('')
    setResendState('sending')
    const { error } = await resendVerificationEmail(pendingVerificationEmail)
    if (error) {
      setResendError(error)
      setResendState('idle')
    } else {
      setResendState('sent')
    }
  }

  if (pendingVerificationEmail) {
    return (
      <AuthLayout>
        <div className="rounded-lg border border-warning/30 bg-warning/10 px-4 py-3">
          <EmailVerificationNotice
            email={pendingVerificationEmail}
            resendState={resendState}
            resendError={resendError}
            onResend={handleResend}
            footer={
              <Link href="/auth/login" className={consentLinkClass}>
                {t('auth.backToLogin')}
              </Link>
            }
          />
        </div>

        <div className="mt-4 text-center">
          <Link
            href="/"
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            {t('common.backToHome')}
          </Link>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout>
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          {t('auth.registerTitle')}
        </h1>
        <p className="mt-2 text-muted-foreground">{t('auth.joinTagline')}</p>
      </div>

      {error && (
        <div
          className="mb-4 rounded border border-destructive/30 bg-destructive/10 px-4 py-3 text-destructive"
          role="alert"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label
            htmlFor="fullName"
            className="mb-2 block text-sm font-medium text-foreground"
          >
            {t('auth.fullName')}{' '}
            <span className="text-muted-foreground">{t('auth.optional')}</span>
          </label>
          <input
            id="fullName"
            type="text"
            value={fullName}
            onChange={e => setFullName(e.target.value)}
            className="w-full rounded-md border border-border px-3 py-2 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-ring"
            placeholder={t('auth.fullNamePlaceholder')}
          />
        </div>

        <div>
          <label
            htmlFor="email"
            className="mb-2 block text-sm font-medium text-foreground"
          >
            {t('auth.emailAddress')}
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            className="w-full rounded-md border border-border px-3 py-2 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-ring"
            placeholder={t('common.emailPlaceholder')}
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="mb-2 block text-sm font-medium text-foreground"
          >
            {t('auth.password')}
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            className="w-full rounded-md border border-border px-3 py-2 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-ring"
            placeholder="••••••••"
          />
        </div>

        <div>
          <label
            htmlFor="confirmPassword"
            className="mb-2 block text-sm font-medium text-foreground"
          >
            {t('auth.confirmPassword')}
          </label>
          <input
            id="confirmPassword"
            type="password"
            value={confirmPassword}
            onChange={e => setConfirmPassword(e.target.value)}
            required
            className="w-full rounded-md border border-border px-3 py-2 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-ring"
            placeholder="••••••••"
          />
        </div>

        <div className="text-sm text-muted-foreground">
          <p>
            <Trans
              i18nKey="auth.agreeToTerms"
              components={{
                termsLink: <Link href="/terms/" className={consentLinkClass} />,
                privacyLink: (
                  <Link href="/privacy/" className={consentLinkClass} />
                ),
              }}
            />
          </p>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md bg-primary px-4 py-2 text-white hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? t('auth.creatingAccount') : t('auth.registerTitle')}
        </button>
      </form>

      <div className="mt-6 text-center">
        <p className="text-sm text-muted-foreground">
          {t('auth.haveAccount')}{' '}
          <Link
            href="/auth/login"
            className="font-medium text-primary hover:text-primary"
          >
            {t('nav.signIn')}
          </Link>
        </p>
      </div>

      <div className="mt-4 text-center">
        <Link
          href="/"
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          {t('common.backToHome')}
        </Link>
      </div>
    </AuthLayout>
  )
}

export default function RegisterPage() {
  const { t } = useTranslation()
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary/5 to-primary/10">
          <div className="text-center text-muted-foreground">
            {t('common.loading')}
          </div>
        </div>
      }
    >
      <RegisterContent />
    </Suspense>
  )
}
