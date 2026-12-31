import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, FileBarChart } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { listEmployeesRequest } from '../../api/employees.api.js';
import {
  exportAttendanceReportRequest,
  fetchAttendanceReportRequest,
} from '../../api/reports.api.js';
import { getApiErrorMessage } from '../../api/client.js';
import { AppShell } from '../../components/AppShell.jsx';
import { FeedbackBanner } from '../../components/FeedbackBanner.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import {
  APP_TIMEZONE,
  formatLkr,
  formatMonthLabel,
  formatTimeInColombo,
  formatWorkDate,
  getCurrentMonthInColombo,
} from '../../utils/dateTime.js';

export function AttendanceReportPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [employees, setEmployees] = useState([]);
  const [employeesLoading, setEmployeesLoading] = useState(true);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(searchParams.get('employeeId') || '');
  const [month, setMonth] = useState(searchParams.get('month') || getCurrentMonthInColombo());
  const [report, setReport] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [exportingFormat, setExportingFormat] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadAllEmployees() {
      setEmployeesLoading(true);
      try {
        const collected = [];
        let currentPage = 1;
        let totalPages = 1;

        while (currentPage <= totalPages) {
          const data = await listEmployeesRequest({ status: 'all', page: currentPage, limit: 100 });
          collected.push(...data.items);
          totalPages = data.pagination.totalPages;
          currentPage += 1;
        }

        if (!active) return;
        collected.sort((a, b) =>
          String(a.employeeId || '').localeCompare(String(b.employeeId || ''), undefined, {
            numeric: true,
            sensitivity: 'base',
          })
        );
        setEmployees(collected);
      } catch (err) {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Could not load employee list.'));
      } finally {
        if (active) setEmployeesLoading(false);
      }
    }

    loadAllEmployees();
    return () => {
      active = false;
    };
  }, []);

  const loadReport = useCallback(async (employeeId, selectedMonth) => {
    if (!employeeId || !selectedMonth) {
      setReport(null);
      return;
    }

    setReportLoading(true);
    setError('');
    try {
      const data = await fetchAttendanceReportRequest({
        employeeId,
        month: selectedMonth,
      });
      setReport(data);
    } catch (err) {
      setReport(null);
      setError(getApiErrorMessage(err, 'Could not load attendance report.'));
    } finally {
      setReportLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedEmployeeId) {
      setReport(null);
      setSearchParams({ month }, { replace: true });
      return;
    }
    setSearchParams({ employeeId: selectedEmployeeId, month }, { replace: true });
    loadReport(selectedEmployeeId, month);
  }, [selectedEmployeeId, month, loadReport, setSearchParams]);

  async function handleExport(format) {
    if (!report) return;
    setExportingFormat(format);
    setError('');
    try {
      await exportAttendanceReportRequest({
        employeeId: report.employee._id,
        month: report.month,
        format,
      });
    } catch (err) {
      setError(getApiErrorMessage(err, `Could not export ${format.toUpperCase()} report.`));
    } finally {
      setExportingFormat('');
    }
  }

  const dailyChartData = (report?.days || []).map((day) => ({
    day: day.workDate.slice(8),
    workDate: day.workDate,
    hours: Math.round((day.totalSeconds / 3600) * 100) / 100,
    label: day.totalFormatted,
  }));

  return (
    <AppShell
      title="Attendance Report"
      subtitle={`View monthly attendance for any active or deactivated employee (${APP_TIMEZONE}).`}
      actions={
        report ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={Boolean(exportingFormat)}
              onClick={() => handleExport('csv')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{exportingFormat === 'csv' ? 'Exporting...' : 'CSV'}</span>
            </button>
            <button
              type="button"
              disabled={Boolean(exportingFormat)}
              onClick={() => handleExport('pdf')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-xs font-medium text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{exportingFormat === 'pdf' ? 'Exporting...' : 'PDF'}</span>
            </button>
          </div>
        ) : null
      }
    >
      <div className="space-y-6">
        <FeedbackBanner type="error" message={error} onDismiss={() => setError('')} />

        {/* Employee and month pickers */}
        <section className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:grid-cols-2 lg:max-w-2xl">
          <div>
            <label htmlFor="report-employee" className="block text-sm font-medium text-slate-700">
              Employee
            </label>
            <select
              id="report-employee"
              value={selectedEmployeeId}
              onChange={(e) => setSelectedEmployeeId(e.target.value)}
              disabled={employeesLoading || employees.length === 0}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 disabled:bg-slate-100"
            >
              {employees.length === 0 ? (
                <option value="">No employees available</option>
              ) : (
                <>
                  <option value="">Select an employee</option>
                  {employees.map((employee) => (
                    <option key={employee._id} value={employee._id}>
                      {employee.fullName} ({employee.employeeId})
                      {employee.isActive ? '' : ' — Inactive'}
                    </option>
                  ))}
                </>
              )}
            </select>
          </div>

          <div>
            <label htmlFor="report-month" className="block text-sm font-medium text-slate-700">
              Month
            </label>
            <input
              id="report-month"
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>
        </section>

        {reportLoading || employeesLoading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
            <div className="h-6 w-56 animate-pulse rounded bg-slate-200" />
            <div className="h-10 w-full animate-pulse rounded bg-slate-100" />
            <div className="h-10 w-full animate-pulse rounded bg-slate-100" />
          </div>
        ) : !report ? (
          <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center shadow-xs">
            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              <FileBarChart className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="text-base font-medium text-slate-900">Select an employee to view report</p>
            <p className="mt-1 text-sm text-slate-500">
              Monthly sessions and total hours will appear here.
            </p>
          </div>
        ) : (
          <>
            {/* Employee summary + estimated gross pay */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-mono text-xs text-slate-500 tabular-nums">
                      {report.employee.employeeId}
                    </p>
                    <StatusBadge variant={report.employee.isActive ? 'success' : 'danger'}>
                      {report.employee.isActive ? 'Active' : 'Inactive'}
                    </StatusBadge>
                  </div>
                  <h2 className="mt-1.5 text-xl font-semibold text-slate-900">
                    {report.employee.fullName}
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-600">
                    {report.employee.department} · {report.employee.designation} · {report.employee.email}
                  </p>
                </div>

                <div className="flex flex-wrap items-baseline gap-6">
                  <div>
                    <p className="text-xs text-slate-500">Days worked</p>
                    <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                      {report.totalDaysWorked}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Monthly total</p>
                    <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                      {report.totalFormatted}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:items-baseline sm:justify-between">
                <div className="flex flex-wrap items-baseline gap-6">
                  <div>
                    <p className="text-xs text-slate-500">Hourly rate</p>
                    <p className="font-mono text-sm font-medium text-slate-900 tabular-nums">
                      {formatLkr(report.hourlyRate)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Estimated gross pay</p>
                    <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {formatLkr(report.estimatedGrossPay)}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-slate-500">{report.grossPayNote}</p>
              </div>
            </section>

            {/* Daily hours chart */}
            {dailyChartData.length > 0 && (
              <section className="rounded-xl border border-slate-200 bg-white p-6">
                <h3 className="text-base font-semibold text-slate-900">Daily hours</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Completed hours per work date in {formatMonthLabel(report.month)}
                </p>
                <div className="mt-4 h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dailyChartData} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis
                        dataKey="day"
                        tick={{ fill: '#475569', fontSize: 12 }}
                        axisLine={{ stroke: '#cbd5e1' }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: '#475569', fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                        unit="h"
                      />
                      <Tooltip
                        cursor={{ fill: '#f1f5f9' }}
                        contentStyle={{
                          borderRadius: '8px',
                          border: '1px solid #e2e8f0',
                          fontSize: '12px',
                        }}
                        formatter={(_value, _name, item) => [item.payload.label, 'Completed']}
                        labelFormatter={(_label, payload) =>
                          formatWorkDate(payload?.[0]?.payload?.workDate)
                        }
                      />
                      <Bar dataKey="hours" fill="#1d4ed8" radius={[4, 4, 0, 0]} maxBarSize={36} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>
            )}

            {/* Daily breakdown table */}
            {report.days.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center shadow-xs">
                <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                  <FileBarChart className="h-5 w-5" aria-hidden="true" />
                </div>
                <p className="text-base font-medium text-slate-900">No attendance records</p>
                <p className="mt-1 text-sm text-slate-500">
                  {report.employee.fullName} has no sessions recorded for {formatMonthLabel(report.month)}.
                </p>
              </div>
            ) : (
              <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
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
                      {report.days.map((day) => (
                        <tr key={day.workDate} className="align-top hover:bg-slate-50/70">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <p className="font-medium text-slate-900">{formatWorkDate(day.workDate)}</p>
                            <p className="font-mono text-xs text-slate-500 tabular-nums">{day.workDate}</p>
                          </td>
                          <td className="px-6 py-4">
                            <ul className="space-y-1.5">
                              {day.sessions.map((session) => (
                                <li
                                  key={session._id}
                                  className="flex flex-wrap items-center gap-x-2 text-xs text-slate-700"
                                >
                                  <span className="font-mono text-slate-900 tabular-nums">
                                    {formatTimeInColombo(session.checkIn)}
                                  </span>
                                  <span aria-hidden="true" className="text-slate-400">–</span>
                                  <span className="font-mono text-slate-900 tabular-nums">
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
                          Monthly Total ({formatMonthLabel(report.month)})
                        </td>
                        <td className="px-6 py-3.5 text-right font-mono text-sm font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                          {report.totalFormatted}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
