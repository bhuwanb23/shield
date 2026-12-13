import * as DialogPrimitive from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

export type ModalSize = "sm" | "md" | "lg" | "full";

export interface ModalProps {
  /** Prototype API (open/onOpenChange) and legacy API (isOpen/onClose) both work. */
  open?: boolean;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onClose?: () => void;
  title: string;
  legend?: string;
  description?: string;
  children?: ReactNode;
  size?: ModalSize;
  showCloseButton?: boolean;
  className?: string;
}

const SIZE_CLASS: Record<ModalSize, string> = { sm: "w-[min(94vw,420px)]", md: "w-[min(94vw,640px)]", lg: "w-[min(94vw,760px)]", full: "w-[min(96vw,1100px)]" };

export function Modal({ open, isOpen, onOpenChange, onClose, title, legend, description, children, size = "md", showCloseButton = true, className }: ModalProps) {
  const isControlledOpen = open ?? isOpen ?? false;
  const handleOpenChange = (next: boolean) => { onOpenChange?.(next); if (!next) onClose?.(); };
  return (
    <DialogPrimitive.Root open={isControlledOpen} onOpenChange={handleOpenChange}>
      <AnimatePresence>
        {isControlledOpen && (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay asChild forceMount>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="fixed inset-0 z-50 bg-[var(--c-overlay)] backdrop-blur-[3px]" />
            </DialogPrimitive.Overlay>
            <DialogPrimitive.Content asChild forceMount>
              <motion.div initial={{ opacity: 0, y: 14, scale: 0.985 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.99 }} transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }} className={cn("fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 max-h-[86vh] overflow-y-auto rounded-xl border border-hair-2 bg-panel-2 shadow-[var(--c-elev)] focus:outline-none", SIZE_CLASS[size], className)}>
                <header className="flex items-start justify-between gap-6 border-b border-hair px-6 py-4">
                  <div>
                    {legend ? <div className="legend mb-2">{legend}</div> : null}
                    <DialogPrimitive.Title className="font-display text-[19px] font-semibold leading-tight text-ink">{title}</DialogPrimitive.Title>
                    {description ? <DialogPrimitive.Description className="mt-2 max-w-[52ch] text-[13px] leading-relaxed text-body">{description}</DialogPrimitive.Description> : <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>}
                  </div>
                  {showCloseButton && <DialogPrimitive.Close className="-mr-1 -mt-1 rounded-md p-1.5 text-legend transition-colors hover:bg-[var(--c-hover)] hover:text-ink"><X size={15} strokeWidth={1.7} /><span className="sr-only">Close</span></DialogPrimitive.Close>}
                </header>
                <div className="px-6 py-5">{children}</div>
              </motion.div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}
export default Modal;
