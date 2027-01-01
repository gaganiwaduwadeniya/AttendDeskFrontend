import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  createEmployeeRequest,
  getEmployeeRequest,
  updateEmployeeRequest,
} from '../../api/employees.api.js';
import { getApiErrorMessage, getApiFieldErrors } from '../../api/client.js';
import { AppShell } from '../../components/AppShell.jsx';
import { FeedbackBanner } from '../../components/FeedbackBanner.jsx';
import { TempPasswordModal } from '../../components/TempPasswordModal.jsx';

const INITIAL_FORM = {
  fullName: '',
  email: '',
  phone: '',
  department: '',
  designation: '',
  hourlyRate: '',
};

export function EmployeeFormPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(INITIAL_FORM);
  const [loadedId, setLoadedId] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(isEditing);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  useEffect(() => {
    if (Object.keys(fieldErrors).length) document.querySelector('form [aria-invalid="true"]')?.focus();
  }, [fieldErrors]);
  const [tempPasswordInfo, setTempPasswordInfo] = useState(null);

  useEffect(() => {
    if (!isEditing) return;

    let active = true;
    async function loadEmployee() {
      setLoading(true);
      setError('');
      try {
        const data = await getEmployeeRequest(id);
        if (!active) return;
        setLoadedId(id);
        setForm({
          fullName: data.employee.fullName || '',
          email: data.employee.email || '',
          phone: data.employee.phone || '',
          department: data.employee.department || '',
          designation: data.employee.designation || '',
          hourlyRate:
            data.employee.hourlyRate !== null && data.employee.hourlyRate !== undefined
              ? String(data.employee.hourlyRate)
              : '',
        });
      } catch (err) {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Could not load employee details.'));
      } finally {
        if (active) setLoading(false);
      }
    }

    loadEmployee();
    return () => {
      active = false;
    };
  }, [id, isEditing, attempt]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isEditing && loadedId !== id) return;
    setError('');
    setFieldErrors({});
    setSubmitting(true);

    const payload = {
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      department: form.department.trim(),
      designation: form.designation.trim(),
      hourlyRate: form.hourlyRate.trim() === '' ? null : Number(form.hourlyRate),
    };

    try {
      if (isEditing) {
        await updateEmployeeRequest(id, payload);
        navigate(`/admin/employees/${id}`, { replace: true });
      } else {
        const result = await createEmployeeRequest(payload);
        setTempPasswordInfo({
          employeeId: result.employee._id,
          employeeName: result.employee.fullName,
          employeeEmail: result.employee.email,
          temporaryPassword: result.temporaryPassword,
          emailStatus: result.emailStatus,
        });
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Please check the form and try again.'));
      setFieldErrors(getApiFieldErrors(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell
      title={isEditing ? 'Edit Employee' : 'Add Employee'}
      subtitle={
        isEditing
          ? 'Changing the work email signs the employee out. If setup is pending, reset their password after saving.'
          : 'A random temporary password will be generated once and shown after creation.'
      }
    >
      <div className="max-w-2xl rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        {loading ? (
          <div className="space-y-4">
            <div className="h-10 w-full animate-pulse rounded bg-slate-100" />
            <div className="h-10 w-full animate-pulse rounded bg-slate-100" />
            <div className="h-10 w-full animate-pulse rounded bg-slate-100" />
          </div>
        ) : isEditing && loadedId !== id ? (
          <div>
            <FeedbackBanner message={error} />
            <button type="button" onClick={() => setAttempt(value => value + 1)} className="mt-2 text-blue-700 underline">Retry</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <FeedbackBanner type="error" message={error} />
            <p className="text-sm text-slate-600">All fields are required unless marked optional.</p>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="fullName" className="block text-sm font-medium text-slate-700">
                  Full name
                </label>
                <input
                  id="fullName"
                  aria-invalid={Boolean(fieldErrors.fullName)}
                  aria-describedby={fieldErrors.fullName ? 'fullName-error' : undefined}
                  name="fullName"
                  type="text"
                  required
                  value={form.fullName}
                  onChange={handleChange}
                  placeholder="e.g. Nimal Perera"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
                {fieldErrors.fullName && (
                  <p id="fullName-error" className="mt-1 text-xs text-red-700">{fieldErrors.fullName}</p>
                )}
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                  Email address
                </label>
                <input
                  id="email"
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'email-error' : undefined}
                  name="email"
                  type="email"
                  required
                  value={form.email}
                  onChange={handleChange}
                  placeholder="nimal@company.com"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
                {fieldErrors.email && (
                  <p id="email-error" className="mt-1 text-xs text-red-700">{fieldErrors.email}</p>
                )}
              </div>

              <div>
                <label htmlFor="phone" className="block text-sm font-medium text-slate-700">
                  Phone number (optional)
                </label>
                <input
                  id="phone"
                  aria-invalid={Boolean(fieldErrors.phone)}
                  aria-describedby={fieldErrors.phone ? 'phone-error' : undefined}
                  name="phone"
                  type="tel"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="+94 77 123 4567"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
                {fieldErrors.phone && (
                  <p id="phone-error" className="mt-1 text-xs text-red-700">{fieldErrors.phone}</p>
                )}
              </div>

              <div>
                <label htmlFor="department" className="block text-sm font-medium text-slate-700">
                  Department
                </label>
                <input
                  id="department"
                  aria-invalid={Boolean(fieldErrors.department)}
                  aria-describedby={fieldErrors.department ? 'department-error' : undefined}
                  name="department"
                  type="text"
                  required
                  value={form.department}
                  onChange={handleChange}
                  placeholder="Engineering"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
                {fieldErrors.department && (
                  <p id="department-error" className="mt-1 text-xs text-red-700">{fieldErrors.department}</p>
                )}
              </div>

              <div>
                <label htmlFor="designation" className="block text-sm font-medium text-slate-700">
                  Designation
                </label>
                <input
                  id="designation"
                  aria-invalid={Boolean(fieldErrors.designation)}
                  aria-describedby={fieldErrors.designation ? 'designation-error' : undefined}
                  name="designation"
                  type="text"
                  required
                  value={form.designation}
                  onChange={handleChange}
                  placeholder="Software Engineer"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
                {fieldErrors.designation && (
                  <p id="designation-error" className="mt-1 text-xs text-red-700">{fieldErrors.designation}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="hourlyRate" className="block text-sm font-medium text-slate-700">
                  Hourly rate (LKR, optional)
                </label>
                <input
                  id="hourlyRate"
                  aria-invalid={Boolean(fieldErrors.hourlyRate)}
                  aria-describedby={fieldErrors.hourlyRate ? 'hourlyRate-error' : undefined}
                  name="hourlyRate"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.hourlyRate}
                  onChange={handleChange}
                  placeholder="e.g. 1500"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
                <p className="mt-1 text-xs text-slate-500">
                  Visible only to admins. Used to estimate gross pay in monthly reports.
                </p>
                {fieldErrors.hourlyRate && (
                  <p id="hourlyRate-error" className="mt-1 text-xs text-red-700">{fieldErrors.hourlyRate}</p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-5">
              <Link
                to={isEditing ? `/admin/employees/${id}` : '/admin/employees'}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting
                  ? 'Saving...'
                  : isEditing
                    ? 'Save Changes'
                    : 'Create Employee'}
              </button>
            </div>
          </form>
        )}
      </div>

      <TempPasswordModal
        open={Boolean(tempPasswordInfo)}
        employeeName={tempPasswordInfo?.employeeName}
        employeeEmail={tempPasswordInfo?.employeeEmail}
        temporaryPassword={tempPasswordInfo?.temporaryPassword}
        emailStatus={tempPasswordInfo?.emailStatus}
        onClose={() => {
          const createdId = tempPasswordInfo?.employeeId;
          setTempPasswordInfo(null);
          navigate(createdId ? `/admin/employees/${createdId}` : '/admin/employees', {
            replace: true,
          });
        }}
      />
    </AppShell>
  );
}
