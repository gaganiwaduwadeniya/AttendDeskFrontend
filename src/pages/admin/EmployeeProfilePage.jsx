import { useResource } from '../../hooks/useResource.js';
import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  activateEmployeeRequest,
  deactivateEmployeeRequest,
  getEmployeeRequest,
  resetEmployeePasswordRequest,
} from '../../api/employees.api.js';
import { getApiErrorMessage } from '../../api/client.js';
import { formatDateTimeInColombo, formatLkr } from '../../utils/dateTime.js';
import { AppShell } from '../../components/AppShell.jsx';
import { ConfirmDialog } from '../../components/ConfirmDialog.jsx';
import { FeedbackBanner } from '../../components/FeedbackBanner.jsx';
import { TempPasswordModal } from '../../components/TempPasswordModal.jsx';

export function EmployeeProfilePage() {
  const { id } = useParams();
  return <EmployeeProfile key={id} id={id} />;
}

function EmployeeProfile({ id }) {
  const load = useCallback(() => getEmployeeRequest(id), [id]);
  const profile = useResource(id, load);
  const [updated, setEmployee] = useState(null);
  const employee = updated || profile.data?.employee;
  const loading = profile.loading;
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [confirmType, setConfirmType] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [tempPasswordInfo, setTempPasswordInfo] = useState(null);

  async function handleConfirm() {
    if (!employee || !confirmType) return;
    setActionLoading(true);
    setError('');
    setFeedback('');

    try {
      if (confirmType === 'deactivate') {
        const result = await deactivateEmployeeRequest(employee._id);
        setEmployee(result.employee);
        setFeedback(
          result.closedOpenSession
            ? 'Employee deactivated and open attendance session closed.'
            : 'Employee deactivated.'
        );
      } else if (confirmType === 'activate') {
        const result = await activateEmployeeRequest(employee._id);
        setEmployee(result.employee);
        setFeedback('Employee reactivated.');
      } else if (confirmType === 'reset') {
        const result = await resetEmployeePasswordRequest(employee._id);
        setEmployee(result.employee);
        setTempPasswordInfo({
          employeeName: result.employee.fullName,
          employeeEmail: result.employee.email,
          temporaryPassword: result.temporaryPassword,
          emailStatus: result.emailStatus,
        });
      }
      setConfirmType(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Action could not be completed.'));
      setConfirmType(null);
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <AppShell
      title="Employee Profile"
      actions={
        <Link
          to="/admin/employees"
          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
        >
          Back to list
        </Link>
      }
    >
      <div className="space-y-6">
        <FeedbackBanner type="error" message={error || profile.error} />
        {profile.error && <button type="button" onClick={profile.retry} className="text-blue-700 underline">Retry</button>}
        <FeedbackBanner type="success" message={feedback} />

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 space-y-4">
            <div className="h-6 w-52 animate-pulse rounded bg-slate-200" />
            <div className="h-4 w-72 animate-pulse rounded bg-slate-100" />
          </div>
        ) : employee ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
            <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="font-mono text-xs text-slate-500 tabular-nums">
                  {employee.employeeId}
                  {' · '}
                  <span
                    className={
                      employee.isActive
                        ? 'font-sans font-medium text-emerald-700'
                        : 'font-sans font-medium text-red-700'
                    }
                  >
                    {employee.isActive ? 'Active' : 'Inactive'}
                  </span>
                </p>
                <h2 className="mt-1.5 text-2xl font-semibold text-slate-900">{employee.fullName}</h2>
                <p className="mt-1 text-sm text-slate-600">
                  {employee.designation} · {employee.department}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={`/admin/reports?employeeId=${employee._id}`}
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap"
                >
                  Attendance Report
                </Link>
                <Link
                  to={`/admin/employees/${employee._id}/edit`}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  Edit
                </Link>
              </div>
            </div>

            <dl className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <dt className="text-xs text-slate-500">Email address</dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">{employee.email}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Phone</dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">
                  {employee.phone || 'Not provided'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Password status</dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">
                  {employee.mustChangePassword
                    ? 'Temporary password (must change on login)'
                    : 'Set by employee'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Hourly rate (admin only)</dt>
                <dd className="mt-1 font-mono text-sm font-medium text-slate-900 tabular-nums">
                  {employee.hourlyRate !== null && employee.hourlyRate !== undefined
                    ? `${formatLkr(employee.hourlyRate)} / hr`
                    : 'Not set'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Created</dt>
                <dd className="mt-1 font-mono text-sm text-slate-700 tabular-nums">
                  {formatDateTimeInColombo(employee.createdAt)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Last updated</dt>
                <dd className="mt-1 font-mono text-sm text-slate-700 tabular-nums">
                  {formatDateTimeInColombo(employee.updatedAt)}
                </dd>
              </div>
            </dl>

            <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-slate-200 pt-6">
              <button
                type="button"
                onClick={() => setConfirmType('reset')}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Reset Password
              </button>
              {employee.isActive ? (
                <button
                  type="button"
                  onClick={() => setConfirmType('deactivate')}
                  className="rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                >
                  Deactivate Account
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmType('activate')}
                  className="rounded-lg border border-emerald-200 bg-white px-4 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
                >
                  Activate Account
                </button>
              )}
            </div>
          </div>
        ) : null}
      </div>

      <ConfirmDialog
        open={Boolean(confirmType)}
        loading={actionLoading}
        variant={confirmType === 'deactivate' ? 'danger' : 'primary'}
        title={
          confirmType === 'deactivate'
            ? 'Deactivate employee?'
            : confirmType === 'activate'
              ? 'Activate employee?'
              : 'Reset employee password?'
        }
        description={
          confirmType === 'deactivate'
            ? `${employee?.fullName} will no longer be able to sign in. Any open check-in session will be closed automatically.`
            : confirmType === 'activate'
              ? `${employee?.fullName} will regain access using their existing password.`
              : `Generate a new temporary password for ${employee?.fullName}? Active sessions will be invalidated.`
        }
        confirmLabel={
          confirmType === 'deactivate'
            ? 'Deactivate'
            : confirmType === 'activate'
              ? 'Activate'
              : 'Reset Password'
        }
        onConfirm={handleConfirm}
        onCancel={() => setConfirmType(null)}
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
