import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

export function TooltipProvider({ children }: { children: ReactNode }) {
  return (
    <TooltipPrimitive.Provider delayDuration={180} skipDelayDuration={300}>
      {children}
    </TooltipPrimitive.Provider>
  );
}

type Props = {
  content: ReactNode;
  side?: "top" | "right" | "bottom" | "left";
  children: ReactNode;
  className?: string;
};

export function Tooltip({ content, side = "top", children, className }: Props) {
  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side={side}
          sideOffset={8}
          collisionPadding={12}
          className={cn(
                "z-50 max-w-[260px] rounded-md border border-hair-2 bg-panel-2 px-3 py-2",
            "shadow-[var(--c-elev)] backdrop-blur",
            "data-[state=delayed-open]:animate-slide-in",
            className,
          )}
        >
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-body">
            {content}
          </span>
          <TooltipPrimitive.Arrow
            width={9}
            height={5}
            className="fill-panel-2"
          />
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}
