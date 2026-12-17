const STATUS_VARIANTS = {
  Applied: 'bg-[#E0F2FE] text-[#0369A1] border-[#BAE6FD]/60',
  Interview: 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]/60',
  Selected: 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]/60',
  Rejected: 'bg-[#FFDAD6] text-[#93000A] border-[#FFB4AB]/60',
  'Offer Received':
    'bg-[#E3E0F4] text-[#3525CD] border-[#C7C4D8]/80 dark:bg-[#4F46E5] dark:text-[#DAD7FF] dark:border-[#4F46E5]',
  neutral:
    'bg-[#F0ECF9] text-[#464555] border-[#C7C4D8]/70 dark:bg-[#2A2933] dark:text-[#C7C4D8] dark:border-[#464555]',
  info: 'bg-[#E0F2FE] text-[#0369A1] border-[#BAE6FD]/60',
  success: 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]/60',
  warning: 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]/60',
  danger: 'bg-[#FFDAD6] text-[#93000A] border-[#FFB4AB]/60',
};

export default function Badge({
  children,
  variant = 'neutral',
  className = '',
}) {
  const styleClass = STATUS_VARIANTS[variant] || STATUS_VARIANTS.neutral;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${styleClass} ${className}`}
    >
      {children}
    </span>
  );
}
