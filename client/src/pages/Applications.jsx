import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
} from 'lucide-react';
import { PageContainer } from '../components/layout';
import {
  Button,
  Card,
  CardContent,
  EmptyState,
  Input,
  LoadingSpinner,
  Modal,
  Select,
} from '../components/ui';
import {
  ApplicationForm,
  ApplicationTable,
  ConfirmDialog,
} from '../components/applications';
import { useToast } from '../context/ToastContext.jsx';
import {
  createApplication,
  deleteApplication,
  getApplications,
  getApplicationStats,
  updateApplication,
} from '../services/applicationService.js';
import {
  APPLICATION_STATUSES,
  JOB_TYPES,
  SORT_OPTIONS,
  subscribeApplicationsUpdated,
} from '../utils/applicationConstants.js';

const STATUS_FILTER_OPTIONS = [
  { value: 'All', label: 'All Statuses' },
  ...APPLICATION_STATUSES.map((s) => ({ value: s, label: s })),
];

const JOB_TYPE_FILTER_OPTIONS = [
  { value: 'All', label: 'All Job Types' },
  ...JOB_TYPES.map((t) => ({ value: t, label: t })),
];

const getValidUrlStatus = (params) => {
  const raw = params.get('status');
  return raw && APPLICATION_STATUSES.includes(raw) ? raw : 'All';
};

export default function Applications() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { notifySuccess, notifyError } = useToast();

  const initialUrlSearch = searchParams.get('search') || '';
  const [searchInput, setSearchInput] = useState(initialUrlSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialUrlSearch.trim());
  const [status, setStatus] = useState(() => getValidUrlStatus(searchParams));
  const [jobType, setJobType] = useState('All');
  const [sort, setSort] = useState('-appliedDate');
  const [page, setPage] = useState(1);

  const [applications, setApplications] = useState([]);
  const [statusCounts, setStatusCounts] = useState({ total: 0, byStatus: {} });
  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 1,
    limit: 10,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingApp, setEditingApp] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [deletingApp, setDeletingApp] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Keep status & search filters synchronized when navigating via sidebar, top Cmd+K search, or back button
  useEffect(() => {
    const nextStatus = getValidUrlStatus(searchParams);
    setStatus((prev) => {
      if (prev === nextStatus) return prev;
      setPage(1);
      return nextStatus;
    });

    const nextSearch = searchParams.get('search') || '';
    setSearchInput((prev) => (prev === nextSearch ? prev : nextSearch));
    setDebouncedSearch((prev) => {
      const trimmed = nextSearch.trim();
      if (prev === trimmed) return prev;
      setPage(1);
      return trimmed;
    });
  }, [searchParams]);

  // Debounce search input without resetting page unnecessarily
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === debouncedSearch) return undefined;

    const timer = window.setTimeout(() => {
      setDebouncedSearch(trimmed);
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, debouncedSearch]);

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        page,
        limit: 10,
        sort,
        ...(debouncedSearch && { search: debouncedSearch }),
        ...(status !== 'All' && { status }),
        ...(jobType !== 'All' && { jobType }),
      };
      const [res, statsRes] = await Promise.all([
        getApplications(params),
        getApplicationStats().catch(() => null),
      ]);
      setApplications(res.data || []);
      setPagination({
        total: res.total ?? 0,
        totalPages: res.totalPages ?? 1,
        limit: res.limit ?? 10,
      });
      if (statsRes?.data) {
        setStatusCounts({
          total: statsRes.data.totalApplications ?? 0,
          byStatus: statsRes.data.byStatus || {},
        });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, sort, debouncedSearch, status, jobType]);

  useEffect(() => {
    fetchApplications();
    return subscribeApplicationsUpdated(fetchApplications);
  }, [fetchApplications]);

  const hasActiveFilters =
    Boolean(searchInput.trim()) ||
    status !== 'All' ||
    jobType !== 'All' ||
    sort !== '-appliedDate';

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatus('All');
    setJobType('All');
    setSort('-appliedDate');
    setPage(1);
    if (searchParams.has('status') || searchParams.has('search')) {
      setSearchParams({});
    }
  };

  const handleOpenCreate = () => {
    setEditingApp(null);
    setFormError('');
    setIsFormOpen(true);
  };

  const handleOpenEdit = (app) => {
    setEditingApp(app);
    setFormError('');
    setIsFormOpen(true);
  };

  const handleFormSubmit = async (payload) => {
    setSubmitting(true);
    setFormError('');
    try {
      if (editingApp) {
        await updateApplication(editingApp._id, payload);
        notifySuccess(`Updated ${payload.company} — ${payload.position}`);
      } else {
        await createApplication(payload);
        notifySuccess(`Added ${payload.company} — ${payload.position}`);
      }
      setIsFormOpen(false);
      setEditingApp(null);
      await fetchApplications();
    } catch (err) {
      setFormError(err.message);
      notifyError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingApp) return;
    setDeleting(true);
    try {
      await deleteApplication(deletingApp._id);
      notifySuccess(`Deleted ${deletingApp.company} application`);
      setDeletingApp(null);

      // Step back a page if we just deleted the last item on a non-first page
      if (applications.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        await fetchApplications();
      }
    } catch (err) {
      notifyError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const handleStatusPillSelect = (nextStatus) => {
    setStatus(nextStatus);
    setPage(1);
    const nextParams = new URLSearchParams(searchParams);
    if (nextStatus === 'All') {
      nextParams.delete('status');
    } else {
      nextParams.set('status', nextStatus);
    }
    setSearchParams(nextParams);
  };

  const quickStatusTabs = [
    { value: 'All', label: 'All', count: statusCounts.total },
    {
      value: 'Applied',
      label: 'Applied',
      count: statusCounts.byStatus?.Applied ?? 0,
    },
    {
      value: 'Interview',
      label: 'Interview',
      count: statusCounts.byStatus?.Interview ?? 0,
    },
    {
      value: 'Selected',
      label: 'Selected',
      count: statusCounts.byStatus?.Selected ?? 0,
    },
    {
      value: 'Offer Received',
      label: 'Offer',
      count: statusCounts.byStatus?.['Offer Received'] ?? 0,
    },
  ];

  return (
    <PageContainer
      title="Applications"
      description="Filter, sort, and inspect every role in your job search pipeline."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {quickStatusTabs.map((tab) => {
              const active = status === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => handleStatusPillSelect(tab.value)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap tabular-nums transition-colors duration-120 ${
                    active
                      ? 'bg-[#3525CD] text-white shadow-xs dark:bg-[#C3C0FF] dark:text-[#1D00A5]'
                      : 'border border-[#C7C4D8]/60 bg-[#F0ECF9] text-[#464555] hover:bg-[#EAE6F4] dark:border-[#464555]/60 dark:bg-[#1F1F28] dark:text-[#C7C4D8] dark:hover:bg-[#2A2933]'
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              );
            })}
          </div>
          <Button variant="primary" onClick={handleOpenCreate}>
            <Plus className="h-4 w-4" />
            Add Application
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Search & Filters */}
        <Card>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Input
                label="Search"
                icon={Search}
                placeholder="Company or position..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              <Select
                label="Status"
                options={STATUS_FILTER_OPTIONS}
                value={status}
                onChange={(e) => {
                  const val = e.target.value;
                  setStatus(val);
                  setPage(1);
                  if (val === 'All') {
                    setSearchParams({});
                  } else {
                    setSearchParams({ status: val });
                  }
                }}
              />
              <Select
                label="Job Type"
                options={JOB_TYPE_FILTER_OPTIONS}
                value={jobType}
                onChange={(e) => {
                  setJobType(e.target.value);
                  setPage(1);
                }}
              />
              <Select
                label="Sort By"
                options={SORT_OPTIONS}
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            {hasActiveFilters && (
              <div className="mt-4 flex items-center justify-between border-t border-[#C7C4D8]/40 pt-3 dark:border-[#464555]/50">
                <p className="text-xs text-[#464555] tabular-nums dark:text-[#C7C4D8]">
                  Showing {pagination.total} matching application
                  {pagination.total === 1 ? '' : 's'}
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleClearFilters}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Clear Filters
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Table / Loading / Error / Empty States */}
        <Card>
          <CardContent className="p-0">
            {loading && (
              <div className="p-6">
                <LoadingSpinner fullPage label="Loading applications..." />
              </div>
            )}

            {!loading && error && (
              <div className="p-10 text-center">
                <AlertCircle className="mx-auto h-8 w-8 text-[#BA1A1A] dark:text-[#FFB4AB]" />
                <h2 className="font-display mt-3 text-base font-semibold text-[#1B1B24] dark:text-[#E4E1EE]">
                  Failed to load applications
                </h2>
                <p className="mt-1 text-sm text-[#464555] dark:text-[#C7C4D8]">{error}</p>
                <Button
                  variant="secondary"
                  className="mt-4"
                  onClick={fetchApplications}
                >
                  <RefreshCw className="h-4 w-4" />
                  Retry
                </Button>
              </div>
            )}

            {!loading && !error && applications.length === 0 && (
              <div className="p-6">
                {hasActiveFilters ? (
                  <EmptyState
                    icon={Search}
                    title="No matching applications"
                    description="Try adjusting your search query or clearing active filters."
                    action={
                      <Button variant="secondary" onClick={handleClearFilters}>
                        <RotateCcw className="h-4 w-4" />
                        Clear Filters
                      </Button>
                    }
                  />
                ) : (
                  <EmptyState
                    icon={Briefcase}
                    title="No job applications yet"
                    description="Add your first application to start organizing roles, interviews, and recruiter contacts."
                    action={
                      <Button variant="primary" onClick={handleOpenCreate}>
                        <Plus className="h-4 w-4" />
                        Add Application
                      </Button>
                    }
                  />
                )}
              </div>
            )}

            {!loading && !error && applications.length > 0 && (
              <>
                <ApplicationTable
                  applications={applications}
                  onEdit={handleOpenEdit}
                  onDelete={(app) => setDeletingApp(app)}
                />

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#C7C4D8]/50 px-4 py-3.5 text-xs text-[#464555] dark:border-[#464555]/50 dark:text-[#C7C4D8]">
                  <span className="tabular-nums">
                    Page {page} of {pagination.totalPages} &middot;{' '}
                    {pagination.total} total application
                    {pagination.total === 1 ? '' : 's'}
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Previous
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={page >= pagination.totalPages}
                      onClick={() =>
                        setPage((p) => Math.min(pagination.totalPages, p + 1))
                      }
                    >
                      Next
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Add / Edit Application Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => !submitting && setIsFormOpen(false)}
        title={editingApp ? 'Edit Application' : 'Add Job Application'}
        description={
          editingApp
            ? `Update details for ${editingApp.company} — ${editingApp.position}.`
            : 'Fill in the job application details below.'
        }
        size="lg"
      >
        <ApplicationForm
          initialData={editingApp}
          onSubmit={handleFormSubmit}
          onCancel={() => {
            setIsFormOpen(false);
            setEditingApp(null);
          }}
          isSubmitting={submitting}
          serverError={formError}
        />
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deletingApp)}
        onClose={() => !deleting && setDeletingApp(null)}
        onConfirm={handleConfirmDelete}
        isLoading={deleting}
        title="Delete Application"
        message={
          deletingApp
            ? `Are you sure you want to permanently delete "${deletingApp.company} — ${deletingApp.position}"? This cannot be undone.`
            : ''
        }
      />
    </PageContainer>
  );
}
