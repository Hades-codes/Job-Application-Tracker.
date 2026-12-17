import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Award,
  BarChart3,
  Briefcase,
  CalendarClock,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PageContainer } from '../components/layout';
import {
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
import { getApplicationStats } from '../services/applicationService.js';
import {
  JOB_TYPE_COLORS,
  STATUS_COLORS,
  formatMonthLabel,
} from '../utils/applicationConstants.js';

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  const entry = payload[0];

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
      <p className="font-semibold text-slate-900">
        {label || entry.name || entry.payload?.status || entry.payload?.jobType}
      </p>
      <p className="mt-0.5 text-slate-600 tabular-nums">
        Applications: <span className="font-semibold text-slate-900">{entry.value}</span>
      </p>
    </div>
  );
}

export default function Analytics() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getApplicationStats();
      setStats(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const total = stats?.totalApplications ?? 0;
  const statusData = (stats?.statusBreakdown || []).map((item) => ({
    ...item,
    fill: STATUS_COLORS[item.status] || '#64748b',
  }));
  const nonZeroStatusData = statusData.filter((d) => d.count > 0);

  const jobTypeData = (stats?.jobTypeBreakdown || []).map((item) => ({
    ...item,
    fill: JOB_TYPE_COLORS[item.jobType] || '#64748b',
  }));

  const monthlyData = (stats?.monthlyActivity || []).map((item) => ({
    ...item,
    label: formatMonthLabel(item.month),
  }));

  const conversionStats = stats?.interviewAndOfferStats || {};
  const conversionFunnelData = [
    { stage: 'Total Applied', count: total, fill: '#3b82f6' },
    {
      stage: 'Interviews',
      count: conversionStats.scheduledInterviewsCount ?? 0,
      fill: '#f59e0b',
    },
    {
      stage: 'Selected',
      count: conversionStats.selectedCount ?? 0,
      fill: '#10b981',
    },
    {
      stage: 'Offers',
      count: conversionStats.offerCount ?? 0,
      fill: '#4f46e5',
    },
  ];

  return (
    <PageContainer
      title="Analytics"
      description="Real-time visualizations calculated from your MongoDB job applications."
      actions={
        <Button
          variant="secondary"
          size="sm"
          onClick={loadStats}
          isLoading={loading}
          title="Refresh analytics from database"
        >
          {!loading && <RefreshCw className="h-3.5 w-3.5" />}
          Refresh
        </Button>
      }
    >
      {loading && (
        <Card>
          <CardContent>
            <LoadingSpinner fullPage label="Calculating analytics..." />
          </CardContent>
        </Card>
      )}

      {!loading && error && (
        <Card>
          <CardContent className="py-10 text-center">
            <AlertCircle className="mx-auto h-8 w-8 text-rose-500" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              Failed to load analytics
            </h2>
            <p className="mt-1 text-sm text-slate-500">{error}</p>
            <Button variant="secondary" className="mt-4" onClick={loadStats}>
              <RefreshCw className="h-4 w-4" />
              Retry
            </Button>
          </CardContent>
        </Card>
      )}

      {!loading && !error && total === 0 && (
        <Card>
          <CardContent>
            <EmptyState
              icon={BarChart3}
              title="No application data to analyze yet"
              description="Add job applications to unlock status distributions, job type charts, monthly activity trends, and interview conversion metrics."
              action={
                <Link to="/applications">
                  <Button variant="primary">Add Your First Application</Button>
                </Link>
              }
            />
          </CardContent>
        </Card>
      )}

      {!loading && !error && total > 0 && (
        <div className="space-y-6">
          {/* Interview & Offer KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Total Applications"
              value={total}
              sublabel="Stored in MongoDB"
              icon={Briefcase}
              tone="indigo"
            />
            <StatCard
              label="Interview Rate"
              value={`${conversionStats.interviewRate ?? 0}%`}
              sublabel={`${conversionStats.scheduledInterviewsCount ?? 0} reached interview`}
              icon={CalendarClock}
              tone="amber"
            />
            <StatCard
              label="Offer Rate"
              value={`${conversionStats.offerRate ?? 0}%`}
              sublabel={`${conversionStats.offerCount ?? 0} offers received`}
              icon={Award}
              tone="emerald"
            />
            <StatCard
              label="Positive Outcomes"
              value={conversionStats.positiveOutcomes ?? 0}
              sublabel={`${conversionStats.selectedCount ?? 0} selected · ${conversionStats.offerCount ?? 0} offers`}
              icon={TrendingUp}
              tone="blue"
            />
          </div>

          {/* Charts Grid */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Applications by Status */}
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Applications by Status</CardTitle>
                  <CardDescription>
                    Breakdown across all five pipeline stages
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                {nonZeroStatusData.length === 0 ? (
                  <EmptyState
                    icon={BarChart3}
                    title="No status data"
                    description="Records will appear here once created."
                  />
                ) : (
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={nonZeroStatusData}
                          dataKey="count"
                          nameKey="status"
                          cx="50%"
                          cy="50%"
                          innerRadius={62}
                          outerRadius={94}
                          paddingAngle={3}
                        >
                          {nonZeroStatusData.map((entry) => (
                            <Cell key={entry.status} fill={entry.fill} />
                          ))}
                        </Pie>
                        <Tooltip content={<ChartTooltip />} />
                        <Legend
                          verticalAlign="bottom"
                          height={36}
                          wrapperStyle={{ fontSize: '12px' }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Applications by Job Type */}
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Applications by Job Type</CardTitle>
                  <CardDescription>
                    Comparison across Internship, Full-time, Part-time, and Contract
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={jobTypeData}
                      margin={{ top: 10, right: 16, left: -12, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis
                        dataKey="jobType"
                        tick={{ fontSize: 12, fill: '#475569' }}
                        axisLine={{ stroke: '#cbd5e1' }}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 12, fill: '#475569' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip content={<ChartTooltip />} />
                      <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={54}>
                        {jobTypeData.map((entry) => (
                          <Cell key={entry.jobType} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Monthly Application Activity */}
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Monthly Application Activity</CardTitle>
                  <CardDescription>
                    Applications submitted per month based on applied date
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                {monthlyData.length === 0 ? (
                  <EmptyState
                    icon={BarChart3}
                    title="No dated applications"
                    description="Applications with an applied date will populate this timeline."
                  />
                ) : (
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={monthlyData}
                        margin={{ top: 10, right: 16, left: -12, bottom: 5 }}
                      >
                        <defs>
                          <linearGradient
                            id="monthlyFill"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="5%"
                              stopColor="#4f46e5"
                              stopOpacity={0.25}
                            />
                            <stop
                              offset="95%"
                              stopColor="#4f46e5"
                              stopOpacity={0.02}
                            />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 12, fill: '#475569' }}
                          axisLine={{ stroke: '#cbd5e1' }}
                          tickLine={false}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fontSize: 12, fill: '#475569' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip content={<ChartTooltip />} />
                        <Area
                          type="monotone"
                          dataKey="count"
                          stroke="#4f46e5"
                          strokeWidth={2}
                          fill="url(#monthlyFill)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Application Conversion Overview */}
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Application Conversion Overview</CardTitle>
                  <CardDescription>
                    Progression from total applications to interviews, selections, and offers
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={conversionFunnelData}
                      layout="vertical"
                      margin={{ top: 10, right: 24, left: 20, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis
                        type="number"
                        allowDecimals={false}
                        tick={{ fontSize: 12, fill: '#475569' }}
                        axisLine={{ stroke: '#cbd5e1' }}
                        tickLine={false}
                      />
                      <YAxis
                        type="category"
                        dataKey="stage"
                        width={96}
                        tick={{ fontSize: 12, fill: '#334155' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip content={<ChartTooltip />} />
                      <Bar dataKey="count" radius={[0, 6, 6, 0]} maxBarSize={32}>
                        {conversionFunnelData.map((entry) => (
                          <Cell key={entry.stage} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </PageContainer>
  );
}
