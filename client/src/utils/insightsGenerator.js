/**
 * Generates transparent, deterministic observations strictly from real
 * analytics overview data returned by the backend. Never uses AI or invented numbers.
 */
export const generateApplicationInsights = (overview) => {
  if (!overview || overview.totalApplications === 0) {
    return [];
  }

  const insights = [];
  const {
    totalApplications,
    reachedInterviewCount,
    offerCount,
    applicationToInterviewRate,
    interviewToOfferRate,
    averageResponseTimeDays,
    responseTimeSampleSize,
    monthlyPerformance = [],
    sourcePerformance = [],
    strongestSource,
  } = overview;

  // 1. Latest month submission count & month-over-month activity comparison
  const activeMonths = monthlyPerformance.filter((m) => m.submitted > 0 || m.interviews > 0 || m.offers > 0);
  if (monthlyPerformance.length > 0) {
    const latest = monthlyPerformance[monthlyPerformance.length - 1];
    insights.push({
      id: 'monthly-volume',
      title: 'Application Pace',
      text: `You submitted ${latest.submitted} application${latest.submitted === 1 ? '' : 's'} in ${latest.label}.`,
    });

    if (monthlyPerformance.length >= 2 && latest.submittedChangePct !== null) {
      const prev = monthlyPerformance[monthlyPerformance.length - 2];
      if (latest.submittedChangePct > 0) {
        insights.push({
          id: 'mom-change',
          title: 'Month-over-Month Trend',
          text: `Your application activity increased ${latest.submittedChangePct}% in ${latest.label} compared with ${prev.label}.`,
        });
      } else if (latest.submittedChangePct < 0) {
        insights.push({
          id: 'mom-change',
          title: 'Month-over-Month Trend',
          text: `Your application activity decreased ${Math.abs(latest.submittedChangePct)}% in ${latest.label} compared with ${prev.label}.`,
        });
      } else if (activeMonths.length > 1) {
        insights.push({
          id: 'mom-change',
          title: 'Month-over-Month Trend',
          text: `Your application pace in ${latest.label} matched ${prev.label} (${latest.submitted} submitted).`,
        });
      }
    }
  }

  // 2. Conversion efficiency
  insights.push({
    id: 'interview-conversion',
    title: 'Interview Conversion',
    text: `Your application-to-interview conversion rate is ${applicationToInterviewRate}% (${reachedInterviewCount} of ${totalApplications} application${totalApplications === 1 ? '' : 's'}).`,
  });

  if (interviewToOfferRate !== null && reachedInterviewCount > 0) {
    insights.push({
      id: 'offer-conversion',
      title: 'Offer Conversion',
      text: `${interviewToOfferRate}% of interviewed applications resulted in an offer (${offerCount} of ${reachedInterviewCount}).`,
    });
  }

  // 3. Strongest job source with explicit sample size disclosure
  if (strongestSource) {
    if (strongestSource.meetsMinSample) {
      insights.push({
        id: 'top-source',
        title: 'Strongest Job Source',
        text: `Your strongest-performing source is ${strongestSource.source} (${strongestSource.interviewRate}% interview rate, ${strongestSource.offerRate}% offer rate across ${strongestSource.applications} applications).`,
      });
    } else {
      insights.push({
        id: 'top-source',
        title: 'Leading Job Source (Small Sample)',
        text: `${strongestSource.source} leads known sources so far (${strongestSource.interviewRate}% interview rate), based on ${strongestSource.applications} application${strongestSource.applications === 1 ? '' : 's'}.`,
      });
    }
  }

  const unknownEntry = sourcePerformance.find((s) => s.source === 'Unknown');
  if (unknownEntry && unknownEntry.applications > 0 && !strongestSource) {
    insights.push({
      id: 'missing-source',
      title: 'Source Tracking',
      text: `${unknownEntry.applications} application${unknownEntry.applications === 1 ? ' is' : 's are'} labeled "Unknown" because no job source was recorded yet.`,
    });
  }

  // 4. Average response time transparency
  if (averageResponseTimeDays !== null && responseTimeSampleSize > 0) {
    insights.push({
      id: 'response-time',
      title: 'Response Latency',
      text: `Companies took an average of ${averageResponseTimeDays} day${averageResponseTimeDays === 1 ? '' : 's'} to reply across ${responseTimeSampleSize} recorded response${responseTimeSampleSize === 1 ? '' : 's'}.`,
    });
  } else {
    insights.push({
      id: 'response-time-missing',
      title: 'Response Latency',
      text: 'No company response dates are recorded in this range yet. Add a First Response Date when editing roles to measure average reply time.',
    });
  }

  return insights;
};
