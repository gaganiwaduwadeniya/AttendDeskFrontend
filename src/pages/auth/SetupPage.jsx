import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { Link } from 'react-router-dom';
import { setupPasswordRequest } from '../../api/auth.api.js';
import { getApiErrorMessage, getApiFieldErrors } from '../../api/client.js';
import { FeedbackBanner } from '../../components/FeedbackBanner.jsx';

export function SetupPage() {
  const { updateUser } = useAuth();
  const [token] = useState(() => window.location.hash.slice(1));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    window.history.replaceState(window.history.state, '', '/set-password');
  }, []);

  async function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const newPassword = fields.get('password');
    if (newPassword !== fields.get('confirm')) {
      setError('The passwords do not match.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await setupPasswordRequest({ token, newPassword });
      updateUser(null);
      setDone(true);
    } catch (err) {
      setError(getApiFieldErrors(err).newPassword || getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto max-w-md space-y-5 p-6 pt-16">
      <h1 className="text-2xl font-semibold">Set your AttendDesk password</h1>
      {done ? <p role="status">Your new password is ready. Sign in with your work email.</p>
        : !/^[a-f0-9]{64}$/.test(token) ? <p role="alert">Reopen the complete link from your setup email or request a reset.</p>
        : (
          <form onSubmit={submit} className="space-y-4">
            <p>Use at least eight characters, including a letter and a number. The maximum is 72 UTF-8 bytes.</p>
            <FeedbackBanner message={error} />
            {['password', 'confirm'].map(name => (
              <label key={name} className="block text-sm font-medium">
                {name === 'password' ? 'New password' : 'Confirm new password'}
                <input name={name} type="password" required minLength={8} autoComplete="new-password"
                  className="mt-2 block w-full rounded-lg border border-slate-300 bg-white p-3" />
              </label>
            ))}
            <button className="w-full rounded-lg bg-blue-700 p-3 text-white" disabled={saving}>
              {saving ? 'Saving…' : 'Save password'}
            </button>
          </form>
        )}
      <Link className="block text-blue-700 underline" to="/login">Go to sign in</Link>
    </main>
  );
}
