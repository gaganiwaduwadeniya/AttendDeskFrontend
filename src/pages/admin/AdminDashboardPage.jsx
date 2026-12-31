import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  Clock,
  Plus,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { fetchDashboardSummaryRequest } from '../../api/dashboard.api.js';
import { fetchReportSummaryRequest } from '../../api/reports.api.js';
import { getApiErrorMessage } from '../../api/client.js';
import { AppShell } from '../../components/AppShell.jsx';
import { FeedbackBanner } from '../../components/FeedbackBanner.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import {
  APP_TIMEZONE,
  formatLkr,
  formatMonthLabel,
  getCurrentMonthInColombo,
} from '../../utils/dateTime.js';

export function AdminDashboardPage() {
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [month, setMonth] = useState(getCurrentMonthInColombo());
  const [reportSummary, setReportSummary] = useState(null);
  const [chartLoading, setChartLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      setSummaryLoading(true);
      try {
        const data = await fetchDashboardSummaryRequest();
        if (active) setSummary(data);
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Could not load dashboard summary.'));
      } finally {
        if (active) setSummaryLoading(false);
      }
    }
    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const loadMonthlySummary = useCallback(async (selectedMonth) => {
    setChartLoading(true);
    try {
      const data = await fetchReportSummaryRequest(selectedMonth);
      setReportSummary(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load monthly employee hours.'));
    } finally {
      setChartLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMonthlySummary(month);
  }, [month, loadMonthlySummary]);

  const chartData = (reportSummary?.items || []).map((item) => ({
    name: item.employeeCode || item.fullName,
    fullName: item.fullName,
    hours: item.totalHours,
    label: item.totalFormatted,
  }));

  const cards = summary
    ? [
        {
          label: 'Active employees',
          value: summary.activeEmployees,
          meta: 'Current roster',
          icon: Users,
          iconClass: 'bg-blue-50 text-blue-700',
        },
        {
          label: 'Checked in now',
          value: summary.checkedInNow,
          meta: 'Open sessions',
          icon: UserCheck,
          iconClass: 'bg-emerald-50 text-emerald-700',
        },
        {
          label: 'Hours today',
          value: summary.hoursTodayFormatted,
          meta: summary.todayWorkDate,
          icon: Clock,
          iconClass: 'bg-amber-50 text-amber-700',
        },
        {
          label: 'Hours this month',
          value: summary.hoursThisMonthFormatted,
          meta: formatMonthLabel(summary.currentMonth),
          icon: CalendarDays,
          iconClass: 'bg-slate-100 text-slate-700',
        },
      ]
    : [];

  return (
    <AppShell
      title="Dashboard"
      subtitle={`Overview of team attendance and completed hours (${APP_TIMEZONE}).`}
      actions={
        <Link
          to="/admin/employees/new"
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Employee</span>
        </Link>
      }
    >
      <div className="space-y-6">
        <FeedbackBanner type="error" message={error} onDismiss={() => setError('')} />

        {/* Summary KPI cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {summaryLoading
            ? Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="h-3.5 w-24 animate-pulse rounded bg-slate-200" />
                  <div className="mt-3 h-7 w-28 animate-pulse rounded bg-slate-200" />
                  <div className="mt-2 h-3 w-20 animate-pulse rounded bg-slate-100" />
                </div>
              ))
            : cards.map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.label}
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-xs font-medium text-slate-500">{card.label}</p>
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${card.iconClass}`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                    </div>
                    <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                      {card.value}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">{card.meta}</p>
                  </div>
                );
              })}
        </section>

        {/* Total hours per employee chart */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Total hours per employee
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Completed session hours for {formatMonthLabel(month)}
                {reportSummary ? ` · Team total ${reportSummary.totalFormatted}` : ''}
              </p>
            </div>

            <div>
              <label htmlFor="dashboard-month" className="block text-xs font-medium text-slate-600">
                Month
              </label>
              <input
                id="dashboard-month"
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="mt-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
          </div>

          {chartLoading ? (
            <div className="mt-6 h-64 w-full animate-pulse rounded-lg bg-slate-100" />
          ) : chartData.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-slate-900">No employees found</p>
              <p className="mt-1 text-xs text-slate-500">
                Add employees to see monthly hours compared here.
              </p>
            </div>
          ) : (
            <div className="mt-6 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="name"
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
                    labelFormatter={(_label, payload) => payload?.[0]?.payload?.fullName || ''}
                  />
                  <Bar dataKey="hours" fill="#1d4ed8" radius={[4, 4, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Employee monthly totals table */}
        {!chartLoading && reportSummary && reportSummary.items.length > 0 && (
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="flex flex-col gap-2 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Monthly summary</h3>
                <p className="mt-0.5 text-xs text-slate-500">{reportSummary.grossPayNote}</p>
              </div>
              <Link
                to={`/admin/reports?month=${reportSummary.month}`}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
              >
                <span>Open attendance reports</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                  <tr>
                    <th className="px-6 py-3">Employee</th>
                    <th className="px-6 py-3">Department</th>
                    <th className="px-6 py-3 text-right">Days</th>
                    <th className="px-6 py-3 text-right">Hours</th>
                    <th className="px-6 py-3 text-right">Est. Gross Pay</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {reportSummary.items.map((item) => (
                    <tr key={item.employeeId} className="hover:bg-slate-50/70">
                      <td className="px-6 py-3.5">
                        <Link
                          to={`/admin/reports?employeeId=${item.employeeId}&month=${reportSummary.month}`}
                          className="font-medium text-slate-900 hover:text-blue-700"
                        >
                          {item.fullName}
                        </Link>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs text-slate-500 tabular-nums">
                            {item.employeeCode}
                          </span>
                          {!item.isActive && (
                            <StatusBadge variant="danger" dot={false}>
                              Inactive
                            </StatusBadge>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-3.5 text-slate-600">{item.department}</td>
                      <td className="px-6 py-3.5 text-right font-mono text-slate-700 tabular-nums">
                        {item.daysWorked}
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono font-medium text-slate-900 tabular-nums">
                        {item.totalFormatted}
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                        {formatLkr(item.estimatedGrossPay)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
