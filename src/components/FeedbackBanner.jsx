import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export function FeedbackBanner({ type = 'error', message, onDismiss }) {
  if (!message) return null;

  const isSuccess = type === 'success';
  const Icon = isSuccess ? CheckCircle2 : AlertCircle;
  const styles = isSuccess
    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
    : 'border-red-200 bg-red-50 text-red-800';
  const iconColor = isSuccess ? 'text-emerald-600' : 'text-red-600';
  const dismissHover = isSuccess ? 'hover:bg-emerald-100' : 'hover:bg-red-100';

  return (
    <div
      role={isSuccess ? 'status' : 'alert'}
      className={`flex items-start gap-2.5 rounded-lg border px-4 py-3 text-sm ${styles}`}
    >
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} aria-hidden="true" />
      <p className="flex-1">{message}</p>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className={`rounded p-0.5 transition-colors ${dismissHover}`}
          aria-label="Dismiss message"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
