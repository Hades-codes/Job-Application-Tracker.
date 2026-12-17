import { useId } from 'react';
import { ChevronDown } from 'lucide-react';

export default function Select({
  label,
  id,
  options = [],
  placeholder,
  error,
  helperText,
  className = '',
  containerClassName = '',
  ...props
}) {
  const generatedId = useId();
  const selectId = id || generatedId;

  return (
    <div className={`space-y-1.5 ${containerClassName}`}>
      {label && (
        <label
          htmlFor={selectId}
          className="block text-sm font-semibold text-[#1B1B24] dark:text-[#E4E1EE]"
        >
          {label}
          {props.required && (
            <span className="ml-0.5 text-[#BA1A1A] dark:text-[#FFB4AB]">*</span>
          )}
        </label>
      )}

      <div className="relative">
        <select
          id={selectId}
          aria-invalid={Boolean(error)}
          className={`w-full appearance-none rounded-[10px] border bg-white py-2.5 pr-9 pl-3.5 text-sm text-[#1B1B24] transition duration-150 focus:outline-none focus:ring-2 dark:bg-[#1B1B24] dark:text-[#E4E1EE] ${
            error
              ? 'border-[#BA1A1A] focus:border-[#BA1A1A] focus:ring-[#BA1A1A]/20 dark:border-[#FFB4AB] dark:focus:border-[#FFB4AB] dark:focus:ring-[#FFB4AB]/20'
              : 'border-[#C7C4D8] focus:border-[#3525CD] focus:ring-[#3525CD]/15 dark:border-[#464555] dark:focus:border-[#C3C0FF] dark:focus:ring-[#C3C0FF]/20'
          } disabled:cursor-not-allowed disabled:bg-[#F5F2FF] disabled:text-[#777587] dark:disabled:bg-[#13121B] dark:disabled:text-[#918FA1] ${className}`}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((option) => {
            const value = typeof option === 'string' ? option : option.value;
            const text = typeof option === 'string' ? option : option.label;
            return (
              <option key={value} value={value}>
                {text}
              </option>
            );
          })}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#464555] dark:text-[#C7C4D8]"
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
