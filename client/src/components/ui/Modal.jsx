import { useEffect } from 'react';
import { X } from 'lucide-react';

const SIZE_CLASSES = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
};

export default function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
}) {
  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose?.();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        className="fixed inset-0 bg-[#13121B]/65 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        className={`relative z-10 w-full ${SIZE_CLASSES[size] || SIZE_CLASSES.md} overflow-hidden rounded-3xl border border-[#C7C4D8] bg-white shadow-xl dark:border-[#464555] dark:bg-[#1F1F28]`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#C7C4D8]/40 px-6 py-4 dark:border-[#464555]/50">
          <div>
            <h2
              id="modal-title"
              className="font-display text-lg font-semibold text-[#1B1B24] dark:text-[#E4E1EE]"
            >
              {title}
            </h2>
            {description && (
              <p className="mt-1 text-sm text-[#464555] dark:text-[#C7C4D8]">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-[10px] p-1.5 text-[#464555] transition hover:bg-[#F5F2FF] hover:text-[#1B1B24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3525CD] dark:text-[#C7C4D8] dark:hover:bg-[#2A2933] dark:hover:text-[#E4E1EE] dark:focus-visible:ring-[#C3C0FF]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[75vh] overflow-y-auto px-6 py-5">{children}</div>

        {footer && (
          <div className="flex items-center justify-end gap-2.5 border-t border-[#C7C4D8]/40 bg-[#F5F2FF] px-6 py-3.5 dark:border-[#464555]/50 dark:bg-[#1B1B24]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
