export function Card({ children, className = '', ...props }) {
  return (
    <div
      className={`rounded-2xl border border-[#C7C4D8]/65 bg-white shadow-xs dark:border-[#464555]/60 dark:bg-[#1F1F28] ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '' }) {
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 border-b border-[#C7C4D8]/40 px-5 py-4 dark:border-[#464555]/50 ${className}`}
    >
      {children}
    </div>
  );
}

export function CardTitle({ children, className = '' }) {
  return (
    <h2
      className={`font-display text-lg font-semibold tracking-tight text-[#1B1B24] dark:text-[#E4E1EE] ${className}`}
    >
      {children}
    </h2>
  );
}

export function CardDescription({ children, className = '' }) {
  return (
    <p className={`mt-0.5 text-sm text-[#464555] dark:text-[#C7C4D8] ${className}`}>
      {children}
    </p>
  );
}

export function CardContent({ children, className = '' }) {
  return <div className={`p-5 ${className}`}>{children}</div>;
}

export default Card;
