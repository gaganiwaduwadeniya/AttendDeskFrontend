import { useCallback, useEffect, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { fetchAttendanceHistoryRequest } from '../../api/attendance.api.js';
import { getApiErrorMessage } from '../../api/client.js';
import { AppShell } from '../../components/AppShell.jsx';
import { FeedbackBanner } from '../../components/FeedbackBanner.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import {
  APP_TIMEZONE,
  formatMonthLabel,
  formatTimeInColombo,
  formatWorkDate,
  getCurrentMonthInColombo,
} from '../../utils/dateTime.js';

export function MyHistoryPage() {
  const [month, setMonth] = useState(getCurrentMonthInColombo());
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHistory = useCallback(async (selectedMonth) => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchAttendanceHistoryRequest(selectedMonth);
      setHistory(result);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load attendance history.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory(month);
  }, [month, loadHistory]);

  return (
    <AppShell
      title="My History"
      subtitle={`Review your daily sessions and monthly completed hours (${APP_TIMEZONE}).`}
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-end sm:justify-between">
          <div>
            <label htmlFor="history-month" className="block text-sm font-medium text-slate-700">
              Select month
            </label>
            <input
              id="history-month"
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="mt-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          {history && !loading && (
            <div className="flex flex-wrap items-baseline gap-6">
              <div>
                <p className="text-xs text-slate-500">Days worked</p>
                <p className="font-mono text-xl font-semibold text-slate-900 tabular-nums">
                  {history.totalDaysWorked}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Monthly total</p>
                <p className="font-mono text-xl font-semibold text-slate-900 tabular-nums">
                  {history.totalFormatted}
                </p>
              </div>
            </div>
          )}
        </div>

        <FeedbackBanner type="error" message={error} onDismiss={() => setError('')} />

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
            <div className="h-5 w-48 animate-pulse rounded bg-slate-200" />
            <div className="h-10 w-full animate-pulse rounded bg-slate-200" />
            <div className="h-10 w-full animate-pulse rounded bg-slate-200" />
          </div>
        ) : history && history.days.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center shadow-xs">
            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              <CalendarDays className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="text-base font-medium text-slate-900">No attendance records</p>
            <p className="mt-1 text-sm text-slate-500">
              No check-in sessions were found for {formatMonthLabel(month)}.
            </p>
          </div>
        ) : history ? (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                  <tr>
                    <th className="px-6 py-3">Work Date</th>
                    <th className="px-6 py-3">Sessions (Check In – Check Out)</th>
                    <th className="px-6 py-3 text-right">Daily Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {history.days.map((day) => (
                    <tr key={day.workDate} className="align-top hover:bg-slate-50/70">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <p className="font-medium text-slate-900">{formatWorkDate(day.workDate)}</p>
                        <p className="font-mono text-xs text-slate-500 tabular-nums">{day.workDate}</p>
                      </td>
                      <td className="px-6 py-4">
                        <ul className="space-y-1.5">
                          {day.sessions.map((session) => (
                            <li key={session._id} className="flex flex-wrap items-center gap-x-2 text-xs text-slate-700">
                              <span className="font-mono tabular-nums text-slate-900">
                                {formatTimeInColombo(session.checkIn)}
                              </span>
                              <span aria-hidden="true" className="text-slate-400">–</span>
                              <span className="font-mono tabular-nums text-slate-900">
                                {session.checkOut ? formatTimeInColombo(session.checkOut) : 'Open'}
                              </span>
                              <span aria-hidden="true" className="text-slate-300">·</span>
                              {session.status === 'open' ? (
                                <StatusBadge variant="warning" pulse>
                                  {session.durationFormatted}
                                </StatusBadge>
                              ) : (
                                <span className="font-mono text-slate-600 tabular-nums">
                                  {session.durationFormatted}
                                </span>
                              )}
                              {session.closedBy === 'deactivation' && (
                                <span className="text-slate-500">(Closed on deactivation)</span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </td>
                      <td className="px-6 py-4 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {day.totalFormatted}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t border-slate-200 bg-slate-50">
                  <tr>
                    <td colSpan={2} className="px-6 py-3.5 text-sm font-semibold text-slate-900">
                      Monthly Total ({formatMonthLabel(history.month)})
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono text-sm font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {history.totalFormatted}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
