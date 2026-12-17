import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Briefcase,
  CalendarClock,
  Clock,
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
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  LoadingSpinner,
} from '../components/ui';
import { StatCard } from '../components/applications';
import { useTheme } from '../context/ThemeContext.jsx';
import {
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
  subscribeApplicationsUpdated,
} from '../utils/applicationConstants.js';

const RING_CIRCUMFERENCE = 2 * Math.PI * 48; // ~301.59

export default function Dashboard() {
  const outletContext = useOutletContext();
  const { isDark } = useTheme();
  const momentumCardRef = useRef(null);

  const [stats, setStats] = useState(null);
  const [recentApps, setRecentApps] = useState([]);
  const [weeklySent, setWeeklySent] = useState(0);
  const [upcomingInterviews, setUpcomingInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, appsRes, interviewsRes] = await Promise.all([
        getApplicationStats(),
        getApplications({ limit: 100, sort: '-appliedDate' }),
        getUpcomingInterviews(),
      ]);

      const allFetched = appsRes.data || [];
      setRecentApps(allFetched.slice(0, 5));

      const now = new Date();
      const sevenDaysAgoUtc = Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() - 6
      );
      const sentLast7Days = allFetched.filter((app) => {
        if (!app.appliedDate) return false;
        const t = new Date(app.appliedDate).getTime();
        return !Number.isNaN(t) && t >= sevenDaysAgoUtc;
      }).length;

      setWeeklySent(sentLast7Days);
      setStats(statsRes.data);
      setUpcomingInterviews(interviewsRes.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    return subscribeApplicationsUpdated(loadDashboard);
  }, [loadDashboard]);

  const handleMomentumPointerMove = (event) => {
    const card = momentumCardRef.current;
    if (
      !card ||
      document.documentElement.classList.contains('no-3d') ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    card.style.transform = `rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(
      x * 5
    ).toFixed(2)}deg)`;
  };

  const handleMomentumPointerLeave = () => {
    const card = momentumCardRef.current;
    if (card) {
      card.style.transform = 'rotateX(0deg) rotateY(0deg)';
    }
  };

  const openQuickAdd = () => {
    outletContext?.onOpenQuickAdd?.();
  };

  const { displayName, weeklyGoal } = getWorkspacePreferences();
  const dashboardTitle =
    displayName && displayName !== 'Job Seeker'
      ? `Welcome back, ${displayName}`
      : 'Welcome back';

  const total = stats?.totalApplications ?? 0;
  const byStatus = stats?.byStatus || {};

  const momentumRatio = weeklyGoal > 0 ? Math.min(1, weeklySent / weeklyGoal) : 0;
  const momentumPct = Math.round(momentumRatio * 100);
  const ringOffset = RING_CIRCUMFERENCE * (1 - momentumRatio);

  return (
    <PageContainer
      title={dashboardTitle}
      description="Track your job search momentum, upcoming interviews, and application progress."
      actions={
        <Button
          variant="primary"
          size="md"
          className="w-full sm:w-auto lg:hidden"
          title="Add a new job application"
          onClick={openQuickAdd}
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
            <AlertCircle className="mx-auto h-8 w-8 text-[#BA1A1A] dark:text-[#FFB4AB]" />
            <h2 className="font-display mt-3 text-base font-semibold text-[#1B1B24] dark:text-[#E4E1EE]">
              Failed to load dashboard data
            </h2>
            <p className="mt-1 text-sm text-[#464555] dark:text-[#C7C4D8]">
              {error}
            </p>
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
        <div className="space-y-6 lg:space-y-8">
          {/* KPI Bento Row (2x2 on mobile, 5-column row on desktop) */}
          <div className="grid grid-cols-2 items-stretch gap-3 sm:gap-4 lg:grid-cols-5">
            <StatCard
              label="Total Applications"
              value={total}
              sublabel="All recorded roles"
              icon={Briefcase}
              tone="indigo"
              to="/applications"
            />
            <StatCard
              label="Applied"
              value={byStatus.Applied ?? 0}
              sublabel="Awaiting response"
              icon={Clock}
              tone="blue"
              to="/applications?status=Applied"
            />
            <StatCard
              label="Interviews"
              value={byStatus.Interview ?? 0}
              sublabel={`${stats?.interviewAndOfferStats?.upcomingInterviewsCount ?? 0} upcoming`}
              icon={CalendarClock}
              tone="amber"
              to="/applications?status=Interview"
            />
            <StatCard
              label="Offers Received"
              value={byStatus['Offer Received'] ?? 0}
              sublabel={`${byStatus.Selected ?? 0} selected`}
              icon={Award}
              tone="emerald"
              to="/applications?status=Offer%20Received"
            />
            <div className="col-span-2 lg:col-span-1">
              <StatCard
                label="Rejected"
                value={byStatus.Rejected ?? 0}
                sublabel="Closed roles"
                icon={XCircle}
                tone="rose"
                to="/applications?status=Rejected"
              />
            </div>
          </div>

          {/* 12-Column Split: 3D Search Momentum & Pipeline + Upcoming Interviews */}
          <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
            {/* Left 7 Cols: 3D Momentum & Pipeline Breakdown */}
            <section
              className="momentum-3d-wrap lg:col-span-7"
              aria-label="Weekly job search momentum and pipeline breakdown"
            >
              <div
                ref={momentumCardRef}
                onPointerMove={handleMomentumPointerMove}
                onPointerLeave={handleMomentumPointerLeave}
                className="momentum-3d-card flex h-full flex-col justify-between gap-6 rounded-2xl border border-[#C7C4D8]/65 bg-white p-5 shadow-xs dark:border-[#464555]/60 dark:bg-[#1F1F28] sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-semibold tracking-tight text-[#1B1B24] dark:text-[#E4E1EE]">
                      Search Momentum &amp; Pipeline
                    </h2>
                    <p className="mt-0.5 text-sm text-[#464555] tabular-nums dark:text-[#C7C4D8]">
                      {weeklySent} of {weeklyGoal} weekly target applications sent
                    </p>
                  </div>
                  <Link
                    to="/analytics"
                    className="text-sm font-semibold text-[#3525CD] hover:underline dark:text-[#C3C0FF]"
                  >
                    Full Analytics
                  </Link>
                </div>

                <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-12">
                  <div className="momentum-3d-depth relative flex items-center justify-center rounded-2xl bg-[#F5F2FF] p-6 dark:bg-[#2A2933] sm:col-span-5">
                    <svg
                      className="h-36 w-36 -rotate-90"
                      viewBox="0 0 120 120"
                      aria-hidden="true"
                    >
                      <circle
                        cx="60"
                        cy="60"
                        r="48"
                        fill="none"
                        stroke={isDark ? '#35343E' : '#E3E0F4'}
                        strokeWidth="10"
                      />
                      <circle
                        cx="60"
                        cy="60"
                        r="48"
                        fill="none"
                        stroke={isDark ? '#C3C0FF' : '#3525CD'}
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray={RING_CIRCUMFERENCE}
                        strokeDashoffset={ringOffset}
                      />
                    </svg>
                    <div className="absolute flex flex-col items-center">
                      <span className="font-display text-2xl font-bold text-[#3525CD] tabular-nums dark:text-[#C3C0FF]">
                        {momentumPct}%
                      </span>
                      <span className="text-xs font-medium text-[#464555] dark:text-[#C7C4D8]">
                        Weekly goal
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5 sm:col-span-7">
                    {APPLICATION_STATUSES.map((statusName) => {
                      const count = byStatus[statusName] ?? 0;
                      const pct =
                        total > 0 ? Math.round((count / total) * 100) : 0;
                      return (
                        <Link
                          key={statusName}
                          to={`/applications?status=${encodeURIComponent(statusName)}`}
                          title={`Filter applications by ${statusName}`}
                          className="flex items-center justify-between rounded-[10px] px-3 py-2 text-sm transition hover:bg-[#F5F2FF] dark:hover:bg-[#2A2933]"
                        >
                          <span className="flex items-center gap-2.5 font-medium text-[#1B1B24] dark:text-[#E4E1EE]">
                            <span
                              className="h-3 w-3 shrink-0 rounded-sm"
                              style={{
                                backgroundColor:
                                  STATUS_COLORS[statusName] || '#464555',
                              }}
                            />
                            {statusName}
                          </span>
                          <span className="font-mono text-xs font-medium text-[#464555] tabular-nums dark:text-[#C7C4D8]">
                            {count} ({pct}%)
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            {/* Right 5 Cols: Upcoming Interviews */}
            <Card className="flex h-full flex-col lg:col-span-5">
              <CardHeader>
                <div>
                  <CardTitle>Upcoming Interviews</CardTitle>
                  <CardDescription>
                    Chronological interview schedule
                  </CardDescription>
                </div>
                <Link
                  to="/kanban"
                  className="text-sm font-semibold text-[#3525CD] hover:underline dark:text-[#C3C0FF]"
                >
                  Open Kanban
                </Link>
              </CardHeader>
              <CardContent className="flex-1">
                {upcomingInterviews.length === 0 ? (
                  <EmptyState
                    icon={CalendarClock}
                    title="No upcoming interviews"
                    description="Add an interview date to any application to track upcoming rounds here."
                  />
                ) : (
                  <ul className="divide-y divide-[#C7C4D8]/40 dark:divide-[#464555]/50">
                    {upcomingInterviews.slice(0, 5).map((item) => {
                      const countdown = formatInterviewCountdown(
                        item.interviewDate
                      );
                      const initial = (item.company || '?').charAt(0).toUpperCase();
                      const isSoon =
                        countdown === 'Today' || countdown === 'Tomorrow';
                      return (
                        <li key={item._id}>
                          <Link
                            to={`/applications/${item._id}`}
                            className="flex items-center justify-between gap-3 rounded-xl px-2 py-3 transition duration-150 hover:bg-[#F5F2FF] dark:hover:bg-[#2A2933]"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <div className="font-display flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E3E0F4] text-sm font-bold text-[#3525CD] dark:bg-[#4F46E5] dark:text-[#DAD7FF]">
                                {initial}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-[#1B1B24] dark:text-[#E4E1EE]">
                                  {item.company}
                                </p>
                                <p className="truncate text-xs text-[#464555] dark:text-[#C7C4D8]">
                                  {item.position}
                                  {item.location ? ` · ${item.location}` : ''}
                                </p>
                              </div>
                            </div>
                            <span
                              className={`font-mono inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                                isSoon
                                  ? 'bg-[#FEF3C7] text-[#B45309]'
                                  : 'bg-[#F5F2FF] text-[#464555] dark:bg-[#2A2933] dark:text-[#C7C4D8]'
                              }`}
                            >
                              {countdown || formatDate(item.interviewDate)}
                            </span>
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
          <Card className="overflow-hidden">
            <CardHeader>
              <div>
                <CardTitle>Recent Applications</CardTitle>
                <CardDescription>
                  Latest 5 roles ordered by applied date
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
                        onClick={openQuickAdd}
                      >
                        <Plus className="h-4 w-4" />
                        Add First Application
                      </Button>
                    }
                  />
                </div>
              ) : (
                <>
                  {/* Mobile compact list */}
                  <ul className="divide-y divide-[#C7C4D8]/40 dark:divide-[#464555]/50 sm:hidden">
                    {recentApps.map((app) => (
                      <li key={app._id}>
                        <Link
                          to={`/applications/${app._id}`}
                          className="flex items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-[#F5F2FF] dark:hover:bg-[#2A2933]"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#1B1B24] dark:text-[#E4E1EE]">
                              {app.company}
                            </p>
                            <p className="truncate text-xs text-[#464555] dark:text-[#C7C4D8]">
                              {app.position} · {app.jobType}
                            </p>
                          </div>
                          <Badge variant={app.status}>{app.status}</Badge>
                        </Link>
                      </li>
                    ))}
                  </ul>

                  {/* Desktop table */}
                  <div className="hidden overflow-x-auto sm:block">
                    <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#C7C4D8]/50 bg-[#F5F2FF]/80 text-xs font-semibold text-[#464555] dark:border-[#464555]/60 dark:bg-[#2A2933] dark:text-[#C7C4D8]">
                          <th className="px-6 py-3">Company</th>
                          <th className="px-6 py-3">Position</th>
                          <th className="px-6 py-3">Job Type</th>
                          <th className="px-6 py-3">Applied Date</th>
                          <th className="px-6 py-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#C7C4D8]/35 dark:divide-[#464555]/50">
                        {recentApps.map((app) => (
                          <tr
                            key={app._id}
                            className="transition hover:bg-[#F5F2FF]/70 dark:hover:bg-[#2A2933]/60"
                          >
                            <td className="px-6 py-4 font-semibold text-[#1B1B24] dark:text-[#E4E1EE]">
                              <Link
                                to={`/applications/${app._id}`}
                                className="hover:text-[#3525CD] hover:underline dark:hover:text-[#C3C0FF]"
                              >
                                {app.company}
                              </Link>
                            </td>
                            <td className="px-6 py-4 text-[#464555] dark:text-[#C7C4D8]">
                              {app.position}
                            </td>
                            <td className="px-6 py-4 text-[#464555] dark:text-[#C7C4D8]">
                              {app.jobType}
                            </td>
                            <td className="font-mono px-6 py-4 text-xs uppercase text-[#464555] tabular-nums dark:text-[#C7C4D8]">
                              {formatDate(app.appliedDate)}
                            </td>
                            <td className="px-6 py-4">
                              <Badge variant={app.status}>{app.status}</Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </PageContainer>
  );
}
