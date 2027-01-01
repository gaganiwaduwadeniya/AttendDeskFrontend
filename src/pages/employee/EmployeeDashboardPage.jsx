import { useResource } from '../../hooks/useResource.js';
import { useEffect, useState } from 'react';
import { CalendarClock, Clock, History, LogIn, LogOut } from 'lucide-react';
import {
  checkInRequest,
  checkOutRequest,
  fetchTodayAttendanceRequest,
} from '../../api/attendance.api.js';
import { getApiErrorMessage } from '../../api/client.js';
import { AppShell } from '../../components/AppShell.jsx';
import { FeedbackBanner } from '../../components/FeedbackBanner.jsx';
import { ForcePasswordChangeModal } from '../../components/ForcePasswordChangeModal.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  APP_TIMEZONE,
  formatDateTimeInColombo,
  formatTimeInColombo,
  formatWorkDate,
  workDateInAppZone,
} from '../../utils/dateTime.js';

export function EmployeeDashboardPage() {
  const { user } = useAuth();
  const mustChangePassword = Boolean(user?.mustChangePassword);
  const [today, setToday] = useState(() => workDateInAppZone());
  const { data, error: refreshError, loading, retry } = useResource(
    mustChangePassword ? null : today, fetchTodayAttendanceRequest
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [clockLabel, setClockLabel] = useState('');

  useEffect(() => {
    const clock = new Intl.DateTimeFormat('en-LK', {
      timeZone: APP_TIMEZONE, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true,
    });
    function updateClock() {
      setClockLabel(clock.format(new Date()));
      setToday(workDateInAppZone());
    }
    updateClock();
    const timer = setInterval(updateClock, 1000);
    window.addEventListener('focus', retry);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', retry);
    };
  }, [retry]);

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
    } catch (err) {
      setError(err.response && err.response.status < 500
        ? getApiErrorMessage(err)
        : 'We could not confirm this punch. Check your refreshed sessions before trying again.');
    } finally {
      retry();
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
        <FeedbackBanner type="error" message={error} onDismiss={() => setError('')} />
        <FeedbackBanner type="success" message={feedback} onDismiss={() => setFeedback('')} />

        {refreshError && (
          <div>
            <FeedbackBanner message={refreshError} />
            <button className="mt-2 text-blue-700 underline" type="button" onClick={retry}>Retry attendance refresh</button>
          </div>
        )}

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
            <section
              className={`rounded-xl border p-6 shadow-xs transition-colors sm:p-8 ${
                data.isCheckedIn
                  ? 'border-emerald-200 bg-gradient-to-br from-emerald-50/40 via-white to-white'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <p className="text-xs font-medium text-slate-500">
                      {formatWorkDate(data.workDate)}
                      {' · '}
                      <span className="font-mono tabular-nums">{clockLabel}</span>
                    </p>
                    <StatusBadge
                      variant={data.isCheckedIn ? 'success' : 'neutral'}
                      pulse={data.isCheckedIn}
                    >
                      {data.isCheckedIn ? 'Active session' : 'Off clock'}
                    </StatusBadge>
                  </div>
                  <h2 className="mt-2.5 text-2xl font-semibold tracking-tight text-slate-900">
                    {data.isCheckedIn ? 'Currently checked in' : 'Ready to start your day?'}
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
                  className={`inline-flex min-h-14 w-full items-center justify-center gap-2.5 rounded-xl px-8 py-4 text-base font-semibold text-white shadow-xs transition-colors sm:w-auto sm:min-w-52 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap ${
                    data.isCheckedIn
                      ? 'bg-red-700 hover:bg-red-800'
                      : 'bg-blue-700 hover:bg-blue-800'
                  }`}
                >
                  {data.isCheckedIn ? (
                    <LogOut className="h-5 w-5 shrink-0" aria-hidden="true" />
                  ) : (
                    <LogIn className="h-5 w-5 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {submitting
                      ? 'Saving...'
                      : data.isCheckedIn
                        ? 'Check Out'
                        : 'Check In'}
                  </span>
                </button>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-4 border-t border-slate-200 pt-6 sm:grid-cols-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                    <Clock className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Today’s completed total</p>
                    <p className="mt-0.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                      {data.totalFormatted}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                    <History className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Sessions today</p>
                    <p className="mt-0.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                      {data.sessions.length}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                      data.isCheckedIn
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <CalendarClock className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Status</p>
                    <div className="mt-1.5">
                      <StatusBadge
                        variant={data.isCheckedIn ? 'success' : 'neutral'}
                        pulse={data.isCheckedIn}
                      >
                        {data.isCheckedIn ? 'Checked in' : 'Checked out'}
                      </StatusBadge>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Today's sessions */}
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
              <div className="border-b border-slate-200 px-6 py-4">
                <h3 className="text-base font-semibold text-slate-900">Today’s sessions</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Open sessions show “In progress” and are not counted in completed totals.
                </p>
              </div>

              {data.sessions.length === 0 ? (
                <div className="px-6 py-12 text-center">
                  <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                    <Clock className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-medium text-slate-900">No sessions recorded today</p>
                  <p className="mt-1 text-sm text-slate-500">
                    {data.isCheckedIn
                      ? 'Your active session started on an earlier date. Check out above when you finish.'
                      : 'Click Check In above to start your first session for ' + formatWorkDate(data.workDate) + '.'}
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
                            <div className="flex flex-wrap items-center gap-2">
                              <StatusBadge
                                variant={session.status === 'open' ? 'warning' : 'success'}
                                pulse={session.status === 'open'}
                              >
                                {session.status === 'open' ? 'Open' : 'Closed'}
                              </StatusBadge>
                              {session.closedBy === 'deactivation' && (
                                <span className="text-xs text-slate-500">Closed by admin</span>
                              )}
                            </div>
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
