'use client'

import { useTranslation } from 'react-i18next'

export type ResendState = 'idle' | 'sending' | 'sent'

interface EmailVerificationNoticeProps {
  email: string
  resendState: ResendState
  resendError: string
  onResend: () => void
  footer?: React.ReactNode
}

// Explains that the account is unusable until the confirmation email is
// clicked, and offers a resend. Stateless: containers own the resend call.
export function EmailVerificationNotice({
  email,
  resendState,
  resendError,
  onResend,
  footer,
}: EmailVerificationNoticeProps) {
  const { t } = useTranslation()

  return (
    <div
      className="mb-4 rounded border border-warning/30 bg-warning/10 px-4 py-3"
      role="alert"
      data-testid="email-verification-notice"
    >
      <p className="font-medium text-warning">{t('auth.verifyEmailTitle')}</p>
      <p className="mt-1 text-sm text-warning">
        {t('auth.verifyEmailBody', { email })}
      </p>

      {resendState === 'sent' && (
        <p className="mt-2 text-sm text-success" role="status">
          {t('auth.verificationEmailSent', { email })}
        </p>
      )}
      {resendError && (
        <p className="mt-2 text-sm text-destructive" role="alert">
          {resendError}
        </p>
      )}

      <button
        type="button"
        onClick={onResend}
        disabled={resendState === 'sending'}
        className="mt-3 rounded-md border border-warning/40 bg-card px-3 py-1.5 text-sm font-medium text-warning hover:bg-warning/10 focus:outline-none focus:ring-2 focus:ring-warning disabled:cursor-not-allowed disabled:opacity-50"
      >
        {resendState === 'sending'
          ? t('auth.verificationEmailSending')
          : t('auth.resendVerificationEmail')}
      </button>

      {footer && <div className="mt-3 text-sm">{footer}</div>}
    </div>
  )
}
