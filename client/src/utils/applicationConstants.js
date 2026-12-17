export const JOB_TYPES = ['Internship', 'Full-time', 'Part-time', 'Contract'];

export const APPLICATION_STATUSES = [
  'Applied',
  'Interview',
  'Selected',
  'Rejected',
  'Offer Received',
];

export const JOB_SOURCES = [
  'LinkedIn',
  'Indeed',
  'Company Website',
  'Referral',
  'Naukri',
  'Other',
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
  Applied: '#0369A1',
  Interview: '#B45309',
  Selected: '#15803D',
  Rejected: '#BA1A1A',
  'Offer Received': '#3525CD',
};

export const JOB_TYPE_COLORS = {
  Internship: '#3525CD',
  'Full-time': '#0369A1',
  'Part-time': '#B45309',
  Contract: '#15803D',
};

export const SOURCE_COLORS = {
  LinkedIn: '#0369A1',
  Indeed: '#3525CD',
  'Company Website': '#4F46E5',
  Referral: '#15803D',
  Naukri: '#B45309',
  Other: '#777587',
  Unknown: '#918FA1',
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
  weeklyGoal: 8,
  enable3D: true,
};

export const applyMotionPreference = (enable3D) => {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('no-3d', enable3D === false);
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
    const parsedGoal = Number.parseInt(parsed?.weeklyGoal, 10);
    const weeklyGoal =
      Number.isFinite(parsedGoal) && parsedGoal >= 1 && parsedGoal <= 100
        ? parsedGoal
        : DEFAULT_PREFERENCES.weeklyGoal;
    const enable3D =
      typeof parsed?.enable3D === 'boolean'
        ? parsed.enable3D
        : DEFAULT_PREFERENCES.enable3D;
    applyMotionPreference(enable3D);
    return { displayName, defaultJobType, weeklyGoal, enable3D };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
};

export const saveWorkspacePreferences = (prefs) => {
  const current = getWorkspacePreferences();
  const parsedGoal = Number.parseInt(prefs?.weeklyGoal ?? current.weeklyGoal, 10);
  const next = {
    displayName:
      typeof prefs?.displayName === 'string' && prefs.displayName.trim()
        ? prefs.displayName.trim()
        : current.displayName,
    defaultJobType: JOB_TYPES.includes(prefs?.defaultJobType)
      ? prefs.defaultJobType
      : current.defaultJobType,
    weeklyGoal:
      Number.isFinite(parsedGoal) && parsedGoal >= 1 && parsedGoal <= 100
        ? parsedGoal
        : current.weeklyGoal,
    enable3D:
      typeof prefs?.enable3D === 'boolean' ? prefs.enable3D : current.enable3D,
  };

  if (typeof window !== 'undefined') {
    window.localStorage.setItem(WORKSPACE_PREFS_KEY, JSON.stringify(next));
    applyMotionPreference(next.enable3D);
  }
  return next;
};

const APPLICATIONS_UPDATED_EVENT = 'jobtrack:applications-updated';

export const emitApplicationsUpdated = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(APPLICATIONS_UPDATED_EVENT));
  }
};

export const subscribeApplicationsUpdated = (handler) => {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(APPLICATIONS_UPDATED_EVENT, handler);
  return () => window.removeEventListener(APPLICATIONS_UPDATED_EVENT, handler);
};
