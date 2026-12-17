import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  Kanban as KanbanIcon,
  Loader2,
  Plus,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { PageContainer } from '../components/layout';
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  LoadingSpinner,
  Modal,
  Select,
} from '../components/ui';
import { ApplicationForm } from '../components/applications';
import { useToast } from '../context/ToastContext.jsx';
import {
  createApplication,
  getApplications,
  updateApplication,
} from '../services/applicationService.js';
import {
  APPLICATION_STATUSES,
  formatInterviewCountdown,
  subscribeApplicationsUpdated,
} from '../utils/applicationConstants.js';

const COLUMN_META = {
  Applied: {
    label: 'Applied',
    badgeLabel: 'Applied',
    icon: Clock,
    iconBox: 'bg-[#E0F2FE] text-[#0369A1]',
    avatarBox: 'bg-[#E0F2FE] text-[#0369A1]',
  },
  Interview: {
    label: 'Interview',
    badgeLabel: 'Interview',
    icon: Calendar,
    iconBox: 'bg-[#FEF3C7] text-[#B45309]',
    avatarBox:
      'bg-[#E3E0F4] text-[#3525CD] dark:bg-[#4F46E5] dark:text-[#DAD7FF]',
  },
  Selected: {
    label: 'Selected',
    badgeLabel: 'Selected',
    icon: CheckCircle2,
    iconBox:
      'bg-[#E3E0F4] text-[#3525CD] dark:bg-[#4F46E5] dark:text-[#DAD7FF]',
    avatarBox: 'bg-[#DCFCE7] text-[#15803D]',
  },
  'Offer Received': {
    label: 'Offer',
    badgeLabel: 'Offer',
    icon: Award,
    iconBox: 'bg-[#DCFCE7] text-[#15803D]',
    avatarBox: 'bg-[#DCFCE7] text-[#15803D]',
  },
  Rejected: {
    label: 'Rejected',
    badgeLabel: 'Rejected',
    icon: XCircle,
    iconBox: 'bg-[#FFDAD6] text-[#93000A]',
    avatarBox: 'bg-[#FFDAD6] text-[#93000A]',
  },
};

const formatMonoDate = (dateValue) => {
  if (!dateValue) return 'NO DATE';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return 'NO DATE';
  return d
    .toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      timeZone: 'UTC',
    })
    .toUpperCase();
};

export default function Kanban() {
  const { notifySuccess, notifyError } = useToast();

  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState('');
  const [draggedId, setDraggedId] = useState('');
  const [dragOverStatus, setDragOverStatus] = useState('');

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const firstPage = await getApplications({
        page: 1,
        limit: 100,
        sort: '-appliedDate',
      });
      let allItems = firstPage.data || [];
      const totalPages = firstPage.totalPages ?? 1;

      if (totalPages > 1) {
        const pagePromises = [];
        for (let p = 2; p <= totalPages; p += 1) {
          pagePromises.push(
            getApplications({ page: p, limit: 100, sort: '-appliedDate' })
          );
        }
        const restPages = await Promise.all(pagePromises);
        for (const pageRes of restPages) {
          allItems = allItems.concat(pageRes.data || []);
        }
      }

      setApplications(allItems);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadApplications();
    return subscribeApplicationsUpdated(loadApplications);
  }, [loadApplications]);

  const handleStatusChange = async (appId, newStatus) => {
    const existing = applications.find((item) => item._id === appId);
    if (!existing || existing.status === newStatus) return;

    setUpdatingId(appId);
    setApplications((prev) =>
      prev.map((item) =>
        item._id === appId ? { ...item, status: newStatus } : item
      )
    );

    try {
      await updateApplication(appId, { status: newStatus });
      notifySuccess(`Moved ${existing.company} to ${newStatus}`);
    } catch (err) {
      setApplications((prev) =>
        prev.map((item) =>
          item._id === appId ? { ...item, status: existing.status } : item
        )
      );
      notifyError(err.message);
    } finally {
      setUpdatingId('');
    }
  };

  const handleQuickAdd = async (payload) => {
    setSubmitting(true);
    setFormError('');
    try {
      await createApplication(payload);
      notifySuccess(`Added ${payload.company} — ${payload.position}`);
      setIsAddOpen(false);
      await loadApplications();
    } catch (err) {
      setFormError(err.message);
      notifyError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const activeCount = applications.filter(
    (app) => app.status !== 'Rejected'
  ).length;

  return (
    <PageContainer
      title="Kanban Board"
      description="Drag cards across stages or use the stage selector to advance a role."
      actions={
        <div className="flex flex-wrap items-center gap-3">
          {!loading && !error && (
            <span className="font-mono text-xs font-medium text-[#464555] tabular-nums dark:text-[#C7C4D8]">
              {activeCount} ACTIVE {activeCount === 1 ? 'ROLE' : 'ROLES'}
            </span>
          )}
          <Button
            variant="secondary"
            size="sm"
            onClick={loadApplications}
            isLoading={loading}
            title="Refresh Kanban board"
          >
            {!loading && <RefreshCw className="h-3.5 w-3.5" />}
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setFormError('');
              setIsAddOpen(true);
            }}
            title="Add a new job application"
          >
            <Plus className="h-4 w-4" />
            Add Application
          </Button>
        </div>
      }
    >
      {loading && (
        <Card>
          <CardContent>
            <LoadingSpinner fullPage label="Loading Kanban board..." />
          </CardContent>
        </Card>
      )}

      {!loading && error && (
        <Card>
          <CardContent className="py-10 text-center">
            <AlertCircle className="mx-auto h-8 w-8 text-[#BA1A1A] dark:text-[#FFB4AB]" />
            <h2 className="font-display mt-3 text-base font-semibold text-[#1B1B24] dark:text-[#E4E1EE]">
              Failed to load Kanban board
            </h2>
            <p className="mt-1 text-sm text-[#464555] dark:text-[#C7C4D8]">
              {error}
            </p>
            <Button
              variant="secondary"
              className="mt-4"
              onClick={loadApplications}
            >
              <RefreshCw className="h-4 w-4" />
              Retry
            </Button>
          </CardContent>
        </Card>
      )}

      {!loading && !error && (
        <section
          aria-label="Kanban columns"
          className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-5"
        >
          {APPLICATION_STATUSES.map((columnStatus) => {
            const items = applications.filter(
              (app) => app.status === columnStatus
            );
            const isDropTarget = dragOverStatus === columnStatus;
            const meta = COLUMN_META[columnStatus] || COLUMN_META.Applied;
            const ColumnIcon = meta.icon;

            return (
              <div
                key={columnStatus}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverStatus(columnStatus);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget)) {
                    setDragOverStatus('');
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverStatus('');
                  if (draggedId) {
                    handleStatusChange(draggedId, columnStatus);
                    setDraggedId('');
                  }
                }}
                className={`flex flex-col gap-3 rounded-2xl border border-[#C7C4D8]/60 bg-[#F5F2FF] p-3 transition dark:border-[#464555]/60 dark:bg-[#1B1B24] ${
                  isDropTarget
                    ? 'bg-[#EAE6F4] ring-2 ring-[#3525CD] dark:bg-[#2A2933]/75 dark:ring-[#C3C0FF]'
                    : ''
                }`}
              >
                {/* Column Header */}
                <div className="flex items-center justify-between px-1 py-1">
                  <div className="flex items-center gap-2">
                    <div
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${meta.iconBox}`}
                    >
                      <ColumnIcon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <h2 className="font-display text-sm font-semibold text-[#1B1B24] dark:text-[#E4E1EE]">
                      {meta.label}
                    </h2>
                  </div>
                  <span className="font-mono text-xs font-medium text-[#464555] tabular-nums dark:text-[#C7C4D8]">
                    {items.length}
                  </span>
                </div>

                {/* Column Cards */}
                <div className="flex flex-col gap-3">
                  {items.length === 0 ? (
                    <EmptyState
                      icon={KanbanIcon}
                      title="Empty stage"
                      description="Drag a card here or update a role's status."
                      className="px-3 py-8"
                    />
                  ) : (
                    items.map((app) => {
                      const isUpdating = updatingId === app._id;
                      const initial =
                        (app.company || '?').trim().charAt(0).toUpperCase() ||
                        '?';
                      const interviewCountdown = app.interviewDate
                        ? formatInterviewCountdown(app.interviewDate)
                        : '';
                      const footerDateLabel =
                        app.status === 'Interview' && interviewCountdown
                          ? interviewCountdown.toUpperCase()
                          : app.status === 'Selected'
                            ? 'FINAL ROUND'
                            : formatMonoDate(
                                app.status === 'Interview' && app.interviewDate
                                  ? app.interviewDate
                                  : app.appliedDate
                              );
                      const highlightDate =
                        app.status === 'Interview' &&
                        Boolean(interviewCountdown);

                      return (
                        <article
                          key={app._id}
                          draggable={!isUpdating}
                          title="Drag to move to another stage"
                          onDragStart={() => setDraggedId(app._id)}
                          onDragEnd={() => {
                            setDraggedId('');
                            setDragOverStatus('');
                          }}
                          className={`kanban-3d-card flex cursor-grab flex-col gap-2.5 rounded-2xl border border-[#C7C4D8]/60 bg-white p-3.5 shadow-xs hover:border-[#3525CD]/55 active:cursor-grabbing dark:border-[#464555]/60 dark:bg-[#1F1F28] dark:hover:border-[#C3C0FF]/60 ${
                            isUpdating ? 'opacity-70' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2.5">
                              <div
                                className={`font-display flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-semibold ${meta.avatarBox}`}
                              >
                                {initial}
                              </div>
                              <div className="min-w-0">
                                <h3 className="truncate text-sm font-semibold text-[#1B1B24] dark:text-[#E4E1EE]">
                                  <Link
                                    to={`/applications/${app._id}`}
                                    className="hover:text-[#3525CD] hover:underline dark:hover:text-[#C3C0FF]"
                                  >
                                    {app.company}
                                  </Link>
                                </h3>
                                <p className="truncate text-xs text-[#464555] dark:text-[#C7C4D8]">
                                  {app.position}
                                </p>
                              </div>
                            </div>
                            {isUpdating && (
                              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#3525CD] dark:text-[#C3C0FF]" />
                            )}
                          </div>

                          <div className="flex items-center justify-between gap-2 border-t border-[#C7C4D8]/40 pt-2.5 dark:border-[#464555]/40">
                            <span
                              className={`font-mono text-[11px] font-medium tabular-nums ${
                                highlightDate
                                  ? 'text-[#3525CD] dark:text-[#C3C0FF]'
                                  : 'text-[#777587] dark:text-[#918FA1]'
                              }`}
                            >
                              {footerDateLabel}
                            </span>
                            <Badge variant={app.status}>
                              {meta.badgeLabel}
                            </Badge>
                          </div>

                          <Select
                            aria-label={`Change status for ${app.company}`}
                            title="Move stage"
                            value={app.status}
                            disabled={isUpdating}
                            options={APPLICATION_STATUSES}
                            onChange={(e) =>
                              handleStatusChange(app._id, e.target.value)
                            }
                            className="py-1 text-xs"
                          />
                        </article>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}

      <Modal
        isOpen={isAddOpen}
        onClose={() => !submitting && setIsAddOpen(false)}
        title="Add Job Application"
        description="Save a new application directly to your MongoDB pipeline."
        size="lg"
      >
        <ApplicationForm
          onSubmit={handleQuickAdd}
          onCancel={() => setIsAddOpen(false)}
          isSubmitting={submitting}
          serverError={formError}
        />
      </Modal>
    </PageContainer>
  );
}
