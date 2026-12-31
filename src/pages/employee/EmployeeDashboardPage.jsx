import { useCallback, useEffect, useState } from 'react';
import {
  checkInRequest,
  checkOutRequest,
  fetchTodayAttendanceRequest,
} from '../../api/attendance.api.js';
import { getApiErrorMessage } from '../../api/client.js';
import { AppShell } from '../../components/AppShell.jsx';
import { FeedbackBanner } from '../../components/FeedbackBanner.jsx';
import { ForcePasswordChangeModal } from '../../components/ForcePasswordChangeModal.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  APP_TIMEZONE,
  formatDateTimeInColombo,
  formatTimeInColombo,
  formatWorkDate,
} from '../../utils/dateTime.js';

export function EmployeeDashboardPage() {
  const { user } = useAuth();
  const mustChangePassword = Boolean(user?.mustChangePassword);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [clockLabel, setClockLabel] = useState('');

  const loadToday = useCallback(async () => {
    setError('');
    try {
      const result = await fetchTodayAttendanceRequest();
      setData(result);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load today’s attendance.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (mustChangePassword) {
      setLoading(false);
      return;
    }
    setLoading(true);
    loadToday();
  }, [loadToday, mustChangePassword]);

  useEffect(() => {
    function updateClock() {
      setClockLabel(
        new Intl.DateTimeFormat('en-LK', {
          timeZone: APP_TIMEZONE,
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        }).format(new Date())
      );
    }
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  async function handleToggleAttendance() {
    if (!data) return;
    setError('');
    setFeedback('');
    setSubmitting(true);

    try {
      if (data.isCheckedIn) {
        await checkOutRequest();
        setFeedback('Checked out successfully.');
      } else {
        await checkInRequest();
        setFeedback('Checked in successfully.');
      }
      await loadToday();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to update attendance.'));
      await loadToday();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell
      title="Dashboard"
      subtitle={`Times are shown in ${APP_TIMEZONE}. Sessions crossing midnight count toward the check-in date.`}
    >
      <ForcePasswordChangeModal
        open={mustChangePassword}
        onSuccess={() => setFeedback('Password updated successfully. Welcome to your dashboard!')}
      />
      <div className="space-y-6">
        <FeedbackBanner type="error" message={error} />
        <FeedbackBanner type="success" message={feedback} />

        {mustChangePassword ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-sm font-medium text-slate-900">
              Password update required
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Complete the password reset popup to access your attendance dashboard.
            </p>
          </div>
        ) : loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8">
            <div className="h-5 w-40 animate-pulse rounded bg-slate-200" />
            <div className="mt-4 h-12 w-48 animate-pulse rounded-lg bg-slate-200" />
          </div>
        ) : data ? (
          <>
            {/* Dominant check-in/check-out anchor */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    {formatWorkDate(data.workDate)}
                    {' · '}
                    <span className="font-mono tabular-nums">{clockLabel}</span>
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
                    {data.isCheckedIn ? 'Currently checked in' : 'Not checked in'}
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600">
                    {data.isCheckedIn && data.openSession
                      ? `Open session started ${formatDateTimeInColombo(data.openSession.checkIn)}.`
                      : 'Press Check In when you start your work session.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleToggleAttendance}
                  disabled={submitting}
                  className={`min-h-14 w-full rounded-xl px-10 py-4 text-base font-semibold text-white transition-colors sm:w-auto sm:min-w-52 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap ${
                    data.isCheckedIn
                      ? 'bg-red-700 hover:bg-red-800'
                      : 'bg-blue-700 hover:bg-blue-800'
                  }`}
                >
                  {submitting
                    ? 'Saving...'
                    : data.isCheckedIn
                      ? 'Check Out'
                      : 'Check In'}
                </button>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-4 border-t border-slate-200 pt-6 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-slate-500">Today’s completed total</p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                    {data.totalFormatted}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Sessions today</p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                    {data.sessions.length}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Status</p>
                  <p
                    className={`mt-1 text-base font-semibold ${
                      data.isCheckedIn ? 'text-emerald-700' : 'text-slate-700'
                    }`}
                  >
                    {data.isCheckedIn ? 'Checked in' : 'Checked out'}
                  </p>
                </div>
              </div>
            </section>

            {/* Today's sessions */}
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-6 py-4">
                <h3 className="text-base font-semibold text-slate-900">Today’s sessions</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Open sessions show “In progress” and are not counted in completed totals.
                </p>
              </div>

              {data.sessions.length === 0 ? (
                <div className="px-6 py-10 text-center">
                  <p className="text-sm font-medium text-slate-900">No sessions recorded today</p>
                  <p className="mt-1 text-sm text-slate-500">
                    Click Check In above to start your first session for {formatWorkDate(data.workDate)}.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                      <tr>
                        <th className="px-6 py-3">Session</th>
                        <th className="px-6 py-3">Check In</th>
                        <th className="px-6 py-3">Check Out</th>
                        <th className="px-6 py-3">Status</th>
                        <th className="px-6 py-3 text-right">Duration</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {data.sessions.map((session, index) => (
                        <tr key={session._id} className="hover:bg-slate-50/70">
                          <td className="px-6 py-3.5 font-mono text-slate-700 tabular-nums">
                            #{index + 1}
                          </td>
                          <td className="px-6 py-3.5 font-mono text-slate-900 tabular-nums whitespace-nowrap">
                            {formatTimeInColombo(session.checkIn)}
                          </td>
                          <td className="px-6 py-3.5 font-mono text-slate-700 tabular-nums whitespace-nowrap">
                            {session.checkOut ? formatTimeInColombo(session.checkOut) : '—'}
                          </td>
                          <td className="px-6 py-3.5">
                            <span
                              className={
                                session.status === 'open'
                                  ? 'font-medium text-amber-700'
                                  : 'font-medium text-emerald-700'
                              }
                            >
                              {session.status === 'open' ? 'Open' : 'Closed'}
                            </span>
                            {session.closedBy === 'deactivation' && (
                              <span className="text-xs text-slate-500"> · Closed by admin</span>
                            )}
                          </td>
                          <td className="px-6 py-3.5 text-right font-mono font-medium text-slate-900 tabular-nums whitespace-nowrap">
                            {session.durationFormatted}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        ) : null}
      </div>
    </AppShell>
  );
}
