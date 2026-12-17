import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  Briefcase,
  Kanban,
  LayoutDashboard,
  Moon,
  Settings,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext.jsx';

const PRIMARY_NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/applications', label: 'Applications', icon: Briefcase },
  { to: '/kanban', label: 'Kanban Board', icon: Kanban },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
];

export default function Sidebar({ isOpen, onClose }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#13121B]/60 backdrop-blur-[2px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col justify-between border-r border-[#C7C4D8]/60 bg-[#F5F2FF] p-5 text-[#1B1B24] transition-transform duration-200 ease-out dark:border-[#464555]/60 dark:bg-[#1B1B24] dark:text-[#E4E1EE] lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col gap-7">
          <div className="flex items-center justify-between px-1">
            <NavLink
              to="/"
              onClick={onClose}
              className="flex items-center gap-3 whitespace-nowrap shrink-0"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#3525CD] text-white shadow-sm dark:bg-[#C3C0FF] dark:text-[#1D00A5]">
                <Zap className="h-5 w-5" />
              </div>
              <span className="font-display text-lg font-bold tracking-tight text-[#1B1B24] dark:text-[#E4E1EE]">
                JobTrack
              </span>
            </NavLink>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation menu"
              className="rounded-[10px] p-1.5 text-[#464555] transition hover:bg-[#E3E0F4] hover:text-[#1B1B24] dark:text-[#C7C4D8] dark:hover:bg-[#2A2933] dark:hover:text-[#E4E1EE] lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex flex-col gap-1" aria-label="Primary navigation">
            {PRIMARY_NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-semibold whitespace-nowrap transition duration-150 ${
                    isActive
                      ? 'bg-white text-[#3525CD] shadow-xs dark:bg-[#2A2933] dark:text-[#C3C0FF]'
                      : 'text-[#464555] hover:bg-[#EAE6F4] hover:text-[#1B1B24] dark:text-[#C7C4D8] dark:hover:bg-[#1F1F28] dark:hover:text-[#E4E1EE]'
                  }`
                }
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex flex-col gap-1 border-t border-[#C7C4D8]/50 pt-4 dark:border-[#464555]/50">
          <NavLink
            to="/settings"
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-semibold whitespace-nowrap transition duration-150 ${
                isActive
                  ? 'bg-white text-[#3525CD] shadow-xs dark:bg-[#2A2933] dark:text-[#C3C0FF]'
                  : 'text-[#464555] hover:bg-[#EAE6F4] hover:text-[#1B1B24] dark:text-[#C7C4D8] dark:hover:bg-[#1F1F28] dark:hover:text-[#E4E1EE]'
              }`
            }
          >
            <Settings className="h-5 w-5 shrink-0" />
            <span>Settings</span>
          </NavLink>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex items-center justify-between gap-3 rounded-[10px] px-3 py-2.5 text-sm font-semibold text-[#464555] whitespace-nowrap transition duration-150 hover:bg-[#EAE6F4] hover:text-[#1B1B24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3525CD] dark:text-[#C7C4D8] dark:hover:bg-[#1F1F28] dark:hover:text-[#E4E1EE] dark:focus-visible:ring-[#C3C0FF]"
          >
            <span className="flex items-center gap-3">
              {isDark ? (
                <Sun className="h-5 w-5 shrink-0 text-[#C3C0FF]" />
              ) : (
                <Moon className="h-5 w-5 shrink-0 text-[#3525CD]" />
              )}
              <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
            </span>
          </button>
        </div>
      </aside>
    </>
  );
}
