import { AlertTriangle } from 'lucide-react';
import { Button, Modal } from '../ui';

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Delete Application',
  message = 'Are you sure you want to delete this application? This action cannot be undone.',
  confirmLabel = 'Delete',
  isLoading = false,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={onConfirm}
            isLoading={isLoading}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFDAD6] text-[#BA1A1A] dark:bg-[#93000A] dark:text-[#FFDAD6]">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <p className="text-sm leading-relaxed text-[#464555] dark:text-[#C7C4D8]">{message}</p>
      </div>
    </Modal>
  );
}
