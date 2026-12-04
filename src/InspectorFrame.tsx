import { useLayoutEffect, useRef, type PointerEventHandler, type ReactNode } from "react";

export function InspectorFrame({ compact, open, onClose, onPointerDownCapture, children }: {
  compact: boolean;
  open: boolean;
  onClose: () => void;
  onPointerDownCapture: PointerEventHandler<HTMLElement>;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const sheet = dialog.current;
    if (!sheet) return;
    if (open && !sheet.open) {
      sheet.showModal();
      sheet.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus({ preventScroll: true });
    } else if (!open && sheet.open) {
      sheet.close();
    }
  }, [open, compact]);

  if (!compact) {
    return <aside id="inspector" className="inspector" aria-label="Workspace controls"
      onPointerDownCapture={onPointerDownCapture}>{children}</aside>;
  }
  return (
    <dialog id="inspector" ref={dialog} className="inspector controls-sheet" aria-label="Workspace controls"
      onPointerDownCapture={onPointerDownCapture}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => {
        if (event.target !== event.currentTarget) return;
        const box = event.currentTarget.getBoundingClientRect();
        if (event.clientY < box.top || event.clientX < box.left ||
          event.clientY > box.bottom || event.clientX > box.right) onClose();
      }}>
      {children}
    </dialog>
  );
}
