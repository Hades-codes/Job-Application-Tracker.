export const JOB_TYPES = ['Internship', 'Full-time', 'Part-time', 'Contract'];

export const APPLICATION_STATUSES = [
  'Applied',
  'Interview',
  'Selected',
  'Rejected',
  'Offer Received',
];

export const SORT_OPTIONS = [
  { value: '-appliedDate', label: 'Applied Date (Newest First)' },
  { value: 'appliedDate', label: 'Applied Date (Oldest First)' },
  { value: '-createdAt', label: 'Recently Added' },
  { value: 'createdAt', label: 'Oldest Added' },
];

export const formatDate = (value) => {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
};

export const toDateInputValue = (value) => {
  if (!value) return '';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toISOString().split('T')[0];
};

export const isValidHttpUrl = (value) => {
  if (!value || !value.trim()) return true;
  try {
    const url = new URL(value.trim());
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
};

export const isValidEmail = (value) => {
  if (!value || !value.trim()) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
};

export const STATUS_COLORS = {
  Applied: '#3b82f6',
  Interview: '#f59e0b',
  Selected: '#10b981',
  Rejected: '#f43f5e',
  'Offer Received': '#4f46e5',
};

export const JOB_TYPE_COLORS = {
  Internship: '#4f46e5',
  'Full-time': '#0ea5e9',
  'Part-time': '#f59e0b',
  Contract: '#10b981',
};

export const formatMonthLabel = (ym) => {
  if (!ym || !ym.includes('-')) return ym || '';
  const [year, month] = ym.split('-');
  const date = new Date(Number(year), Number(month) - 1, 1);
  if (Number.isNaN(date.getTime())) return ym;
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
};

export const formatInterviewCountdown = (value) => {
  if (!value) return '';
  const target = new Date(value);
  if (Number.isNaN(target.getTime())) return '';

  const today = new Date();
  const startToday = Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    today.getUTCDate()
  );
  const startTarget = Date.UTC(
    target.getUTCFullYear(),
    target.getUTCMonth(),
    target.getUTCDate()
  );
  const diffDays = Math.round((startTarget - startToday) / 86400000);

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays > 1) return `In ${diffDays} days`;
  if (diffDays === -1) return 'Yesterday';
  return `${Math.abs(diffDays)} days ago`;
};

const WORKSPACE_PREFS_KEY = 'jobtrack_workspace_preferences';
const DEFAULT_PREFERENCES = {
  displayName: 'Job Seeker',
  defaultJobType: 'Internship',
};

export const getWorkspacePreferences = () => {
  if (typeof window === 'undefined') return { ...DEFAULT_PREFERENCES };
  try {
    const raw = window.localStorage.getItem(WORKSPACE_PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    const parsed = JSON.parse(raw);
    const displayName =
      typeof parsed?.displayName === 'string' && parsed.displayName.trim()
        ? parsed.displayName.trim()
        : DEFAULT_PREFERENCES.displayName;
    const defaultJobType = JOB_TYPES.includes(parsed?.defaultJobType)
      ? parsed.defaultJobType
      : DEFAULT_PREFERENCES.defaultJobType;
    return { displayName, defaultJobType };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
};

export const saveWorkspacePreferences = (prefs) => {
  const next = {
    displayName:
      typeof prefs?.displayName === 'string' && prefs.displayName.trim()
        ? prefs.displayName.trim()
        : DEFAULT_PREFERENCES.displayName,
    defaultJobType: JOB_TYPES.includes(prefs?.defaultJobType)
      ? prefs.defaultJobType
      : DEFAULT_PREFERENCES.defaultJobType,
  };

  if (typeof window !== 'undefined') {
    window.localStorage.setItem(WORKSPACE_PREFS_KEY, JSON.stringify(next));
  }
  return next;
};
