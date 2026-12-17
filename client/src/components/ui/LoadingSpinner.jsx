import { Loader2 } from 'lucide-react';

const SIZE_CLASSES = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-8 w-8',
};

export default function LoadingSpinner({
  size = 'md',
  label = 'Loading...',
  fullPage = false,
  className = '',
}) {
  const spinnerSize = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  if (fullPage) {
    return (
      <div className="flex min-h-[280px] flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className={`${spinnerSize} animate-spin text-indigo-600`} />
        {label && <p className="text-sm font-medium">{label}</p>}
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2 text-slate-600 ${className}`}>
      <Loader2 className={`${spinnerSize} animate-spin text-indigo-600`} />
      {label && <span className="text-sm">{label}</span>}
    </div>
  );
}
