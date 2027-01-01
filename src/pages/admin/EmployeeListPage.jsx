import { useResource } from '../../hooks/useResource.js';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import {
  activateEmployeeRequest,
  deactivateEmployeeRequest,
  listEmployeesRequest,
  resetEmployeePasswordRequest,
} from '../../api/employees.api.js';
import { getApiErrorMessage } from '../../api/client.js';
import { AppShell } from '../../components/AppShell.jsx';
import { ConfirmDialog } from '../../components/ConfirmDialog.jsx';
import { FeedbackBanner } from '../../components/FeedbackBanner.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { TempPasswordModal } from '../../components/TempPasswordModal.jsx';

const STATUS_TABS = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

export function EmployeeListPage() {
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [confirmState, setConfirmState] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [tempPasswordInfo, setTempPasswordInfo] = useState(null);

  const load = useCallback(() => listEmployeesRequest({
    search: searchQuery, status: statusFilter, page, limit: 10,
  }), [searchQuery, statusFilter, page]);
  const list = useResource(JSON.stringify([searchQuery, statusFilter, page]), load);
  const employees = list.data?.items || [];
  const pagination = list.data?.pagination;
  const loading = list.loading;

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  async function handleConfirmAction() {
    if (!confirmState) return;
    setActionLoading(true);
    setError('');
    setFeedback('');

    try {
      const { type, employee } = confirmState;
      if (type === 'deactivate') {
        const result = await deactivateEmployeeRequest(employee._id);
        setFeedback(
          result.closedOpenSession
            ? `${employee.fullName} was deactivated and their open session was closed.`
            : `${employee.fullName} was deactivated.`
        );
      } else if (type === 'activate') {
        await activateEmployeeRequest(employee._id);
        setFeedback(`${employee.fullName} was reactivated.`);
      } else if (type === 'reset') {
        const result = await resetEmployeePasswordRequest(employee._id);
        setTempPasswordInfo({
          employeeName: result.employee.fullName,
          employeeEmail: result.employee.email,
          temporaryPassword: result.temporaryPassword,
          emailStatus: result.emailStatus,
        });
      }
      setConfirmState(null);
      if (type !== 'reset' && statusFilter !== 'all' && employees.length === 1 && page > 1) {
        setPage(value => value - 1);
      }
      list.retry();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Action could not be completed.'));
      setConfirmState(null);
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <AppShell
      title="Employees"
      subtitle="Manage employee profiles, access status, and password resets."
      actions={
        <Link
          to="/admin/employees/new"
          className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Employee</span>
        </Link>
      }
    >
      <div className="space-y-5">
        <FeedbackBanner type="error" message={error} onDismiss={() => setError('')} />
        <FeedbackBanner type="success" message={feedback} onDismiss={() => setFeedback('')} />

        {/* Search and segmented status filter */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by employee name..."
              aria-label="Search employees by name"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div
            className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1 self-start sm:self-auto"
            role="group"
            aria-label="Filter by status"
          >
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.value}
                  aria-pressed={statusFilter === tab.value}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.value);
                  setPage(1);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  statusFilter === tab.value
                    ? 'bg-white text-slate-900'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Employee table */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          {list.error ? (
            <div className="p-4">
              <FeedbackBanner message={list.error} />
              <button type="button" onClick={list.retry} className="mt-2 text-blue-700 underline">Retry</button>
            </div>
          ) : loading ? (
            <div className="space-y-3 p-6">
              <div className="h-9 w-full animate-pulse rounded bg-slate-100" />
              <div className="h-9 w-full animate-pulse rounded bg-slate-100" />
              <div className="h-9 w-full animate-pulse rounded bg-slate-100" />
            </div>
          ) : employees.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-base font-medium text-slate-900">No employees found</p>
              <p className="mt-1 text-sm text-slate-500">
                {searchQuery || statusFilter !== 'all'
                  ? 'Try adjusting your search or status filter.'
                  : 'Add your first employee to get started.'}
              </p>
              {!searchQuery && statusFilter === 'all' && (
                <Link
                  to="/admin/employees/new"
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Add Employee</span>
                </Link>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="employee-table w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                  <tr>
                    <th className="px-5 py-3">ID</th>
                    <th className="px-5 py-3">Employee</th>
                    <th className="px-5 py-3">Department / Designation</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {employees.map((employee) => (
                    <tr key={employee._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {employee.employeeId}
                      </td>
                      <td className="px-5 py-3.5">
                        <Link
                          to={`/admin/employees/${employee._id}`}
                          className="font-medium text-slate-900 hover:text-blue-700"
                        >
                          {employee.fullName}
                        </Link>
                        <p className="text-xs text-slate-500">{employee.email}</p>
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">
                        <span>{employee.department}</span>
                        <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>
                        <span className="text-slate-500">{employee.designation}</span>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge variant={employee.isActive ? 'success' : 'danger'}>
                            {employee.isActive ? 'Active' : 'Inactive'}
                          </StatusBadge>
                          {employee.isActive && employee.mustChangePassword && (
                            <StatusBadge variant="warning" dot={false}>
                              Temp password
                            </StatusBadge>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1 text-xs font-medium">
                          <Link
                            to={`/admin/employees/${employee._id}`}
                            className="rounded-md px-2 py-1 text-slate-700 transition-colors hover:bg-slate-100 hover:text-blue-700"
                          >
                            View
                          </Link>
                          <Link
                            to={`/admin/employees/${employee._id}/edit`}
                            className="rounded-md px-2 py-1 text-slate-700 transition-colors hover:bg-slate-100 hover:text-blue-700"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => setConfirmState({ type: 'reset', employee })}
                            className="rounded-md px-2 py-1 text-slate-700 transition-colors hover:bg-slate-100 hover:text-blue-700"
                          >
                            Reset password
                          </button>
                          {employee.isActive ? (
                            <button
                              type="button"
                              onClick={() => setConfirmState({ type: 'deactivate', employee })}
                              className="rounded-md px-2 py-1 text-red-700 transition-colors hover:bg-red-50 hover:text-red-800"
                            >
                              Deactivate
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmState({ type: 'activate', employee })}
                              className="rounded-md px-2 py-1 text-emerald-700 transition-colors hover:bg-emerald-50 hover:text-emerald-800"
                            >
                              Activate
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loading && pagination?.total > 0 && (
            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs text-slate-600">
              <span className="tabular-nums">
                Showing {employees.length} of {pagination.total} employees · Page {pagination.page} of {pagination.totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-md border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-md border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(confirmState)}
        loading={actionLoading}
        variant={confirmState?.type === 'deactivate' ? 'danger' : 'primary'}
        title={
          confirmState?.type === 'deactivate'
            ? 'Deactivate employee?'
            : confirmState?.type === 'activate'
              ? 'Activate employee?'
              : 'Reset employee password?'
        }
        description={
          confirmState?.type === 'deactivate'
            ? `${confirmState.employee.fullName} will no longer be able to sign in. Any open check-in session will be closed automatically.`
            : confirmState?.type === 'activate'
              ? `${confirmState.employee.fullName} will be able to sign in again with their existing password.`
              : `A new temporary password will be generated for ${confirmState?.employee.fullName}. Their current sessions will be signed out and they must change it at next login.`
        }
        confirmLabel={
          confirmState?.type === 'deactivate'
            ? 'Deactivate'
            : confirmState?.type === 'activate'
              ? 'Activate'
              : 'Reset Password'
        }
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmState(null)}
      />

      <TempPasswordModal
        open={Boolean(tempPasswordInfo)}
        employeeName={tempPasswordInfo?.employeeName}
        employeeEmail={tempPasswordInfo?.employeeEmail}
        temporaryPassword={tempPasswordInfo?.temporaryPassword}
        emailStatus={tempPasswordInfo?.emailStatus}
        onClose={() => setTempPasswordInfo(null)}
      />
    </AppShell>
  );
}
