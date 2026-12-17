import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CalendarClock,
  Kanban as KanbanIcon,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { PageContainer } from '../components/layout';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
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
  formatDate,
  formatInterviewCountdown,
} from '../utils/applicationConstants.js';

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

  return (
    <PageContainer
      title="Kanban Board"
      description="Drag cards or use the stage selector to update application statuses in MongoDB."
      actions={
        <>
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
        </>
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
            <AlertCircle className="mx-auto h-8 w-8 text-rose-500" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              Failed to load Kanban board
            </h2>
            <p className="mt-1 text-sm text-slate-500">{error}</p>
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
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {APPLICATION_STATUSES.map((columnStatus) => {
            const items = applications.filter(
              (app) => app.status === columnStatus
            );
            const isDropTarget = dragOverStatus === columnStatus;

            return (
              <Card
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
                className={`flex flex-col transition ${
                  isDropTarget ? 'ring-2 ring-indigo-500 bg-indigo-50/20' : ''
                }`}
              >
                <CardHeader className="px-4 py-3">
                  <Badge variant={columnStatus}>{columnStatus}</Badge>
                  <span className="font-mono text-xs font-medium text-slate-500 tabular-nums">
                    {items.length}
                  </span>
                </CardHeader>

                <CardContent className="flex-1 space-y-3 p-3">
                  {items.length === 0 ? (
                    <EmptyState
                      icon={KanbanIcon}
                      title="Empty stage"
                      description="Drag a card here or switch an application's status."
                      className="px-3 py-8"
                    />
                  ) : (
                    items.map((app) => {
                      const isUpdating = updatingId === app._id;
                      const interviewCountdown = app.interviewDate
                        ? formatInterviewCountdown(app.interviewDate)
                        : '';

                      return (
                        <div
                          key={app._id}
                          draggable={!isUpdating}
                          title="Drag to move to another status column"
                          onDragStart={() => setDraggedId(app._id)}
                          onDragEnd={() => {
                            setDraggedId('');
                            setDragOverStatus('');
                          }}
                          className={`cursor-grab rounded-lg border border-slate-200 bg-white p-3.5 shadow-xs transition hover:border-slate-300 active:cursor-grabbing ${
                            isUpdating ? 'opacity-70' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              to={`/applications/${app._id}`}
                              className="text-sm font-semibold text-slate-900 hover:text-indigo-600 hover:underline"
                            >
                              {app.company}
                            </Link>
                            {isUpdating && (
                              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-indigo-600" />
                            )}
                          </div>

                          <p className="mt-0.5 text-xs font-medium text-slate-600">
                            {app.position}
                          </p>

                          <div className="mt-2 space-y-1 text-xs text-slate-400">
                            <p className="tabular-nums">
                              {app.jobType} &middot;{' '}
                              {formatDate(app.appliedDate)}
                            </p>
                            {app.location && (
                              <p className="inline-flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {app.location}
                              </p>
                            )}
                            {app.interviewDate && (
                              <p className="inline-flex items-center gap-1 font-medium text-amber-700 tabular-nums">
                                <CalendarClock className="h-3 w-3" />
                                {formatDate(app.interviewDate)}
                                {interviewCountdown
                                  ? ` (${interviewCountdown})`
                                  : ''}
                              </p>
                            )}
                          </div>

                          <div className="mt-3 border-t border-slate-100 pt-2.5">
                            <Select
                              aria-label={`Change status for ${app.company}`}
                              title="Change application status"
                              value={app.status}
                              disabled={isUpdating}
                              options={APPLICATION_STATUSES}
                              onChange={(e) =>
                                handleStatusChange(app._id, e.target.value)
                              }
                              className="py-1.5 text-xs"
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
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
