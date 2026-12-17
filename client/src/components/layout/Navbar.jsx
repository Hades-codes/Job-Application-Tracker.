import { Link, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import Button from '../ui/Button.jsx';

const ROUTE_TITLES = {
  '/': 'Dashboard',
  '/applications': 'Applications',
  '/kanban': 'Kanban Board',
  '/analytics': 'Analytics',
  '/settings': 'Settings',
};

export default function Navbar({ onOpenSidebar }) {
  const { pathname } = useLocation();
  const pageTitle = pathname.startsWith('/applications/')
    ? 'Application Details'
    : ROUTE_TITLES[pathname] || 'Workspace';

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Open navigation menu"
          className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden text-slate-400 sm:inline">JobTrack</span>
          <span className="hidden text-slate-300 sm:inline" aria-hidden="true">
            /
          </span>
          <span className="truncate font-semibold text-slate-900">
            {pageTitle}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {pathname !== '/applications' && (
          <Link to="/applications">
            <Button variant="secondary" size="sm">
              Applications
            </Button>
          </Link>
        )}
      </div>
    </header>
  );
}
