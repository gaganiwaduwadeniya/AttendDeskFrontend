export const APP_TIMEZONE = import.meta.env?.VITE_APP_TIMEZONE || 'Asia/Colombo';

export function formatTimeInColombo(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-LK', {
    timeZone: APP_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(date);
}

export function formatDateTimeInColombo(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-LK', {
    timeZone: APP_TIMEZONE,
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

export function formatWorkDate(workDate) {
  if (!workDate) return '—';
  const [year, month, day] = workDate.split('-').map(Number);
  if (!year || !month || !day) return workDate;
  const date = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return new Intl.DateTimeFormat('en-LK', {
    timeZone: 'UTC',
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function getCurrentMonthInColombo() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(new Date());
  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  return `${year}-${month}`;
}

export function formatMonthLabel(monthValue) {
  if (!monthValue || !/^\d{4}-\d{2}$/.test(monthValue)) return monthValue || '';
  const [year, month] = monthValue.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, 15, 12, 0, 0));
  return new Intl.DateTimeFormat('en-LK', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'long',
  }).format(date);
}

export function formatLkr(amount) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return 'Not set';
  }
  return `LKR ${Number(amount).toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function getHomePathForUser(user) {
  if (!user) return '/login';
  if (user.role === 'employee') return '/employee/dashboard';
  if (user.mustChangePassword) return '/change-password';
  return '/admin/dashboard';
}

export function workDateInAppZone(date = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: APP_TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(date);
}

export function formatCheckout(session) {
  if (!session.checkOut) return 'Open';
  return workDateInAppZone(new Date(session.checkOut)) === session.workDate
    ? formatTimeInColombo(session.checkOut)
    : formatDateTimeInColombo(session.checkOut);
}
