import type { ReactElement, ReactNode } from "react";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { cn } from "../../lib/utils";

export type TooltipSide = "top" | "bottom" | "left" | "right";

export function TooltipProvider({ children }: { children: ReactNode }) {
  return <TooltipPrimitive.Provider delayDuration={180} skipDelayDuration={300}>{children}</TooltipPrimitive.Provider>;
}

export interface TooltipProps {
  content: ReactNode;
  children: ReactNode;
  side?: TooltipSide;
  delayDuration?: number;
  className?: string;
}

/** Per-instance provider (legacy callers/tests) — safe inside the Layout provider too. */
export function Tooltip({ content, children, side = "top", delayDuration = 400, className }: TooltipProps) {
  return (
    <TooltipPrimitive.Provider delayDuration={delayDuration}>
      <TooltipPrimitive.Root>
        <TooltipPrimitive.Trigger asChild>{children as ReactElement}</TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content side={side} sideOffset={8} collisionPadding={12} className={cn("z-50 max-w-[260px] rounded-md border border-hair-2 bg-panel-2 px-3 py-2 shadow-[var(--c-elev)] backdrop-blur data-[state=delayed-open]:animate-slide-in data-[state=closed]:opacity-0", className)}>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-body">{content}</span>
            <TooltipPrimitive.Arrow width={9} height={5} className="fill-panel-2" />
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}
export default Tooltip;
