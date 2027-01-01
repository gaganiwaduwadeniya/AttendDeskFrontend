import { before, test } from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { build } from 'vite';
import { JSDOM } from 'jsdom';

let bundle;
before(async () => {
  // One in-memory script for jsdom. The production build still splits admin charts.
  const result = await build({
    logLevel: 'error', build: { write: false, rollupOptions: { output: { inlineDynamicImports: true } } },
  });
  bundle = result.output.find(item => item.type === 'chunk' && item.isEntry).code;
});

const admin = { _id: '9'.repeat(24), role: 'admin', fullName: 'Review Admin', tokenVersion: 1 };
const person = (digit, fullName) => ({
  _id: digit.repeat(24), role: 'employee', fullName, employeeId: 'EMP-000' + digit,
  tokenVersion: 1, isActive: true,
});
const alex = person('1', 'Alex Example');
const bob = person('2', 'Bob Example');
const today = { sessions: [], workDate: '2027-01-01', isCheckedIn: false, totalFormatted: '0h 00m' };
const failure = { status: 503, message: 'Temporary service error' };

async function waitFor(condition) {
  for (let i = 0; i < 250; i++) {
    if (condition()) return;
    await sleep(20);
  }
  assert.fail('Timeout waiting for ' + condition);
}

function open(t, path, user, respond) {
  const dom = new JSDOM('<!doctype html><html lang="en"><body><div id="root"></div></body></html>', {
    url: 'https://local.test' + path, runScripts: 'outside-only', pretendToBeVisual: true,
  });
  const w = dom.window;
  t.after(() => w.close());
  Object.assign(w, { TextEncoder, TextDecoder, Request, Response, Headers, ReadableStream,
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    ResizeObserver: class { observe() {} unobserve() {} disconnect() {} },
  });
  const calls = [];
  w.XMLHttpRequest = class extends w.EventTarget {
    onloadend = null;
    headers = {};
    open(method, url) { this.method = method; this.url = new URL(url, w.location.href); }
    setRequestHeader(key, value) { this.headers[key.toLowerCase()] = value; }
    getAllResponseHeaders() { return 'content-type: application/json\r\n'; }
    abort() { this.aborted = true; }
    async send(data) {
      this.body = data && JSON.parse(data);
      calls.push(this);
      const { pathname } = this.url;
      const out = pathname === '/api/auth/me' ? (user ? { user } : {status: 401}) : await respond(pathname, this);
      if (this.aborted) return;
      this.status = out.status || 200;
      this.responseText = JSON.stringify(this.status >= 400 ? out : { success: true, data: out });
      this.readyState = 4;
      this.onloadend();
    }
  };
  w.eval(bundle);
  const q = selector => w.document.querySelector(selector);
  const button = label => [...w.document.querySelectorAll('button')].find(b => b.textContent.trim() === label);
  function change(selector, value) {
    const el = q(selector);
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, value);
    el.dispatchEvent(new w.Event('input', { bubbles: true }));
    el.dispatchEvent(new w.Event('change', { bubbles: true }));
  }
  return { w, calls, q, button, change, text: () => w.document.body.textContent };
}

test('an independent tab restores identity and a storage signal clears the old view', async t => {
  const ui = open(t, '/employee/dashboard', alex, () => today);
  await waitFor(() => ui.calls.length);
  assert.equal(ui.calls[0].url.pathname, '/api/auth/me');
  await waitFor(() => ui.button('Check In'));
  assert.equal(ui.calls.at(-1).headers['x-attenddesk-session'], alex._id + '.1');
  ui.w.dispatchEvent(new ui.w.StorageEvent('storage', {key: 'attenddesk_auth_change'}));
  await waitFor(() => ui.q('#password'));
  assert.ok(!ui.text().includes(alex.fullName));
});

test('a failed punch remains visible through a successful refresh', async t => {
  const ui = open(t, '/employee/dashboard', alex, path => path.endsWith('check-in') ? failure : today);
  await waitFor(() => ui.button('Check In'));
  ui.button('Check In').click();
  await waitFor(() => ui.calls.filter(c => c.url.pathname.endsWith('/today')).length >= 2);
  await waitFor(() => ui.button('Check In'));
  assert.ok(ui.q('[role=alert]')?.textContent);
});

test('latest selection wins and no previous export is available while loading', async t => {
  const slow = Promise.withResolvers();
  const report = employee => ({ employee, month: '2027-01', days: [], totalDaysWorked: 0, totalFormatted: '0h 00m' });
  const ui = open(t, '/admin/reports?employeeId=' + alex._id + '&month=2027-01', admin, (path, req) => {
    if (path.startsWith('/api/employees')) return { items: [alex, bob] };
    return req.url.searchParams.get('employeeId') === bob._id ? slow.promise : report(alex);
  });
  await waitFor(() => ui.button('CSV') && ui.q('main h2')?.textContent === alex.fullName);
  ui.change('#report-employee', bob._id);
  await waitFor(() => ui.calls.some(req => req.url.searchParams.get('employeeId') === bob._id));
  assert.ok(!ui.button('CSV') || ui.button('CSV').disabled);
  assert.ok(!ui.button('PDF') || ui.button('PDF').disabled);
  ui.change('#report-employee', alex._id);
  await waitFor(() => ui.q('main h2')?.textContent === alex.fullName);
  slow.resolve(report(bob));
  await sleep(100);
  assert.equal(ui.q('main h2').textContent, alex.fullName);
  ui.change('#report-month', '');
  await waitFor(() => !ui.button('CSV'));
});

test('a failed profile load never exposes a blank editable form', async t => {
  const ui = open(t, '/admin/employees/' + alex._id + '/edit', admin, () => failure);
  await waitFor(() => ui.q('[role=alert]'));
  assert.equal(ui.button('Save Changes'), undefined);
  assert.ok(ui.button('Retry'));
});

test('deactivation starts on cancel and Escape restores the opener', async t => {
  const ui = open(t, '/admin/employees', admin, () => ({items:[alex],pagination:{total:1,page:1,totalPages:1}}));
  await waitFor(() => ui.button('Deactivate'));
  const opener = ui.button('Deactivate');
  opener.focus();
  opener.click();
  await waitFor(() => ui.button('Cancel') && ui.w.document.activeElement === ui.button('Cancel'));
  assert.equal(ui.q('#root').inert, true);
  ui.w.document.dispatchEvent(new ui.w.KeyboardEvent('keydown', {key:'Escape'}));
  await waitFor(() => !ui.q('[role=dialog]'));
  assert.equal(ui.w.document.activeElement, opener);
});

test('revoked session clears the rows on a protected screen', async t => {
  const ui = open(t, '/employee/history', alex, () => ({status:401,message:'Sign in again'}));
  await waitFor(() => ui.q('#password'));
  assert.ok(!ui.q('#history-month'));
});

test('a one-use link submits through the setup form and leaves no token in the address', async t => {
  const token = 'a'.repeat(64);
  const ui = open(t, '/set-password#' + token, null, () => ({}));
  await waitFor(() => ui.button('Save password') && !ui.w.location.hash);
  ui.change('[name=password]', 'FixtureOnly42');
  ui.change('[name=confirm]', 'FixtureOnly42');
  ui.button('Save password').click();
  await waitFor(() => ui.q('[role=status]'));
  assert.equal(ui.calls.find(call => call.url.pathname.endsWith('/setup-password')).body.token, token);
});

test('the mandatory dialog blocks punches until a successful password change issues a new version', async t => {
  const ui = open(t, '/employee/dashboard', { ...alex, mustChangePassword: true }, path =>
    path.endsWith('/change-password') ? { user: { ...alex, tokenVersion: 2 } } : today);
  await waitFor(() => ui.q('#modal-currentPassword') && ui.w.document.activeElement === ui.q('#modal-currentPassword'));
  ui.w.document.dispatchEvent(new ui.w.KeyboardEvent('keydown', { key: 'Escape' }));
  assert.ok(ui.button('Sign out everywhere'));
  assert.ok(!ui.calls.some(call => call.url.pathname.includes('/attendance/')));
  ui.change('#modal-currentPassword', 'FixtureInitial9');
  ui.change('#modal-newPassword', 'FixtureChanged7');
  ui.change('#modal-confirmPassword', 'FixtureChanged7');
  ui.button('Update password').click();
  await waitFor(() => ui.button('Check In'));
  assert.equal(ui.calls.at(-1).headers['x-attenddesk-session'], alex._id + '.2');
  assert.equal(ui.q('#root').inert, false);
});

test('an overnight open session only offers checkout', async t => {
  const ui = open(t, '/employee/dashboard', alex, () => ({
    ...today, isCheckedIn: true, openSession: { workDate:'2026-12-31', checkIn:'2026-12-31T18:00:00Z' },
  }));
  await waitFor(() => ui.button('Check Out'));
  assert.match(ui.text(), /earlier date/);
  assert.ok(!ui.text().includes('Check In'));
});

test('an invalid employee field is focused and linked to its message', async t => {
  const ui = open(t, '/admin/employees/new', admin, () => ({
    status: 400, message: 'Check the form', errors: [{ field: 'fullName', message: 'Name required' }],
  }));
  await waitFor(() => ui.button('Create Employee'));
  ui.button('Create Employee').click();
  await waitFor(() => ui.w.document.activeElement === ui.q('#fullName'));
  const input = ui.q('#fullName');
  assert.equal(input.getAttribute('aria-invalid'), 'true');
  assert.equal(ui.q('#' + input.getAttribute('aria-describedby')).textContent, 'Name required');
});

test('a dashboard month failure removes the previous month and pay row', async t => {
  let firstMonth;
  const ui = open(t, '/admin/dashboard', admin, (path, req) => {
    if (path.endsWith('/dashboard/summary')) return {};
    const month = req.url.searchParams.get('month');
    firstMonth ??= month;
    return month === firstMonth ? {
      month, totalFormatted: '7h 30m', items: [{
        employeeId: alex._id, fullName: alex.fullName, totalFormatted: '7h 30m',
        totalHours: 7.5, estimatedGrossPay: 3750, daysWorked: 1,
      }],
    } : failure;
  });
  await waitFor(() => ui.text().includes(alex.fullName));
  ui.change('#dashboard-month', firstMonth === '2026-12' ? '2026-11' : '2026-12');
  await waitFor(() => ui.button('Retry summary'));
  assert.ok(!ui.text().includes(alex.fullName));
  assert.ok(!ui.text().includes('7h 30m'));
});

test('switching filters cancels a download already in flight', async t => {
  const slow = Promise.withResolvers();
  const ui = open(t, '/admin/reports?employeeId=' + alex._id + '&month=2027-01', admin, (path, req) => {
    if (path.endsWith('/options')) return { items: [alex, bob] };
    if (path.endsWith('/export')) return slow.promise;
    return { employee: alex, month: req.url.searchParams.get('month'), days: [] };
  });
  await waitFor(() => ui.button('PDF'));
  ui.button('PDF').click();
  await waitFor(() => ui.calls.at(-1).url.pathname.endsWith('/export'));
  const request = ui.calls.at(-1);
  ui.change('#report-month', '2026-12');
  await waitFor(() => ui.calls.at(-1).url.searchParams.get('month') === '2026-12');
  assert.equal(request.aborted, true);
  slow.resolve({});
  await waitFor(() => ui.button('PDF') && !ui.button('PDF').disabled);
});
