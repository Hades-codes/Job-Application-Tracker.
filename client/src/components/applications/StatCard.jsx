import { Link } from 'react-router-dom';
import Card, { CardContent } from '../ui/Card.jsx';

const TONE_CLASSES = {
  neutral:
    'bg-[#F0ECF9] text-[#464555] dark:bg-[#2A2933] dark:text-[#C7C4D8]',
  indigo:
    'bg-[#E3E0F4] text-[#3525CD] dark:bg-[#4F46E5] dark:text-[#DAD7FF]',
  blue: 'bg-[#E0F2FE] text-[#0369A1]',
  amber: 'bg-[#FEF3C7] text-[#B45309]',
  emerald: 'bg-[#DCFCE7] text-[#15803D]',
  rose: 'bg-[#FFDAD6] text-[#93000A]',
};

export default function StatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  tone = 'neutral',
  to,
}) {
  const iconTone = TONE_CLASSES[tone] || TONE_CLASSES.neutral;

  const content = (
    <Card
      className={`h-full transition duration-180 ${
        to
          ? 'hover:border-[#3525CD]/45 hover:shadow-sm dark:hover:border-[#C3C0FF]/50'
          : ''
      }`}
    >
      <CardContent className="flex h-full flex-col justify-between gap-4 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <p className="text-xs font-semibold text-[#464555] dark:text-[#C7C4D8] sm:text-sm">
            {label}
          </p>
          {Icon && (
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconTone}`}
            >
              <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
          )}
        </div>

        <div>
          <p className="font-display text-[28px] leading-[32px] font-bold tracking-tight text-[#1B1B24] tabular-nums dark:text-[#E4E1EE] lg:text-[34px] lg:leading-[38px]">
            {value}
          </p>
          {sublabel && (
            <p className="mt-1 text-xs text-[#464555] dark:text-[#C7C4D8]">
              {sublabel}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );

  if (to) {
    return (
      <Link
        to={to}
        className="block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3525CD] dark:focus-visible:ring-[#C3C0FF]"
      >
        {content}
      </Link>
    );
  }

  return content;
}
