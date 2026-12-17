import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Clock,
  Plus,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { PageContainer } from '../components/layout';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  LoadingSpinner,
  Modal,
} from '../components/ui';
import { ApplicationForm, StatCard } from '../components/applications';
import { useToast } from '../context/ToastContext.jsx';
import {
  createApplication,
  getApplications,
  getApplicationStats,
  getUpcomingInterviews,
} from '../services/applicationService.js';
import {
  APPLICATION_STATUSES,
  STATUS_COLORS,
  formatDate,
  formatInterviewCountdown,
  getWorkspacePreferences,
} from '../utils/applicationConstants.js';

function StatusChartTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const entry = payload[0];
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
      <p className="font-semibold text-slate-900">{entry.name}</p>
      <p className="mt-0.5 text-slate-600 tabular-nums">
        Count: <span className="font-semibold text-slate-900">{entry.value}</span>
      </p>
    </div>
  );
}

export default function Dashboard() {
  const { notifySuccess, notifyError } = useToast();

  const [stats, setStats] = useState(null);
  const [recentApps, setRecentApps] = useState([]);
  const [upcomingInterviews, setUpcomingInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, appsRes, interviewsRes] = await Promise.all([
        getApplicationStats(),
        getApplications({ limit: 5, sort: '-appliedDate' }),
        getUpcomingInterviews(),
      ]);
      setStats(statsRes.data);
      setRecentApps(appsRes.data || []);
      setUpcomingInterviews(interviewsRes.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleQuickAdd = async (payload) => {
    setSubmitting(true);
    setFormError('');
    try {
      await createApplication(payload);
      notifySuccess(`Added ${payload.company} — ${payload.position}`);
      setIsAddModalOpen(false);
      await loadDashboard();
    } catch (err) {
      setFormError(err.message);
      notifyError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const total = stats?.totalApplications ?? 0;
  const byStatus = stats?.byStatus || {};
  const chartData = APPLICATION_STATUSES.map((statusName) => ({
    name: statusName,
    value: byStatus[statusName] ?? 0,
    fill: STATUS_COLORS[statusName] || '#64748b',
  })).filter((d) => d.value > 0);

  const { displayName } = getWorkspacePreferences();
  const dashboardTitle =
    displayName && displayName !== 'Job Seeker'
      ? `Welcome back, ${displayName}`
      : 'Welcome back';

  return (
    <PageContainer
      title={dashboardTitle}
      description="Track your job search momentum, upcoming interviews, and application progress."
      actions={
        <Button
          variant="primary"
          title="Add a new job application"
          onClick={() => {
            setFormError('');
            setIsAddModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Quick Add Application
        </Button>
      }
    >
      {loading && (
        <Card>
          <CardContent>
            <LoadingSpinner fullPage label="Loading dashboard from MongoDB..." />
          </CardContent>
        </Card>
      )}

      {!loading && error && (
        <Card>
          <CardContent className="py-10 text-center">
            <AlertCircle className="mx-auto h-8 w-8 text-rose-500" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              Failed to load dashboard data
            </h2>
            <p className="mt-1 text-sm text-slate-500">{error}</p>
            <Button
              variant="secondary"
              className="mt-4"
              onClick={loadDashboard}
            >
              <RefreshCw className="h-4 w-4" />
              Try Again
            </Button>
          </CardContent>
        </Card>
      )}

      {!loading && !error && (
        <div className="space-y-6">
          {/* KPI Stat Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard
              label="Total Applications"
              value={total}
              sublabel="All recorded roles"
              icon={Briefcase}
              tone="indigo"
            />
            <StatCard
              label="Applied"
              value={byStatus.Applied ?? 0}
              sublabel="Awaiting response"
              icon={Clock}
              tone="blue"
            />
            <StatCard
              label="Interviews"
              value={byStatus.Interview ?? 0}
              sublabel={`${stats?.interviewAndOfferStats?.upcomingInterviewsCount ?? 0} upcoming`}
              icon={CalendarClock}
              tone="amber"
            />
            <StatCard
              label="Offers Received"
              value={byStatus['Offer Received'] ?? 0}
              sublabel={`${byStatus.Selected ?? 0} selected`}
              icon={Award}
              tone="emerald"
            />
            <StatCard
              label="Rejected"
              value={byStatus.Rejected ?? 0}
              sublabel="Closed applications"
              icon={XCircle}
              tone="rose"
            />
          </div>

          {/* Status Distribution Chart + Upcoming Interviews */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Application Status Distribution</CardTitle>
                  <CardDescription>
                    Live breakdown across all pipeline stages
                  </CardDescription>
                </div>
                <Link
                  to="/analytics"
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                >
                  Full Analytics
                </Link>
              </CardHeader>
              <CardContent>
                {total === 0 ? (
                  <EmptyState
                    icon={CheckCircle2}
                    title="No applications recorded yet"
                    description="Add your first job application to see a live status chart."
                    action={
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => setIsAddModalOpen(true)}
                      >
                        <Plus className="h-4 w-4" />
                        Add Application
                      </Button>
                    }
                  />
                ) : (
                  <div className="grid items-center gap-6 sm:grid-cols-2">
                    <div className="h-52 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={chartData}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={48}
                            outerRadius={78}
                            paddingAngle={3}
                          >
                            {chartData.map((entry) => (
                              <Cell key={entry.name} fill={entry.fill} />
                            ))}
                          </Pie>
                          <Tooltip content={<StatusChartTooltip />} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="space-y-2.5">
                      {APPLICATION_STATUSES.map((statusName) => {
                        const count = byStatus[statusName] ?? 0;
                        const pct =
                          total > 0 ? Math.round((count / total) * 100) : 0;
                        return (
                          <Link
                            key={statusName}
                            to={`/applications?status=${encodeURIComponent(statusName)}`}
                            title={`Filter applications by ${statusName}`}
                            className="flex items-center justify-between rounded-lg px-2 py-1.5 text-xs transition hover:bg-slate-50"
                          >
                            <span className="flex items-center gap-2 font-medium text-slate-700">
                              <span
                                className="h-2.5 w-2.5 rounded-sm shrink-0"
                                style={{
                                  backgroundColor:
                                    STATUS_COLORS[statusName] || '#64748b',
                                }}
                              />
                              {statusName}
                            </span>
                            <span className="font-mono text-slate-600 tabular-nums">
                              {count} ({pct}%)
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Upcoming Interviews</CardTitle>
                  <CardDescription>
                    Sorted chronologically by interview date
                  </CardDescription>
                </div>
                <Link
                  to="/kanban"
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                >
                  Open Kanban
                </Link>
              </CardHeader>
              <CardContent>
                {upcomingInterviews.length === 0 ? (
                  <EmptyState
                    icon={CalendarClock}
                    title="No upcoming interviews scheduled"
                    description="Add an interview date to any application to track upcoming rounds here."
                  />
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {upcomingInterviews.slice(0, 5).map((item) => {
                      const countdown = formatInterviewCountdown(
                        item.interviewDate
                      );
                      return (
                        <li key={item._id}>
                          <Link
                            to={`/applications/${item._id}`}
                            className="flex items-center justify-between gap-4 rounded-lg px-2 py-3 transition hover:bg-slate-50"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-slate-900">
                                {item.company}
                              </p>
                              <p className="truncate text-xs text-slate-500">
                                {item.position}
                                {item.location ? ` · ${item.location}` : ''}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="font-mono text-xs font-semibold text-amber-700 tabular-nums">
                                {formatDate(item.interviewDate)}
                              </p>
                              {countdown && (
                                <p className="text-[11px] text-slate-500">
                                  {countdown}
                                </p>
                              )}
                            </div>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Recent Applications */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Recent Applications</CardTitle>
                <CardDescription>
                  Latest 5 applications ordered by applied date
                </CardDescription>
              </div>
              <Link to="/applications">
                <Button variant="secondary" size="sm">
                  View All
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              {recentApps.length === 0 ? (
                <div className="p-5">
                  <EmptyState
                    icon={Briefcase}
                    title="No applications yet"
                    description="Start tracking your internships or full-time roles by adding your first application."
                    action={
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => setIsAddModalOpen(true)}
                      >
                        <Plus className="h-4 w-4" />
                        Add First Application
                      </Button>
                    }
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500">
                        <th className="px-5 py-3">Company</th>
                        <th className="px-5 py-3">Position</th>
                        <th className="px-5 py-3">Job Type</th>
                        <th className="px-5 py-3">Applied Date</th>
                        <th className="px-5 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {recentApps.map((app) => (
                        <tr
                          key={app._id}
                          className="transition hover:bg-slate-50/80"
                        >
                          <td className="px-5 py-3.5 font-medium text-slate-900">
                            <Link
                              to={`/applications/${app._id}`}
                              className="hover:text-indigo-600 hover:underline"
                            >
                              {app.company}
                            </Link>
                          </td>
                          <td className="px-5 py-3.5 text-slate-700">
                            {app.position}
                          </td>
                          <td className="px-5 py-3.5 text-slate-600">
                            {app.jobType}
                          </td>
                          <td className="px-5 py-3.5 text-slate-500 tabular-nums">
                            {formatDate(app.appliedDate)}
                          </td>
                          <td className="px-5 py-3.5">
                            <Badge variant={app.status}>{app.status}</Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <Modal
        isOpen={isAddModalOpen}
        onClose={() => !submitting && setIsAddModalOpen(false)}
        title="Add Job Application"
        description="Save a new application directly to your MongoDB database."
        size="lg"
      >
        <ApplicationForm
          onSubmit={handleQuickAdd}
          onCancel={() => setIsAddModalOpen(false)}
          isSubmitting={submitting}
          serverError={formError}
        />
      </Modal>
    </PageContainer>
  );
}
