// Shared app shell: role-aware sidebar + topbar with notifications.
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { notificationApi } from '../api/index.js';
import { Modal } from '../components/common.jsx';

const NAV = {
  student: [
    { to: '/student', label: 'Dashboard', end: true },
    { to: '/student/profile', label: 'My Profile' },
    { to: '/student/drives', label: 'Drives' },
    { to: '/student/applications', label: 'My Applications' },
    { to: '/student/ai', label: 'AI Tools' },
    { to: '/student/announcements', label: 'Announcements' },
  ],
  company: [
    { to: '/company', label: 'Dashboard', end: true },
    { to: '/company/drives', label: 'My Drives' },
    { to: '/company/profile', label: 'Company Profile' },
  ],
  admin: [
    { to: '/admin', label: 'Dashboard', end: true },
    { to: '/admin/students', label: 'Students' },
    { to: '/admin/companies', label: 'Companies' },
    { to: '/admin/drives', label: 'Drives' },
    { to: '/admin/announcements', label: 'Announcements' },
    { to: '/admin/reports', label: 'Reports' },
  ],
};

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifs, setNotifs] = useState([]);

  const links = NAV[user?.role] || [];

  useEffect(() => {
    let active = true;
    const poll = () =>
      notificationApi.unreadCount().then((r) => active && setUnread(r.data.count)).catch(() => {});
    poll();
    const id = setInterval(poll, 30000);
    return () => { active = false; clearInterval(id); };
  }, []);

  async function openNotifs() {
    setNotifOpen(true);
    const r = await notificationApi.list({ limit: 15 });
    setNotifs(r.data.items.items || r.data.items || []);
  }
  async function markAll() {
    await notificationApi.markAllRead();
    setUnread(0);
    setNotifs((n) => n.map((x) => ({ ...x, read: true })));
  }
  function doLogout() { logout(); navigate('/login'); }

  const initials = (user?.name || '?')
    .split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  function toggleTheme() {
    const next = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('pms_theme', next ? 'dark' : 'light');
    setDark(next);
  }

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="hidden w-60 flex-col border-r border-gray-100 bg-white/70 p-4 backdrop-blur-xl md:flex">
        <div className="mb-6 px-2">
          <p className="text-lg font-bold text-brand-700">Placement Cell</p>
          <p className="text-xs capitalize text-gray-400">{user?.role} portal</p>
        </div>
        <nav className="flex flex-1 flex-col gap-1">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium ${
                  isActive ? 'bg-brand-50 text-brand-700' : 'text-gray-600 hover:bg-gray-100'
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
        <button onClick={doLogout} className="btn-ghost mt-4 justify-start gap-2">
          <span aria-hidden>⎋</span> Sign out
        </button>
      </aside>

      {/* Main */}
      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-gray-100 bg-white/80 px-6 py-3 backdrop-blur">
          <div className="md:hidden text-sm font-bold text-brand-700">Placement Cell</div>
          <div className="ml-auto flex items-center gap-3 sm:gap-4">
            <button onClick={toggleTheme} className="grid h-9 w-9 place-items-center rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-gray-700" title={dark ? 'Switch to light' : 'Switch to dark'}>
              {dark ? '☀️' : '🌙'}
            </button>
            <button onClick={openNotifs} className="relative grid h-9 w-9 place-items-center rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-gray-700" title="Notifications">
              🔔
              {unread > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
                  {unread}
                </span>
              )}
            </button>

            {/* User chip */}
            <div className="flex items-center gap-2.5 rounded-full border border-gray-100 bg-white py-1 pl-1 pr-2 shadow-soft sm:pr-3">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-xs font-bold text-white">
                {initials}
              </span>
              <div className="hidden leading-tight sm:block">
                <p className="text-sm font-semibold text-gray-800">{user?.name}</p>
                <p className="text-[11px] capitalize text-gray-400">{user?.role}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>

      <Modal open={notifOpen} onClose={() => setNotifOpen(false)} title="Notifications">
        <div className="mb-3 flex justify-end">
          <button onClick={markAll} className="text-sm text-brand-600 hover:underline">Mark all read</button>
        </div>
        <div className="space-y-2">
          {notifs.length === 0 && <p className="text-sm text-gray-500">No notifications.</p>}
          {notifs.map((n) => (
            <div key={n._id} className={`rounded-lg border p-3 text-sm ${n.read ? 'border-gray-200' : 'border-brand-200 bg-brand-50'}`}>
              <p className="font-medium text-gray-800">{n.title}</p>
              <p className="text-gray-500">{n.body}</p>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
