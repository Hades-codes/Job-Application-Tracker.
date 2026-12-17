import { useId } from 'react';

export default function Input({
  label,
  id,
  error,
  helperText,
  icon: Icon,
  className = '',
  containerClassName = '',
  ...props
}) {
  const generatedId = useId();
  const inputId = id || generatedId;

  return (
    <div className={`space-y-1.5 ${containerClassName}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-semibold text-[#1B1B24] dark:text-[#E4E1EE]"
        >
          {label}
          {props.required && (
            <span className="ml-0.5 text-[#BA1A1A] dark:text-[#FFB4AB]">*</span>
          )}
        </label>
      )}

      <div className="relative">
        {Icon && (
          <Icon
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#464555] dark:text-[#C7C4D8]"
          />
        )}
        <input
          id={inputId}
          aria-invalid={Boolean(error)}
          className={`w-full rounded-[10px] border bg-white py-2.5 text-sm text-[#1B1B24] placeholder:text-[#777587] transition duration-150 focus:outline-none focus:ring-2 dark:bg-[#1B1B24] dark:text-[#E4E1EE] dark:placeholder:text-[#918FA1] ${
            Icon ? 'pr-3.5 pl-10' : 'px-3.5'
          } ${
            error
              ? 'border-[#BA1A1A] focus:border-[#BA1A1A] focus:ring-[#BA1A1A]/20 dark:border-[#FFB4AB] dark:focus:border-[#FFB4AB] dark:focus:ring-[#FFB4AB]/20'
              : 'border-[#C7C4D8] focus:border-[#3525CD] focus:ring-[#3525CD]/15 dark:border-[#464555] dark:focus:border-[#C3C0FF] dark:focus:ring-[#C3C0FF]/20'
          } disabled:cursor-not-allowed disabled:bg-[#F5F2FF] disabled:text-[#777587] dark:disabled:bg-[#13121B] dark:disabled:text-[#918FA1] ${className}`}
          {...props}
        />
      </div>

      {error ? (
        <p className="text-xs font-medium text-[#BA1A1A] dark:text-[#FFB4AB]">
          {error}
        </p>
      ) : (
        helperText && (
          <p className="text-xs text-[#464555] dark:text-[#C7C4D8]">
            {helperText}
          </p>
        )
      )}
    </div>
  );
}
