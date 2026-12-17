import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Calendar,
  ExternalLink,
  Mail,
  MapPin,
  Pencil,
  Trash2,
  User,
} from 'lucide-react';
import { PageContainer } from '../components/layout';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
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
} from '../utils/applicationConstants.js';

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
  }, [loadApplication]);

  const handleQuickStatusChange = async (newStatus) => {
    if (!application || application.status === newStatus) return;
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

  return (
    <PageContainer>
      <div className="mb-5">
        <Link
          to="/applications"
          title="Return to Applications list"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Applications
        </Link>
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
            <AlertCircle className="mx-auto h-9 w-9 text-rose-500" />
            <h1 className="mt-3 text-lg font-semibold text-slate-900">
              Could not load application
            </h1>
            <p className="mt-1 text-sm text-slate-500">{error}</p>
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
        <div className="space-y-6">
          {/* Header Card */}
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                      {application.position}
                    </h1>
                    <Badge variant={application.status}>
                      {application.status}
                    </Badge>
                  </div>
                  <p className="mt-1.5 text-base font-medium text-slate-600">
                    {application.company}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5" />
                      {application.location || 'Location not specified'}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Briefcase className="h-3.5 w-3.5" />
                      {application.jobType}
                    </span>
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <Calendar className="h-3.5 w-3.5" />
                      Applied {formatDate(application.appliedDate)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="w-40">
                    <Select
                      aria-label="Quick update status"
                      title="Quickly update application status"
                      value={application.status}
                      disabled={statusUpdating}
                      options={APPLICATION_STATUSES}
                      onChange={(e) => handleQuickStatusChange(e.target.value)}
                      className="py-1.5 text-xs"
                    />
                  </div>
                  <Button
                    variant="secondary"
                    title="Edit application details"
                    onClick={() => {
                      setFormError('');
                      setIsEditOpen(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                    Edit
                  </Button>
                  <Button
                    variant="danger"
                    title="Delete this application"
                    onClick={() => setIsDeleteOpen(true)}
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Details Grid */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Timeline &amp; Job Link</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <span className="text-slate-500">Applied Date</span>
                  <span className="font-medium text-slate-900 tabular-nums">
                    {formatDate(application.appliedDate)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <span className="text-slate-500">Interview Date</span>
                  <span className="font-medium text-slate-900 tabular-nums">
                    {formatDate(application.interviewDate)}
                    {interviewCountdown && (
                      <span className="ml-2 text-xs font-normal text-amber-700">
                        ({interviewCountdown})
                      </span>
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <span className="text-slate-500">Job Posting URL</span>
                  {safeJobUrl ? (
                    <a
                      href={safeJobUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Open original job posting in a new tab"
                      className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
                    >
                      Open Posting
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <span className="text-slate-400">Not provided</span>
                  )}
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <span className="text-slate-500">Created</span>
                  <span className="text-slate-700 tabular-nums">
                    {formatDate(application.createdAt)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Last Updated</span>
                  <span className="text-slate-700 tabular-nums">
                    {formatDate(application.updatedAt)}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Recruiter Contact</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <span className="inline-flex items-center gap-1.5 text-slate-500">
                    <User className="h-4 w-4" />
                    Recruiter Name
                  </span>
                  <span className="font-medium text-slate-900">
                    {application.recruiterName || 'Not provided'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-slate-500">
                    <Mail className="h-4 w-4" />
                    Recruiter Email
                  </span>
                  {application.recruiterEmail ? (
                    <a
                      href={`mailto:${application.recruiterEmail}`}
                      title="Email recruiter"
                      className="font-medium text-indigo-600 hover:underline"
                    >
                      {application.recruiterEmail}
                    </a>
                  ) : (
                    <span className="text-slate-400">Not provided</span>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Notes */}
          <Card>
            <CardHeader>
              <CardTitle>Notes</CardTitle>
            </CardHeader>
            <CardContent>
              {application.notes ? (
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                  {application.notes}
                </p>
              ) : (
                <p className="text-sm text-slate-400">
                  No notes recorded for this application yet.
                </p>
              )}
            </CardContent>
          </Card>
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
