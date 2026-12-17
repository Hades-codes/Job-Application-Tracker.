export default function PageContainer({
  title,
  description,
  actions,
  children,
  className = '',
}) {
  return (
    <div
      className={`mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8 ${className}`}
    >
      {(title || description || actions) && (
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            {title && (
              <h1 className="font-display text-balance text-[30px] leading-[36px] font-bold tracking-[-0.02em] text-[#1B1B24] dark:text-[#E4E1EE] lg:text-[40px] lg:leading-[46px]">
                {title}
              </h1>
            )}
            {description && (
              <p className="mt-1.5 max-w-prose text-pretty text-sm leading-5 text-[#464555] dark:text-[#C7C4D8] lg:text-base lg:leading-6">
                {description}
              </p>
            )}
          </div>
          {actions && (
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {actions}
            </div>
          )}
        </div>
      )}

      {children}
    </div>
  );
}
