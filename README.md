# AttendDesk web app

React 19, Vite, Tailwind CSS, React Router, Axios and Recharts. This is the web client for the [AttendDesk API](https://github.com/gaganiwaduwadeniya/AttendDeskBackend). The two repositories can be cloned into separate folders and run independently.

## Start locally

1. Use Node.js 22.23.2 with npm. Clone both repositories. In the API clone follow its README to install packages, configure an isolated Atlas database or MongoDB replica set, seed a disposable admin and start the backend on port 5000.
2. In this frontend directory run `npm ci`. The default display time zone is Asia/Colombo. If the API uses another zone, create a local `.env` using `.env.example` and set `VITE_APP_TIMEZONE` equal to its `APP_TIMEZONE`. All Vite variables are public. Keep secrets server-side.
3. Run `npm run dev`. Open [http://localhost:5173](http://localhost:5173) and sign in with the admin you seeded. Use that exact origin in the backend's `APP_ORIGIN`. The development server requires port 5173 and proxies `/api` to `http://localhost:5000`. Check [proxied health](http://localhost:5173/api/health) if requests fail.
4. Run `npm run lint`, `npm test` and `npm run build`. Oxlint checks source and tests. Node tests exercise date helpers and the built React application in jsdom with controlled HTTP responses. Charts still require visual checks in a real browser.

## Walkthrough

- **Admin** can search by name, filter active or inactive employees, create an employee, view and edit profiles, reset credentials and deactivate or reactivate access. Deactivation closes an open session and preserves history. Changing an email signs that employee out and cancels pending setup. Issue a reset after saving if needed.
- **First login** uses a temporary password shown once to the admin. Share it privately. The employee must change it before recording or viewing time. If the backend is configured for email, the employee may instead set a password through the emailed one-use link. Both methods expire after 24 hours and completing one cancels the other. A reset replaces both.
- **Employee** can start and finish multiple sessions, with one open at a time. Try two sessions and compare that day with My History. Completed time counts under the check-in date, including overnight work. Open sessions stay visible. Only days with completed sessions count as worked.
- **Reports** show hours by day and by employee, with CSV and PDF downloads for the selected person and month. Compare the employee code, month and completed totals in both downloads. The optional LKR gross pay estimate uses today's hourly rate for every month, with no overtime or deductions.

## How the UI handles state

The API client uses the relative `/api` prefix. The browser stores the HttpOnly cookie. AuthContext restores the account using `/auth/me` and includes its ID and token version on protected requests. The server checks that reference against the cookie. Other tabs receive a change signal with no credentials. The client rechecks on focus and clears protected views on a session change. Sign out everywhere revokes all sessions for that account. Use separate browser profiles when demonstrating two roles at once.

The shared data hook associates each response with its filters and retry attempt. Older responses cannot replace a newer result. The admin report enables download only for a matching employee and month. Admin chart code loads on demand. The shared dialog handles focus and scrolling. Escape dismisses cancellable dialogs. Mandatory password change keeps a sign-out action available.

## Production and troubleshooting

- For Vercel use this repository as the root, run `npm ci` and `npm run build`, and publish `dist`. The checked-in `vercel.json` forwards API traffic to a Railway service and routes other paths to `index.html`. Check the destination before deploying to any environment. A test deployment must use its own API and test data.
- The API needs the exact public HTTPS frontend origin. A write that returns 403 may indicate a mismatched host, scheme, port, AJAX header, role or unfinished password change. A 401 after an update can mean the client and API versions differ. Deploy the two components together and reload open tabs.
- `npm run preview` serves the production build locally on port 4173. If testing authenticated writes through preview, set the local backend origin to `http://localhost:4173` and restart it. Revert to the development origin before switching back.
- Check keyboard navigation, narrow screens, landscape orientation, 200% zoom and a long employee name. Confirm that confirmation dialogs focus Cancel, Tab stays inside the dialog, Escape restores focus and setup stays mandatory. Test delayed responses and inspect the selected person in both downloads using synthetic records.
