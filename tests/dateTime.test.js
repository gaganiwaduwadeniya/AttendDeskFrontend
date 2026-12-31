import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatLkr,
  formatMonthLabel,
  formatWorkDate,
  getCurrentMonthInColombo,
  getHomePathForUser,
} from '../src/utils/dateTime.js';

describe('getHomePathForUser', () => {
  it('routes unauthenticated users to /login', () => {
    assert.equal(getHomePathForUser(null), '/login');
  });

  it('routes employees to /employee/dashboard even when mustChangePassword is true', () => {
    assert.equal(
      getHomePathForUser({ role: 'employee', mustChangePassword: true }),
      '/employee/dashboard'
    );
    assert.equal(
      getHomePathForUser({ role: 'employee', mustChangePassword: false }),
      '/employee/dashboard'
    );
  });

  it('routes admins to /change-password when mustChangePassword is true, otherwise dashboard', () => {
    assert.equal(
      getHomePathForUser({ role: 'admin', mustChangePassword: true }),
      '/change-password'
    );
    assert.equal(
      getHomePathForUser({ role: 'admin', mustChangePassword: false }),
      '/admin/dashboard'
    );
  });
});

describe('Formatting helpers', () => {
  it('formats LKR amounts and handles empty values', () => {
    assert.equal(formatLkr(null), 'Not set');
    assert.equal(formatLkr(undefined), 'Not set');
    assert.equal(formatLkr(250), 'LKR 250.00');
  });

  it('formats work dates and month labels', () => {
    assert.equal(formatWorkDate(''), '—');
    assert.match(formatWorkDate('2026-12-31'), /2026/);
    assert.match(formatMonthLabel('2026-12'), /December/);
    assert.match(formatMonthLabel('2026-12'), /2026/);
  });

  it('returns current month in YYYY-MM format', () => {
    assert.match(getCurrentMonthInColombo(), /^\d{4}-\d{2}$/);
  });
});
