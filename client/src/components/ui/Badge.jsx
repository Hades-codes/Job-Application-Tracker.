const STATUS_VARIANTS = {
  Applied: 'bg-blue-50 text-blue-700 border-blue-200',
  Interview: 'bg-amber-50 text-amber-700 border-amber-200',
  Selected: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  'Offer Received': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
  info: 'bg-blue-50 text-blue-700 border-blue-200',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  danger: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function Badge({
  children,
  variant = 'neutral',
  className = '',
}) {
  const styleClass = STATUS_VARIANTS[variant] || STATUS_VARIANTS.neutral;

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${styleClass} ${className}`}
    >
      {children}
    </span>
  );
}
