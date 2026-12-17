import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, Plus, Search } from 'lucide-react';
import Button from '../ui/Button.jsx';

const ROUTE_TITLES = {
  '/': 'Dashboard',
  '/applications': 'Applications',
  '/kanban': 'Kanban Board',
  '/analytics': 'Analytics',
  '/settings': 'Settings',
};

export default function Navbar({ onOpenSidebar, onOpenQuickAdd }) {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const searchInputRef = useRef(null);
  const [query, setQuery] = useState('');

  const pageTitle = pathname.startsWith('/applications/')
    ? 'Application Details'
    : ROUTE_TITLES[pathname] || 'Workspace';

  useEffect(() => {
    const params = new URLSearchParams(search);
    setQuery(params.get('search') || '');
  }, [search]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      navigate(`/applications?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/applications');
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#C7C4D8]/60 bg-[#FCF8FF]/95 px-4 backdrop-blur-sm dark:border-[#464555]/60 dark:bg-[#13121B]/95 sm:px-6 lg:px-8">
      {/* Mobile left: menu + page title */}
      <div className="flex min-w-0 items-center gap-3 lg:hidden">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Open navigation menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#C7C4D8] bg-white text-[#1B1B24] transition duration-150 hover:bg-[#F5F2FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3525CD] dark:border-[#464555] dark:bg-[#1F1F28] dark:text-[#E4E1EE] dark:hover:bg-[#2A2933] dark:focus-visible:ring-[#C3C0FF]"
        >
          <Menu className="h-5 w-5" />
        </button>
        <span className="font-display truncate text-lg font-semibold text-[#1B1B24] dark:text-[#E4E1EE]">
          {pageTitle}
        </span>
      </div>

      {/* Desktop left: Cmd+K Search Bar */}
      <form
        role="search"
        onSubmit={handleSearchSubmit}
        className="relative hidden w-full max-w-md items-center rounded-[10px] border border-[#C7C4D8] bg-white transition focus-within:border-[#3525CD] focus-within:ring-2 focus-within:ring-[#3525CD]/20 dark:border-[#464555] dark:bg-[#1F1F28] dark:focus-within:border-[#C3C0FF] dark:focus-within:ring-[#C3C0FF]/20 lg:flex"
      >
        <Search
          aria-hidden="true"
          className="pointer-events-none ml-3.5 h-4 w-4 shrink-0 text-[#464555] dark:text-[#C7C4D8]"
        />
        <input
          ref={searchInputRef}
          type="search"
          aria-label="Search applications or press Cmd+K"
          placeholder="Search roles, companies, or press Cmd+K..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full border-0 bg-transparent py-2 pr-12 pl-2.5 text-sm text-[#1B1B24] placeholder:text-[#777587] focus:outline-none focus:ring-0 dark:text-[#E4E1EE] dark:placeholder:text-[#C7C4D8]/70"
        />
        <kbd className="font-mono pointer-events-none absolute right-3 text-xs font-medium text-[#777587] dark:text-[#C7C4D8]">
          ⌘K
        </kbd>
      </form>

      {/* Right Action */}
      <div className="flex shrink-0 items-center gap-3">
        {pathname !== '/applications' && (
          <Link to="/applications" className="lg:hidden">
            <Button variant="secondary" size="sm">
              Applications
            </Button>
          </Link>
        )}

        <Button
          variant="primary"
          size="md"
          onClick={onOpenQuickAdd}
          className="hidden lg:inline-flex"
        >
          <Plus className="h-4 w-4" />
          Quick Add Application
        </Button>
      </div>
    </header>
  );
}
