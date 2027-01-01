import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { changePasswordRequest } from '../../api/auth.api.js';
import { getApiErrorMessage, getApiFieldErrors } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { getHomePathForUser } from '../../utils/dateTime.js';
import { AppShell } from '../../components/AppShell.jsx';
import { FeedbackBanner } from '../../components/FeedbackBanner.jsx';

export function ChangePasswordPage() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  useEffect(() => {
    if (Object.keys(fieldErrors).length) document.querySelector('form [aria-invalid="true"]')?.focus();
  }, [fieldErrors]);

  const forcedChange = Boolean(user?.mustChangePassword);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setFieldErrors({});

    if (newPassword !== confirmPassword) {
      setFieldErrors({ confirmPassword: 'New passwords do not match.' });
      return;
    }

    setSubmitting(true);
    try {
      const data = await changePasswordRequest({ currentPassword, newPassword });
      updateUser(data.user);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess('Password updated successfully.');

      if (forcedChange) {
        navigate(getHomePathForUser(data.user), { replace: true });
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not update password.'));
      setFieldErrors(getApiFieldErrors(err));
    } finally {
      setSubmitting(false);
    }
  }

  const formContent = (
    <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
      <h2 className="text-xl font-semibold text-slate-900">
        {forcedChange ? 'Set a new password' : 'Update password'}
      </h2>
      <p className="mt-1.5 text-sm text-slate-600">
        {forcedChange
          ? 'You are signed in with a temporary password. Choose a new password to continue.'
          : 'Use at least 8 characters with a letter and a number. Maximum 72 UTF-8 bytes.'}
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
        <FeedbackBanner type="error" message={error} />
        <FeedbackBanner type="success" message={success} />

        <div>
          <label htmlFor="currentPassword" className="block text-sm font-medium text-slate-700">
            Current password
          </label>
          <input
            id="currentPassword"
            aria-invalid={Boolean(fieldErrors.currentPassword)}
            aria-describedby={fieldErrors.currentPassword ? 'currentPassword-error' : undefined}
            type="password"
            autoComplete="current-password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
          {fieldErrors.currentPassword && (
            <p id="currentPassword-error" className="mt-1 text-xs text-red-700">{fieldErrors.currentPassword}</p>
          )}
        </div>

        <div>
          <label htmlFor="newPassword" className="block text-sm font-medium text-slate-700">
            New password
          </label>
          <input
            id="newPassword"
            aria-invalid={Boolean(fieldErrors.newPassword)}
            aria-describedby={fieldErrors.newPassword ? 'newPassword-error' : undefined}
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
            <p id="newPassword-error" className="mt-1 text-xs text-red-700">{fieldErrors.newPassword}</p>
          )}
        </div>

        <div>
          <label htmlFor="confirmPassword" className="block text-sm font-medium text-slate-700">
            Confirm new password
          </label>
          <input
            id="confirmPassword"
            aria-invalid={Boolean(fieldErrors.confirmPassword)}
            aria-describedby={fieldErrors.confirmPassword ? 'confirmPassword-error' : undefined}
            type="password"
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
          {fieldErrors.confirmPassword && (
            <p id="confirmPassword-error" className="mt-1 text-xs text-red-700">{fieldErrors.confirmPassword}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Updating password...' : 'Change password'}
        </button>

        {forcedChange && (
          <button
            type="button"
            onClick={async () => {
              try {
                await logout();
                navigate('/login', { replace: true });
              } catch {
                setError('Sign out failed. Please try again.');
              }
            }}
            className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            Sign out everywhere
          </button>
        )}
      </form>
    </div>
  );

  // Hide the main navigation sidebar until the forced temporary password change is complete
  if (forcedChange) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
        <p className="mb-4 text-sm font-semibold text-blue-700">AttendDesk</p>
        {formContent}
      </div>
    );
  }

  return (
    <AppShell
      title="Change Password"
      subtitle="Update your account password. Changing it refreshes your active session."
    >
      {formContent}
    </AppShell>
  );
}
