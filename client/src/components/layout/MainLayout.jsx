import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  BarChart3,
  Briefcase,
  Kanban,
  LayoutDashboard,
} from 'lucide-react';
import Sidebar from './Sidebar.jsx';
import Navbar from './Navbar.jsx';
import Modal from '../ui/Modal.jsx';
import ApplicationForm from '../applications/ApplicationForm.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { createApplication } from '../../services/applicationService.js';
import { emitApplicationsUpdated } from '../../utils/applicationConstants.js';

const MOBILE_TABS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/applications', label: 'Roles', icon: Briefcase },
  { to: '/kanban', label: 'Kanban', icon: Kanban },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
];

export default function MainLayout() {
  const { notifySuccess, notifyError } = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const handleOpenQuickAdd = () => {
    setFormError('');
    setIsQuickAddOpen(true);
  };

  const handleQuickAddSubmit = async (payload) => {
    setSubmitting(true);
    setFormError('');
    try {
      await createApplication(payload);
      notifySuccess(`Added ${payload.company} — ${payload.position}`);
      setIsQuickAddOpen(false);
      emitApplicationsUpdated();
    } catch (err) {
      setFormError(err.message);
      notifyError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#FCF8FF] text-[#1B1B24] dark:bg-[#13121B] dark:text-[#E4E1EE]">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar
          onOpenSidebar={() => setSidebarOpen(true)}
          onOpenQuickAdd={handleOpenQuickAdd}
        />
        <main className="flex-1 pb-24 lg:pb-0">
          <Outlet context={{ onOpenQuickAdd: handleOpenQuickAdd }} />
        </main>
      </div>

      {/* Sticky Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 gap-1 border-t border-[#C7C4D8]/70 bg-white/95 px-3 py-1.5 backdrop-blur-sm dark:border-[#464555]/70 dark:bg-[#1B1B24]/95 lg:hidden"
      >
        {MOBILE_TABS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 rounded-[10px] py-1.5 text-[11px] font-semibold transition duration-150 ${
                isActive
                  ? 'text-[#3525CD] dark:text-[#C3C0FF]'
                  : 'text-[#464555] hover:text-[#1B1B24] dark:text-[#C7C4D8] dark:hover:text-[#E4E1EE]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={`h-5 w-5 ${
                    isActive
                      ? 'text-[#3525CD] dark:text-[#C3C0FF]'
                      : 'text-[#464555] dark:text-[#C7C4D8]'
                  }`}
                />
                <span className="whitespace-nowrap">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Global Quick Add Modal */}
      <Modal
        isOpen={isQuickAddOpen}
        onClose={() => !submitting && setIsQuickAddOpen(false)}
        title="Add Job Application"
        description="Save a new application directly to your MongoDB database."
        size="lg"
      >
        <ApplicationForm
          onSubmit={handleQuickAddSubmit}
          onCancel={() => setIsQuickAddOpen(false)}
          isSubmitting={submitting}
          serverError={formError}
        />
      </Modal>
    </div>
  );
}
