import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  Calendar,
  Check,
  ExternalLink,
  Mail,
  Pencil,
  Trash2,
} from 'lucide-react';
import { PageContainer } from '../components/layout';
import {
  Badge,
  Button,
  Card,
  CardContent,
  LoadingSpinner,
  Modal,
  Select,
} from '../components/ui';
import { ApplicationForm, ConfirmDialog } from '../components/applications';
import { useToast } from '../context/ToastContext.jsx';
import {
  deleteApplication,
  getApplicationById,
  updateApplication,
} from '../services/applicationService.js';
import {
  APPLICATION_STATUSES,
  formatDate,
  formatInterviewCountdown,
  isValidHttpUrl,
  subscribeApplicationsUpdated,
} from '../utils/applicationConstants.js';

const formatMonoDate = (dateValue) => {
  if (!dateValue) return null;
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return null;
  return d
    .toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      timeZone: 'UTC',
    })
    .toUpperCase();
};

const STAGE_INDEX = {
  Applied: 1,
  Interview: 2,
  Selected: 3,
  'Offer Received': 4,
};

export default function ApplicationDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { notifySuccess, notifyError } = useToast();

  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [formError, setFormError] = useState('');

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadApplication = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getApplicationById(id);
      setApplication(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadApplication();
    return subscribeApplicationsUpdated(loadApplication);
  }, [loadApplication]);

  const handleQuickStatusChange = async (newStatus) => {
    if (!application || application.status === newStatus || statusUpdating) {
      return;
    }
    setStatusUpdating(true);
    try {
      const res = await updateApplication(id, { status: newStatus });
      setApplication(res.data);
      notifySuccess(`Status updated to ${newStatus}`);
    } catch (err) {
      notifyError(err.message);
    } finally {
      setStatusUpdating(false);
    }
  };

  const handleUpdate = async (payload) => {
    setSubmitting(true);
    setFormError('');
    try {
      const res = await updateApplication(id, payload);
      setApplication(res.data);
      notifySuccess(`Updated ${payload.company} — ${payload.position}`);
      setIsEditOpen(false);
    } catch (err) {
      setFormError(err.message);
      notifyError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteApplication(id);
      notifySuccess(`Deleted ${application?.company || 'job'} application`);
      navigate('/applications', { replace: true });
    } catch (err) {
      notifyError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const safeJobUrl =
    application?.jobUrl && isValidHttpUrl(application.jobUrl)
      ? application.jobUrl
      : '';

  const interviewCountdown = application?.interviewDate
    ? formatInterviewCountdown(application.interviewDate)
    : '';

  const companyInitial =
    (application?.company || '?').trim().charAt(0).toUpperCase() || '?';

  const currentStage = application
    ? STAGE_INDEX[application.status] || 0
    : 0;

  const appliedMono = formatMonoDate(application?.appliedDate) || 'APPLIED';
  const interviewMono = interviewCountdown
    ? interviewCountdown.toUpperCase()
    : formatMonoDate(application?.interviewDate) ||
      (currentStage >= 2 ? 'COMPLETED' : 'PENDING');

  const milestoneNodes = [
    {
      step: 1,
      status: 'Applied',
      title: 'Applied',
      subtitle: appliedMono,
      icon: Check,
    },
    {
      step: 2,
      status: 'Interview',
      title: 'Interview',
      subtitle: interviewMono,
      icon: Calendar,
    },
    {
      step: 3,
      status: 'Selected',
      title: 'Selected',
      subtitle:
        currentStage === 3
          ? 'CURRENT'
          : currentStage > 3
            ? 'COMPLETED'
            : 'PENDING',
      icon: Check,
    },
    {
      step: 4,
      status: 'Offer Received',
      title: 'Offer',
      subtitle: currentStage === 4 ? 'RECEIVED' : 'PENDING',
      icon: Award,
    },
  ];

  const noteLines = (application?.notes || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <PageContainer>
      {/* Contextual Top Actions */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/applications"
          title="Return to Applications list"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#464555] transition hover:text-[#1B1B24] dark:text-[#C7C4D8] dark:hover:text-[#E4E1EE]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Applications
        </Link>

        {!loading && !error && application && (
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-40">
              <Select
                aria-label="Quick update status"
                title="Update application status"
                value={application.status}
                disabled={statusUpdating}
                options={APPLICATION_STATUSES}
                onChange={(e) => handleQuickStatusChange(e.target.value)}
                className="py-1.5 text-xs"
              />
            </div>
            <Button
              variant="secondary"
              size="sm"
              title="Edit role details"
              onClick={() => {
                setFormError('');
                setIsEditOpen(true);
              }}
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Role
            </Button>
            <Button
              variant="danger"
              size="sm"
              title="Delete this application"
              onClick={() => setIsDeleteOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          </div>
        )}
      </div>

      {loading && (
        <Card>
          <CardContent>
            <LoadingSpinner fullPage label="Loading application details..." />
          </CardContent>
        </Card>
      )}

      {!loading && error && (
        <Card>
          <CardContent className="py-12 text-center">
            <AlertCircle className="mx-auto h-9 w-9 text-[#BA1A1A] dark:text-[#FFB4AB]" />
            <h1 className="font-display mt-3 text-lg font-semibold text-[#1B1B24] dark:text-[#E4E1EE]">
              Could not load application
            </h1>
            <p className="mt-1 text-sm text-[#464555] dark:text-[#C7C4D8]">
              {error}
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Link to="/applications">
                <Button variant="secondary">Return to List</Button>
              </Link>
              <Button variant="primary" onClick={loadApplication}>
                Retry
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {!loading && !error && application && (
        <div className="space-y-6 lg:space-y-8">
          {/* Role Hero Header */}
          <section className="flex flex-col justify-between gap-5 rounded-2xl border border-[#C7C4D8]/60 bg-[#F0ECF9] p-6 shadow-xs sm:flex-row sm:items-center dark:border-[#464555]/60 dark:bg-[#1F1F28]">
            <div className="flex items-center gap-4 sm:gap-5">
              <div className="font-display flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#3525CD] text-2xl font-bold text-white shadow-md sm:h-16 sm:w-16 dark:bg-[#4F46E5] dark:text-[#DAD7FF]">
                {companyInitial}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="font-display text-xl font-bold tracking-tight text-[#1B1B24] sm:text-2xl dark:text-[#E4E1EE]">
                    {application.company} &mdash; {application.position}
                  </h1>
                  <Badge variant={application.status}>
                    {application.status}
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-[#464555] sm:text-base dark:text-[#C7C4D8]">
                  {application.location || 'Location not specified'} &middot;{' '}
                  {application.jobType} &middot;{' '}
                  {application.source || 'Source Unknown'} &middot; Applied{' '}
                  {formatDate(application.appliedDate)}
                </p>
              </div>
            </div>

            {safeJobUrl ? (
              <a
                href={safeJobUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#3525CD] px-5 py-2.5 text-sm font-semibold whitespace-nowrap text-white shadow-sm transition hover:bg-[#4F46E5] dark:bg-[#C3C0FF] dark:text-[#1D00A5] dark:hover:bg-[#4F46E5] dark:hover:text-[#DAD7FF]"
              >
                Open Job Posting
                <ExternalLink className="h-4 w-4" />
              </a>
            ) : (
              <Button
                variant="secondary"
                onClick={() => {
                  setFormError('');
                  setIsEditOpen(true);
                }}
              >
                Add Posting URL
              </Button>
            )}
          </section>

          {/* Interview Milestone Rail */}
          <section className="flex flex-col gap-5 rounded-2xl border border-[#C7C4D8]/60 bg-[#F0ECF9] p-6 shadow-xs dark:border-[#464555]/60 dark:bg-[#1F1F28]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#1B1B24] sm:text-xl dark:text-[#E4E1EE]">
                  Interview Milestone Rail
                </h2>
                <p className="text-sm text-[#464555] dark:text-[#C7C4D8]">
                  Click any stage node to update application progress
                </p>
              </div>
              <span className="font-mono text-xs font-medium text-[#3525CD] tabular-nums dark:text-[#C3C0FF]">
                {application.status === 'Rejected'
                  ? 'CLOSED · REJECTED'
                  : `STAGE ${currentStage} OF 4`}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {milestoneNodes.map((node) => {
                const isCurrent = application.status === node.status;
                const isCompleted =
                  currentStage > node.step && application.status !== 'Rejected';
                const NodeIcon = node.icon;

                let cardStyle =
                  'border-[#C7C4D8]/50 bg-[#F5F2FF] dark:border-[#464555]/50 dark:bg-[#1B1B24]';
                let iconStyle =
                  'bg-[#E4E1EE] text-[#464555] dark:bg-[#2A2933] dark:text-[#C7C4D8]';
                let titleStyle = 'text-[#464555] dark:text-[#C7C4D8]';
                let subStyle = 'text-[#777587] dark:text-[#918FA1]';

                if (isCurrent) {
                  cardStyle =
                    'border-[#3525CD] bg-[#3525CD] shadow-md dark:border-[#C3C0FF] dark:bg-[#4F46E5]';
                  iconStyle =
                    node.step === 2
                      ? 'bg-[#FEF3C7] text-[#B45309]'
                      : node.step === 4
                        ? 'bg-[#DCFCE7] text-[#15803D]'
                        : 'bg-[#E0F2FE] text-[#0369A1]';
                  titleStyle = 'text-white dark:text-[#DAD7FF]';
                  subStyle = 'text-[#DAD7FF]';
                } else if (isCompleted) {
                  cardStyle =
                    'border-[#3525CD]/40 bg-[#EAE6F4] dark:border-[#C3C0FF]/40 dark:bg-[#2A2933]';
                  iconStyle = 'bg-[#E0F2FE] text-[#0369A1]';
                  titleStyle = 'text-[#1B1B24] dark:text-[#E4E1EE]';
                  subStyle = 'text-[#464555] dark:text-[#C7C4D8]';
                }

                return (
                  <button
                    key={node.status}
                    type="button"
                    disabled={statusUpdating}
                    aria-current={isCurrent ? 'step' : undefined}
                    onClick={() => handleQuickStatusChange(node.status)}
                    className={`milestone-node flex items-center gap-3 rounded-2xl border p-4 text-left ${cardStyle} ${
                      statusUpdating ? 'opacity-70' : ''
                    }`}
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-xs ${iconStyle}`}
                    >
                      <NodeIcon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className={`text-sm font-semibold ${titleStyle}`}>
                        {node.title}
                      </p>
                      <p
                        className={`font-mono text-xs font-medium tabular-nums ${subStyle}`}
                      >
                        {node.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2-Column Details: Interview Countdown + Prep & Notes */}
          <section className="grid gap-6 lg:grid-cols-12">
            {/* Left: Upcoming Interview & Recruiter */}
            <div className="flex flex-col justify-between gap-5 rounded-2xl border border-[#C7C4D8]/60 bg-[#F0ECF9] p-6 shadow-xs lg:col-span-5 dark:border-[#464555]/60 dark:bg-[#1F1F28]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#1B1B24] sm:text-xl dark:text-[#E4E1EE]">
                    {application.interviewDate
                      ? 'Upcoming Interview'
                      : 'Timeline & Contact'}
                  </h2>
                  <p className="mt-0.5 text-sm text-[#464555] dark:text-[#C7C4D8]">
                    {application.interviewDate
                      ? `${application.position} · ${application.jobType}`
                      : 'Key dates and recruiter details'}
                  </p>
                </div>
                {interviewCountdown && (
                  <span className="shrink-0 rounded-full bg-[#FEF3C7] px-2.5 py-1 font-mono text-xs font-semibold text-[#B45309] uppercase">
                    {interviewCountdown}
                  </span>
                )}
              </div>

              <div className="space-y-3 rounded-xl border border-[#C7C4D8]/50 bg-[#EAE6F4] p-4 dark:border-[#464555]/50 dark:bg-[#2A2933]">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#464555] dark:text-[#C7C4D8]">
                    Interview Date
                  </span>
                  <span className="font-mono font-medium text-[#1B1B24] tabular-nums dark:text-[#E4E1EE]">
                    {application.interviewDate
                      ? formatDate(application.interviewDate)
                      : 'Not scheduled'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#464555] dark:text-[#C7C4D8]">
                    Applied Date
                  </span>
                  <span className="font-mono font-medium text-[#1B1B24] tabular-nums dark:text-[#E4E1EE]">
                    {formatDate(application.appliedDate)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#464555] dark:text-[#C7C4D8]">
                    First Response
                  </span>
                  <span className="font-mono font-medium text-[#1B1B24] tabular-nums dark:text-[#E4E1EE]">
                    {application.responseDate
                      ? formatDate(application.responseDate)
                      : 'Not recorded'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#464555] dark:text-[#C7C4D8]">
                    Job Source
                  </span>
                  <span className="font-medium text-[#1B1B24] dark:text-[#E4E1EE]">
                    {application.source || 'Unknown'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#464555] dark:text-[#C7C4D8]">
                    Recruiter
                  </span>
                  {application.recruiterName || application.recruiterEmail ? (
                    <span className="text-right font-medium text-[#1B1B24] dark:text-[#E4E1EE]">
                      {application.recruiterName || 'Contact'}
                      {application.recruiterEmail && (
                        <>
                          {' '}
                          <a
                            href={`mailto:${application.recruiterEmail}`}
                            className="inline-flex items-center gap-1 text-[#3525CD] hover:underline dark:text-[#C3C0FF]"
                          >
                            <Mail className="h-3 w-3" />
                            {application.recruiterEmail}
                          </a>
                        </>
                      )}
                    </span>
                  ) : (
                    <span className="text-[#777587] dark:text-[#918FA1]">
                      Not provided
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#464555] dark:text-[#C7C4D8]">
                    Last Updated
                  </span>
                  <span className="font-mono font-medium text-[#464555] tabular-nums dark:text-[#C7C4D8]">
                    {formatDate(application.updatedAt)}
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Interview Prep & Notes */}
            <div className="flex flex-col gap-4 rounded-2xl border border-[#C7C4D8]/60 bg-[#F0ECF9] p-6 shadow-xs lg:col-span-7 dark:border-[#464555]/60 dark:bg-[#1F1F28]">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-lg font-semibold text-[#1B1B24] sm:text-xl dark:text-[#E4E1EE]">
                  Interview Prep &amp; Notes
                </h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setFormError('');
                    setIsEditOpen(true);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit Notes
                </Button>
              </div>

              {noteLines.length > 0 ? (
                <ul className="space-y-3 text-sm leading-relaxed text-[#464555] dark:text-[#C7C4D8]">
                  {noteLines.map((line, index) => (
                    <li key={`${index}-${line.slice(0, 12)}`} className="flex items-start gap-2.5">
                      <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#3525CD] dark:bg-[#C3C0FF]" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[#777587] dark:text-[#918FA1]">
                  No interview prep notes recorded yet. Click Edit Notes to capture topics, referrals, or follow-up questions.
                </p>
              )}
            </div>
          </section>
        </div>
      )}

      <Modal
        isOpen={isEditOpen}
        onClose={() => !submitting && setIsEditOpen(false)}
        title="Edit Application"
        description={
          application
            ? `Update details for ${application.company} — ${application.position}.`
            : ''
        }
        size="lg"
      >
        <ApplicationForm
          initialData={application}
          onSubmit={handleUpdate}
          onCancel={() => setIsEditOpen(false)}
          isSubmitting={submitting}
          serverError={formError}
        />
      </Modal>

      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => !deleting && setIsDeleteOpen(false)}
        onConfirm={handleDelete}
        isLoading={deleting}
        title="Delete Application"
        message={
          application
            ? `Are you sure you want to delete "${application.company} — ${application.position}"?`
            : ''
        }
      />
    </PageContainer>
  );
}
