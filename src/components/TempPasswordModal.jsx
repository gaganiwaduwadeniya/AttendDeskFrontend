import { Modal } from './Modal.jsx';
import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

export function TempPasswordModal({
  open,
  employeeName,
  employeeEmail,
  temporaryPassword,
  emailStatus,
  onClose,
}) {
  const [copied, setCopied] = useState(false);

  const [copyFailed, setCopyFailed] = useState(false);

  if (!open) return null;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(temporaryPassword);
      setCopyFailed(false);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      document.getElementById('temp-password-value')?.select();
      setCopied(false);
      setCopyFailed(true);
    }
  }

  return (
    <Modal
      onDismiss={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      aria-labelledby="temp-password-title"
    >
      <div className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-xl border border-slate-200 bg-white p-6">
        <h2 id="temp-password-title" className="text-lg font-semibold text-slate-900">
          Temporary password generated
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Share this password securely with <span className="font-medium text-slate-900">{employeeName}</span>
          {employeeEmail ? ` (${employeeEmail})` : ''}. It is shown once, expires in 24 hours and must be changed on first login.
        </p>

        {emailStatus && (
          <p
            className={`mt-3 rounded-lg border px-3 py-2 text-xs ${
              emailStatus.sent
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-amber-200 bg-amber-50 text-amber-800'
            }`}
          >
            {emailStatus.sent
              ? 'A one-use setup link was emailed. Completing either method cancels the other.'
              : `Email was not sent. ${emailStatus.reason || 'Share this password manually.'}`}
          </p>
        )}

        <div className="mt-5 flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
          <input
            id="temp-password-value"
            type="text"
            readOnly
            value={temporaryPassword}
            aria-label="Temporary password"
            className="min-w-0 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-sm font-medium text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="flex shrink-0 items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>

        {copyFailed && <p role="alert" className="mt-2 text-sm text-amber-800">Select and copy the password manually.</p>}
        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            Done
          </button>
        </div>
      </div>
    </Modal>
  );
}
