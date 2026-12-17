import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Award,
  BarChart3,
  Briefcase,
  CalendarClock,
  Clock,
  Lightbulb,
  RefreshCw,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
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
  Input,
  LoadingSpinner,
} from '../components/ui';
import { useTheme } from '../context/ThemeContext.jsx';
import { getAnalyticsOverview } from '../services/applicationService.js';
import {
  STATUS_COLORS,
  subscribeApplicationsUpdated,
} from '../utils/applicationConstants.js';
import { generateApplicationInsights } from '../utils/insightsGenerator.js';

const TIME_RANGES = [
  { value: '7d', label: '7 Days' },
  { value: '30d', label: '30 Days' },
  { value: '90d', label: '90 Days' },
  { value: '6m', label: '6 Months' },
  { value: 'all', label: 'All Time' },
  { value: 'custom', label: 'Custom' },
];

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;

  const firstPayload = payload[0]?.payload || {};
  const heading =
    label ||
    firstPayload.label ||
    firstPayload.status ||
    firstPayload.source ||
    payload[0]?.name ||
    '';

  return (
    <div className="rounded-xl border border-[#C7C4D8] bg-white px-3 py-2 text-xs shadow-md dark:border-[#464555] dark:bg-[#2A2933]">
      <p className="font-semibold text-[#1B1B24] dark:text-[#E4E1EE]">
        {heading}
      </p>
      <div className="mt-1 space-y-0.5">
        {payload.map((entry) => (
          <p
            key={`${entry.dataKey}-${entry.name}`}
            className="flex items-center justify-between gap-3 text-[#464555] tabular-nums dark:text-[#C7C4D8]"
          >
            <span>{entry.name || entry.dataKey}:</span>
            <span className="font-semibold text-[#1B1B24] dark:text-[#E4E1EE]">
              {entry.value}
              {firstPayload.percentage !== undefined &&
              entry.dataKey === 'count'
                ? ` (${firstPayload.percentage}%)`
                : ''}
            </span>
          </p>
        ))}
      </div>
    </div>
  );
}

export default function Analytics() {
  const { isDark } = useTheme();

  const [range, setRange] = useState('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [appliedCustom, setAppliedCustom] = useState({
    startDate: '',
    endDate: '',
  });
  const [dateRangeError, setDateRangeError] = useState('');

  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    if (
      range === 'custom' &&
      !appliedCustom.startDate &&
      !appliedCustom.endDate
    ) {
      return;
    }

    setLoading(true);
    setError('');
    try {
      const params = { range };
      if (range === 'custom') {
        if (appliedCustom.startDate) params.startDate = appliedCustom.startDate;
        if (appliedCustom.endDate) params.endDate = appliedCustom.endDate;
      }
      const res = await getAnalyticsOverview(params);
      setOverview(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [range, appliedCustom]);

  useEffect(() => {
    loadAnalytics();
    return subscribeApplicationsUpdated(loadAnalytics);
  }, [loadAnalytics]);

  const handleSelectRange = (nextRange) => {
    setDateRangeError('');
    setRange(nextRange);
    if (nextRange !== 'custom') {
      setAppliedCustom({ startDate: '', endDate: '' });
    }
  };

  const handleApplyCustomRange = (event) => {
    event.preventDefault();
    setDateRangeError('');

    if (!customStart && !customEnd) {
      setDateRangeError('Select at least a start date or an end date.');
      return;
    }
    if (customStart && customEnd && customStart > customEnd) {
      setDateRangeError('Start date cannot be later than end date.');
      return;
    }

    setRange('custom');
    setAppliedCustom({
      startDate: customStart,
      endDate: customEnd,
    });
  };

  const gridStroke = isDark ? '#35343E' : '#E4E1EE';
  const axisStroke = isDark ? '#464555' : '#C7C4D8';
  const tickFill = isDark ? '#C7C4D8' : '#464555';
  const accentColor = isDark ? '#C3C0FF' : '#3525CD';
  const interviewColor = isDark ? '#FBBF24' : '#B45309';
  const offerColor = isDark ? '#4ADE80' : '#15803D';

  const total = overview?.totalApplications ?? 0;
  const reachedInterviewCount = overview?.reachedInterviewCount ?? 0;
  const selectedCount = overview?.selectedCount ?? 0;
  const offerCount = overview?.offerCount ?? 0;

  const statusData = (overview?.statusDistribution || []).map((item) => ({
    ...item,
    fill: STATUS_COLORS[item.status] || '#64748b',
  }));
  const nonZeroStatusData = statusData.filter((d) => d.count > 0);

  const weeklyData = overview?.weeklyTrends || [];
  const monthlyData = overview?.monthlyPerformance || [];
  const sourceData = overview?.sourcePerformance || [];
  const strongestSource = overview?.strongestSource || null;
  const insights = generateApplicationInsights(overview);

  const pct = (count) => (total > 0 ? Math.round((count / total) * 100) : 0);
  const funnelLayers = [
    {
      label: 'Total Applied',
      count: total,
      percent: total > 0 ? 100 : 0,
      widthClass: 'w-full',
      colorClass: 'bg-[#E0F2FE] text-[#0369A1]',
      to: '/applications',
    },
    {
      label: 'Reached Interview',
      count: reachedInterviewCount,
      percent: pct(reachedInterviewCount),
      widthClass: 'w-4/5 min-w-[235px] max-w-full',
      colorClass: 'bg-[#FEF3C7] text-[#B45309]',
      to: '/applications?status=Interview',
    },
    {
      label: 'Selected',
      count: selectedCount,
      percent: pct(selectedCount),
      widthClass: 'w-3/5 min-w-[205px] max-w-full',
      colorClass: 'bg-[#4F46E5] text-[#DAD7FF]',
      to: '/applications?status=Selected',
    },
    {
      label: 'Offers Received',
      count: offerCount,
      percent: pct(offerCount),
      widthClass: 'w-2/5 min-w-[175px] max-w-full',
      colorClass: 'bg-[#DCFCE7] text-[#15803D]',
      to: '/applications?status=Offer%20Received',
    },
  ];

  const recentMonthlyDeltas = monthlyData.slice(-4);
  const monthSpanLabel =
    monthlyData.length === 0
      ? 'NO DATED DATA'
      : monthlyData.length === 1
        ? monthlyData[0].label.toUpperCase()
        : `${monthlyData[0].shortUpper} – ${monthlyData[monthlyData.length - 1].label.toUpperCase()}`;

  const rangeCaptionMap = {
    '7d': 'Submitted in last 7 days',
    '30d': 'Submitted in last 30 days',
    '90d': 'Submitted in last 90 days',
    '6m': 'Submitted in last 6 months',
    all: 'Across all tracked roles',
    custom: 'Within custom date window',
  };

  return (
    <PageContainer
      title="Smart Application Insights"
      description="Real-time conversion metrics, response speed, job source effectiveness, and application trends from MongoDB."
      actions={
        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label="Time range"
            className="flex flex-wrap items-center gap-1 rounded-xl border border-[#C7C4D8]/60 bg-[#F0ECF9] p-1 dark:border-[#464555]/60 dark:bg-[#1F1F28]"
          >
            {TIME_RANGES.map((option) => {
              const active = range === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleSelectRange(option.value)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors duration-120 ${
                    active
                      ? 'bg-[#3525CD] text-white shadow-xs dark:bg-[#C3C0FF] dark:text-[#1D00A5]'
                      : 'text-[#464555] hover:text-[#1B1B24] dark:text-[#C7C4D8] dark:hover:text-[#E4E1EE]'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={loadAnalytics}
            isLoading={loading}
            title="Refresh analytics from database"
          >
            {!loading && <RefreshCw className="h-3.5 w-3.5" />}
            Refresh
          </Button>
        </div>
      }
    >
      {/* Custom Date Range Controls */}
      {range === 'custom' && (
        <Card className="mb-6">
          <CardContent className="p-4">
            <form
              onSubmit={handleApplyCustomRange}
              className="flex flex-wrap items-end gap-4"
            >
              <div className="w-full sm:w-48">
                <Input
                  label="Start Date"
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                />
              </div>
              <div className="w-full sm:w-48">
                <Input
                  label="End Date"
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                />
              </div>
              <Button type="submit" variant="primary" size="md">
                Apply Date Range
              </Button>
              {dateRangeError && (
                <p className="text-xs font-medium text-[#BA1A1A] dark:text-[#FFB4AB]">
                  {dateRangeError}
                </p>
              )}
            </form>
          </CardContent>
        </Card>
      )}

      {loading && (
        <Card>
          <CardContent>
            <LoadingSpinner fullPage label="Analyzing application records..." />
          </CardContent>
        </Card>
      )}

      {!loading && error && (
        <Card>
          <CardContent className="py-10 text-center">
            <AlertCircle className="mx-auto h-8 w-8 text-[#BA1A1A] dark:text-[#FFB4AB]" />
            <h2 className="font-display mt-3 text-base font-semibold text-[#1B1B24] dark:text-[#E4E1EE]">
              Failed to load analytics
            </h2>
            <p className="mt-1 text-sm text-[#464555] dark:text-[#C7C4D8]">
              {error}
            </p>
            <Button variant="secondary" className="mt-4" onClick={loadAnalytics}>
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
              title={
                range === 'all'
                  ? 'No application data to analyze yet'
                  : 'No applications in this time range'
              }
              description={
                range === 'all'
                  ? 'Add job applications to unlock conversion rates, response speed metrics, weekly trends, and source insights.'
                  : 'Try expanding the filter to 6 Months or All Time to inspect earlier applications.'
              }
              action={
                range === 'all' ? (
                  <Link to="/applications">
                    <Button variant="primary">Add Your First Application</Button>
                  </Link>
                ) : (
                  <Button
                    variant="secondary"
                    onClick={() => handleSelectRange('all')}
                  >
                    Show All Time
                  </Button>
                )
              }
            />
          </CardContent>
        </Card>
      )}

      {!loading && !error && total > 0 && (
        <div className="space-y-6 lg:space-y-8">
          {/* 4-Column Summary KPIs */}
          <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#C7C4D8]/60 bg-[#F0ECF9] p-4 shadow-xs sm:p-5 dark:border-[#464555]/60 dark:bg-[#1F1F28]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#464555] sm:text-sm dark:text-[#C7C4D8]">
                  Total Applications
                </span>
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E3E0F4] text-[#3525CD] dark:bg-[#4F46E5] dark:text-[#DAD7FF]">
                  <Briefcase className="h-4 w-4" />
                </div>
              </div>
              <p className="font-display text-[28px] leading-[32px] font-bold tracking-tight text-[#1B1B24] tabular-nums lg:text-[34px] lg:leading-[38px] dark:text-[#E4E1EE]">
                {total}
              </p>
              <span className="text-xs font-medium text-[#777587] dark:text-[#918FA1]">
                {rangeCaptionMap[range] || 'Across tracked roles'}
              </span>
            </div>

            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#C7C4D8]/60 bg-[#F0ECF9] p-4 shadow-xs sm:p-5 dark:border-[#464555]/60 dark:bg-[#1F1F28]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#464555] sm:text-sm dark:text-[#C7C4D8]">
                  App-to-Interview
                </span>
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]">
                  <CalendarClock className="h-4 w-4" />
                </div>
              </div>
              <p className="font-display text-[28px] leading-[32px] font-bold tracking-tight text-[#3525CD] tabular-nums lg:text-[34px] lg:leading-[38px] dark:text-[#C3C0FF]">
                {overview.applicationToInterviewRate}%
              </p>
              <span className="text-xs font-medium text-[#777587] dark:text-[#918FA1]">
                {reachedInterviewCount} of {total} reached interviews
              </span>
            </div>

            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#C7C4D8]/60 bg-[#F0ECF9] p-4 shadow-xs sm:p-5 dark:border-[#464555]/60 dark:bg-[#1F1F28]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#464555] sm:text-sm dark:text-[#C7C4D8]">
                  Interview-to-Offer
                </span>
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
                  <Award className="h-4 w-4" />
                </div>
              </div>
              <p className="font-display text-[28px] leading-[32px] font-bold tracking-tight text-[#1B1B24] tabular-nums lg:text-[34px] lg:leading-[38px] dark:text-[#E4E1EE]">
                {overview.interviewToOfferRate !== null
                  ? `${overview.interviewToOfferRate}%`
                  : 'N/A'}
              </p>
              <span className="text-xs font-medium text-[#777587] dark:text-[#918FA1]">
                {reachedInterviewCount > 0
                  ? `${offerCount} offer${offerCount === 1 ? '' : 's'} from ${reachedInterviewCount} interviewed`
                  : 'No interviews recorded in range'}
              </span>
            </div>

            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#C7C4D8]/60 bg-[#F0ECF9] p-4 shadow-xs sm:p-5 dark:border-[#464555]/60 dark:bg-[#1F1F28]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#464555] sm:text-sm dark:text-[#C7C4D8]">
                  Avg Response Time
                </span>
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E0F2FE] text-[#0369A1]">
                  <Clock className="h-4 w-4" />
                </div>
              </div>
              <p className="font-display text-[28px] leading-[32px] font-bold tracking-tight text-[#1B1B24] tabular-nums lg:text-[34px] lg:leading-[38px] dark:text-[#E4E1EE]">
                {overview.averageResponseTimeDays !== null
                  ? `${overview.averageResponseTimeDays}d`
                  : 'N/A'}
              </p>
              <span className="text-xs font-medium text-[#777587] dark:text-[#918FA1]">
                {overview.responseTimeSampleSize > 0
                  ? `Based on ${overview.responseTimeSampleSize} recorded ${
                      overview.responseTimeSampleSize === 1
                        ? 'response'
                        : 'responses'
                    }`
                  : 'No response dates recorded'}
              </span>
            </div>
          </section>

          {/* Rule-Based Smart Insights */}
          {insights.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E3E0F4] text-[#3525CD] dark:bg-[#4F46E5] dark:text-[#DAD7FF]">
                    <Lightbulb className="h-4 w-4" />
                  </div>
                  <div>
                    <CardTitle className="text-base sm:text-lg">
                      Data-Backed Insights
                    </CardTitle>
                    <CardDescription>
                      Observations calculated directly from your MongoDB records
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3 md:grid-cols-2">
                  {insights.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-[#C7C4D8]/50 bg-[#F5F2FF] p-3.5 dark:border-[#464555]/50 dark:bg-[#1B1B24]"
                    >
                      <p className="text-xs font-semibold text-[#3525CD] dark:text-[#C3C0FF]">
                        {item.title}
                      </p>
                      <p className="mt-1 text-sm text-[#1B1B24] dark:text-[#E4E1EE]">
                        {item.text}
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Funnel + Weekly Application Trends */}
          <section className="grid gap-6 lg:grid-cols-12">
            <Card className="funnel-3d-wrap flex flex-col justify-between lg:col-span-5">
              <CardHeader>
                <div>
                  <CardTitle className="text-lg sm:text-xl">
                    Conversion Funnel
                  </CardTitle>
                  <CardDescription>
                    Unique progression from application to offer
                  </CardDescription>
                </div>
                <span className="font-mono text-xs font-medium text-[#3525CD] tabular-nums dark:text-[#C3C0FF]">
                  {total} TOTAL
                </span>
              </CardHeader>

              <CardContent className="flex flex-1 flex-col items-center justify-center gap-3 py-6">
                {funnelLayers.map((layer) => (
                  <Link
                    key={layer.label}
                    to={layer.to}
                    title={`View ${layer.label} in Applications`}
                    className={`funnel-3d-layer flex items-center justify-between rounded-xl px-5 py-3 shadow-sm ${layer.widthClass} ${layer.colorClass}`}
                  >
                    <span className="text-sm font-semibold">{layer.label}</span>
                    <span className="font-mono text-xs font-medium tabular-nums">
                      {layer.count} ({layer.percent}%)
                    </span>
                  </Link>
                ))}
              </CardContent>
            </Card>

            <Card className="flex flex-col justify-between lg:col-span-7">
              <CardHeader>
                <div>
                  <CardTitle className="text-lg sm:text-xl">
                    Weekly Application Trends
                  </CardTitle>
                  <CardDescription>
                    Submissions and interviews grouped by week (UTC Monday start)
                  </CardDescription>
                </div>
                <span className="font-mono text-xs font-medium text-[#464555] tabular-nums dark:text-[#C7C4D8]">
                  {weeklyData.length} {weeklyData.length === 1 ? 'WEEK' : 'WEEKS'}
                </span>
              </CardHeader>

              <CardContent>
                {weeklyData.length === 0 ? (
                  <EmptyState
                    icon={BarChart3}
                    title="No weekly records"
                    description="Applications with an applied date populate weekly velocity."
                  />
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={weeklyData}
                        margin={{ top: 10, right: 16, left: -14, bottom: 4 }}
                      >
                        <CartesianGrid
                          strokeDasharray="4 4"
                          stroke={gridStroke}
                          vertical={false}
                        />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 12, fill: tickFill }}
                          axisLine={{ stroke: axisStroke }}
                          tickLine={false}
                          minTickGap={16}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fontSize: 12, fill: tickFill }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip content={<ChartTooltip />} />
                        <Legend
                          verticalAlign="bottom"
                          height={30}
                          wrapperStyle={{ fontSize: '12px', color: tickFill }}
                        />
                        <Line
                          type="monotone"
                          name="Submitted"
                          dataKey="submitted"
                          stroke={accentColor}
                          strokeWidth={3}
                          dot={{ r: 4, fill: accentColor, strokeWidth: 0 }}
                          activeDot={{ r: 6, fill: accentColor }}
                        />
                        <Line
                          type="monotone"
                          name="Interviews"
                          dataKey="interviews"
                          stroke={interviewColor}
                          strokeWidth={2}
                          strokeDasharray="5 4"
                          dot={{ r: 3, fill: interviewColor, strokeWidth: 0 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          </section>

          {/* Monthly Performance Comparison */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle className="text-lg sm:text-xl">
                  Monthly Performance Comparison
                </CardTitle>
                <CardDescription>
                  Monthly applications submitted vs. interviews reached and offers received
                </CardDescription>
              </div>
              <span className="font-mono text-xs font-medium text-[#464555] tabular-nums dark:text-[#C7C4D8]">
                {monthSpanLabel}
              </span>
            </CardHeader>
            <CardContent className="space-y-4">
              {monthlyData.length === 0 ? (
                <EmptyState
                  icon={BarChart3}
                  title="No monthly records"
                  description="Applications with valid applied dates populate monthly comparisons."
                />
              ) : (
                <>
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={monthlyData}
                        margin={{ top: 10, right: 16, left: -12, bottom: 5 }}
                      >
                        <CartesianGrid
                          strokeDasharray="4 4"
                          stroke={gridStroke}
                          vertical={false}
                        />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 12, fill: tickFill }}
                          axisLine={{ stroke: axisStroke }}
                          tickLine={false}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fontSize: 12, fill: tickFill }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip content={<ChartTooltip />} />
                        <Legend
                          verticalAlign="bottom"
                          height={32}
                          wrapperStyle={{ fontSize: '12px', color: tickFill }}
                        />
                        <Bar
                          name="Submitted"
                          dataKey="submitted"
                          fill={accentColor}
                          radius={[5, 5, 0, 0]}
                          maxBarSize={28}
                        />
                        <Bar
                          name="Interviews"
                          dataKey="interviews"
                          fill={interviewColor}
                          radius={[5, 5, 0, 0]}
                          maxBarSize={28}
                        />
                        <Bar
                          name="Offers"
                          dataKey="offers"
                          fill={offerColor}
                          radius={[5, 5, 0, 0]}
                          maxBarSize={28}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="grid gap-2.5 border-t border-[#C7C4D8]/40 pt-4 sm:grid-cols-2 lg:grid-cols-4 dark:border-[#464555]/40">
                    {recentMonthlyDeltas.map((item) => (
                      <div
                        key={item.month}
                        className="rounded-xl bg-[#F5F2FF] px-3 py-2.5 text-xs dark:bg-[#1B1B24]"
                      >
                        <div className="flex items-center justify-between font-semibold text-[#1B1B24] dark:text-[#E4E1EE]">
                          <span>{item.label}</span>
                          <span className="font-mono tabular-nums">
                            {item.submitted} sent
                          </span>
                        </div>
                        <p className="mt-1 text-[#464555] tabular-nums dark:text-[#C7C4D8]">
                          {item.interviews} interviews &middot; {item.offers}{' '}
                          offers
                          {item.submittedChangePct !== null
                            ? ` · ${item.submittedChangePct > 0 ? '+' : ''}${item.submittedChangePct}% MoM`
                            : ''}
                        </p>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Status Distribution + Job Source Performance */}
          <section className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-5">
              <CardHeader>
                <div>
                  <CardTitle className="text-lg">
                    Status Distribution
                  </CardTitle>
                  <CardDescription>
                    Counts and share across all {total} matching records
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {nonZeroStatusData.length === 0 ? (
                  <EmptyState
                    icon={BarChart3}
                    title="No status data"
                    description="Records will appear here once created."
                  />
                ) : (
                  <>
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={nonZeroStatusData}
                            dataKey="count"
                            nameKey="status"
                            cx="50%"
                            cy="50%"
                            innerRadius={58}
                            outerRadius={88}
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
                            wrapperStyle={{ fontSize: '12px', color: tickFill }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="space-y-2 border-t border-[#C7C4D8]/40 pt-3 dark:border-[#464555]/40">
                      {statusData.map((row) => (
                        <div
                          key={row.status}
                          className="flex items-center justify-between text-xs"
                        >
                          <span className="font-medium text-[#464555] dark:text-[#C7C4D8]">
                            {row.status}
                          </span>
                          <span className="font-mono font-semibold text-[#1B1B24] tabular-nums dark:text-[#E4E1EE]">
                            {row.count} ({row.percentage}%)
                          </span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            <Card className="lg:col-span-7">
              <CardHeader>
                <div>
                  <CardTitle className="text-lg">
                    Job Source Performance
                  </CardTitle>
                  <CardDescription>
                    Applications, interviews, and offers by job source
                    {strongestSource
                      ? ` · Top: ${strongestSource.source} (${strongestSource.applications} apps)`
                      : ''}
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {sourceData.length === 0 ? (
                  <EmptyState
                    icon={BarChart3}
                    title="No source data yet"
                    description="Create applications with a job source to compare platform performance."
                  />
                ) : (
                  <>
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={sourceData}
                          margin={{ top: 10, right: 16, left: -12, bottom: 5 }}
                        >
                          <CartesianGrid
                            strokeDasharray="4 4"
                            stroke={gridStroke}
                            vertical={false}
                          />
                          <XAxis
                            dataKey="source"
                            tick={{ fontSize: 11, fill: tickFill }}
                            axisLine={{ stroke: axisStroke }}
                            tickLine={false}
                          />
                          <YAxis
                            allowDecimals={false}
                            tick={{ fontSize: 12, fill: tickFill }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <Tooltip content={<ChartTooltip />} />
                          <Legend
                            verticalAlign="bottom"
                            height={30}
                            wrapperStyle={{ fontSize: '12px', color: tickFill }}
                          />
                          <Bar
                            name="Applications"
                            dataKey="applications"
                            fill={accentColor}
                            radius={[5, 5, 0, 0]}
                            maxBarSize={28}
                          />
                          <Bar
                            name="Interviews"
                            dataKey="interviews"
                            fill={interviewColor}
                            radius={[5, 5, 0, 0]}
                            maxBarSize={28}
                          />
                          <Bar
                            name="Offers"
                            dataKey="offers"
                            fill={offerColor}
                            radius={[5, 5, 0, 0]}
                            maxBarSize={28}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="overflow-x-auto border-t border-[#C7C4D8]/40 pt-3 dark:border-[#464555]/40">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="text-[#777587] dark:text-[#918FA1]">
                            <th className="py-1.5 font-semibold">Source</th>
                            <th className="py-1.5 text-right font-semibold">
                              Apps
                            </th>
                            <th className="py-1.5 text-right font-semibold">
                              Interview %
                            </th>
                            <th className="py-1.5 text-right font-semibold">
                              Offer %
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#C7C4D8]/30 dark:divide-[#464555]/30">
                          {sourceData.map((row) => (
                            <tr key={row.source}>
                              <td className="py-2 font-semibold text-[#1B1B24] dark:text-[#E4E1EE]">
                                {row.source}
                              </td>
                              <td className="py-2 text-right font-mono tabular-nums text-[#464555] dark:text-[#C7C4D8]">
                                {row.applications}
                              </td>
                              <td className="py-2 text-right font-mono tabular-nums text-[#1B1B24] dark:text-[#E4E1EE]">
                                {row.interviewRate}% ({row.interviews})
                              </td>
                              <td className="py-2 text-right font-mono tabular-nums text-[#1B1B24] dark:text-[#E4E1EE]">
                                {row.offerRate}% ({row.offers})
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
          </section>
        </div>
      )}
    </PageContainer>
  );
}
