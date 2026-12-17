import { Loader2 } from 'lucide-react';

const VARIANT_CLASSES = {
  primary:
    'bg-[#3525CD] text-white hover:bg-[#4F46E5] border border-[#3525CD] shadow-sm active:scale-[0.98] dark:bg-[#C3C0FF] dark:text-[#1D00A5] dark:border-[#C3C0FF] dark:hover:bg-[#4F46E5] dark:hover:border-[#4F46E5] dark:hover:text-[#DAD7FF]',
  secondary:
    'bg-white text-[#1B1B24] hover:bg-[#F5F2FF] border border-[#C7C4D8] shadow-xs active:scale-[0.99] dark:bg-[#2A2933] dark:text-[#E4E1EE] dark:border-[#464555] dark:hover:bg-[#35343E]',
  danger:
    'bg-[#BA1A1A] text-white hover:bg-[#93000A] border border-[#BA1A1A] shadow-xs active:scale-[0.98] dark:bg-[#93000A] dark:text-[#FFDAD6] dark:border-[#93000A] dark:hover:bg-[#BA1A1A]',
  ghost:
    'bg-transparent text-[#464555] hover:bg-[#F0ECF9] hover:text-[#1B1B24] border border-transparent dark:text-[#C7C4D8] dark:hover:bg-[#2A2933] dark:hover:text-[#E4E1EE]',
};

const SIZE_CLASSES = {
  sm: 'h-9 px-3.5 text-xs gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-11 px-6 text-sm gap-2',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  isLoading = false,
  disabled = false,
  className = '',
  ...props
}) {
  const variantClass = VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary;
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={`inline-flex items-center justify-center rounded-[10px] font-semibold whitespace-nowrap shrink-0 transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3525CD] focus-visible:ring-offset-2 dark:focus-visible:ring-[#C3C0FF] dark:focus-visible:ring-offset-[#13121B] disabled:cursor-not-allowed disabled:opacity-60 ${variantClass} ${sizeClass} ${className}`}
      {...props}
    >
      {isLoading && <Loader2 className="h-4 w-4 animate-spin shrink-0" />}
      {children}
    </button>
  );
}
