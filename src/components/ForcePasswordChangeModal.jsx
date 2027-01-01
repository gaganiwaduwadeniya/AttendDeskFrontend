import { Modal } from './Modal.jsx';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { changePasswordRequest } from '../api/auth.api.js';
import { getApiErrorMessage, getApiFieldErrors } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { FeedbackBanner } from './FeedbackBanner.jsx';

export function ForcePasswordChangeModal({ open, onSuccess }) {
  const { updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  useEffect(() => {
    if (Object.keys(fieldErrors).length) document.querySelector('form [aria-invalid="true"]')?.focus();
  }, [fieldErrors]);

  if (!open) return null;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setFieldErrors({});

    if (newPassword !== confirmPassword) {
      setFieldErrors({ confirmPassword: 'New passwords do not match.' });
      return;
    }

    setSubmitting(true);
    try {
      const data = await changePasswordRequest({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      updateUser(data.user);
      if (onSuccess) {
        onSuccess(data.user);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not update password.'));
      setFieldErrors(getApiFieldErrors(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignOut() {
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch {
      setError('Sign out failed. Please try again.');
    }
  }

  return (
    <Modal
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      aria-labelledby="force-password-title"
    >
      <div className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="force-password-title" className="text-lg font-semibold text-slate-900">
              Reset your temporary password
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              For your security, please set a new password before using your dashboard.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <FeedbackBanner type="error" message={error} />

          <div>
            <label
              htmlFor="modal-currentPassword"
              className="block text-sm font-medium text-slate-700"
            >
              Temporary password
            </label>
            <input
              id="modal-currentPassword"
              aria-invalid={Boolean(fieldErrors.currentPassword)}
              aria-describedby={fieldErrors.currentPassword ? 'modal-currentPassword-error' : undefined}
              type="password"
              autoComplete="current-password"
              required
              data-initial-focus
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
            {fieldErrors.currentPassword && (
              <p id="modal-currentPassword-error" className="mt-1 text-xs text-red-700">{fieldErrors.currentPassword}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="modal-newPassword"
              className="block text-sm font-medium text-slate-700"
            >
              New password
            </label>
            <input
              id="modal-newPassword"
              aria-invalid={Boolean(fieldErrors.newPassword)}
              aria-describedby={fieldErrors.newPassword ? 'modal-newPassword-error' : undefined}
              type="password"
              autoComplete="new-password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
            <p className="mt-1 text-xs text-slate-500">
              Minimum 8 characters, including a letter and a number. Maximum 72 UTF-8 bytes.
            </p>
            {fieldErrors.newPassword && (
              <p id="modal-newPassword-error" className="mt-1 text-xs text-red-700">{fieldErrors.newPassword}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="modal-confirmPassword"
              className="block text-sm font-medium text-slate-700"
            >
              Confirm new password
            </label>
            <input
              id="modal-confirmPassword"
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              aria-describedby={fieldErrors.confirmPassword ? 'modal-confirmPassword-error' : undefined}
              type="password"
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
            {fieldErrors.confirmPassword && (
              <p id="modal-confirmPassword-error" className="mt-1 text-xs text-red-700">{fieldErrors.confirmPassword}</p>
            )}
          </div>

          <div className="space-y-2.5 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Updating password...' : 'Update password'}
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              disabled={submitting}
              className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Sign out everywhere
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
