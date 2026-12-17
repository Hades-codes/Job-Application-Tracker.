import Card, { CardContent } from '../ui/Card.jsx';

const TONE_CLASSES = {
  neutral: 'bg-slate-100 text-slate-700',
  indigo: 'bg-indigo-50 text-indigo-600',
  blue: 'bg-blue-50 text-blue-600',
  amber: 'bg-amber-50 text-amber-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  rose: 'bg-rose-50 text-rose-600',
};

export default function StatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  tone = 'neutral',
}) {
  const iconTone = TONE_CLASSES[tone] || TONE_CLASSES.neutral;

  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500">{label}</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {value}
            </p>
            {sublabel && (
              <p className="mt-1 text-xs text-slate-500">{sublabel}</p>
            )}
          </div>
          {Icon && (
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${iconTone}`}
            >
              <Icon className="h-4 w-4" />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
