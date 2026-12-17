import { Inbox } from 'lucide-react';

export default function EmptyState({
  icon: Icon = Inbox,
  title = 'No items yet',
  description = 'Data will appear here once records are added.',
  action,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#C7C4D8] bg-[#F5F2FF]/70 px-6 py-12 text-center dark:border-[#464555] dark:bg-[#1B1B24]/70 ${className}`}
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E3E0F4] text-[#3525CD] dark:bg-[#2A2933] dark:text-[#C3C0FF]">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="font-display mt-4 text-base font-semibold text-[#1B1B24] dark:text-[#E4E1EE]">
        {title}
      </h3>
      <p className="mt-1 max-w-sm text-sm text-[#464555] dark:text-[#C7C4D8]">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
