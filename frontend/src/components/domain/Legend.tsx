import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

type Props = { index?: string; children: ReactNode; right?: ReactNode; tone?: "default" | "band"; className?: string };

export function Legend({ index, children, right, tone = "default", className }: Props) {
  const band = tone === "band";
  return (
    <div className={cn("flex items-center gap-3 pb-2.5", className)}>
      {index ? <span className={cn("font-mono tnum text-[10px] font-medium leading-none tracking-[0.14em]", band ? "text-band-legend" : "text-shield-lift")}>{index}</span> : null}
      <span className={cn("legend shrink-0", band && "text-band-legend")}>{children}</span>
      <span aria-hidden className={cn("h-px min-w-6 flex-1", band ? "bg-band-hair" : "bg-hair")} />
      {right ? <span className={cn("legend shrink-0", band ? "text-band-legend" : "text-body")}>{right}</span> : null}
    </div>
  );
}

export function Ticks({ className }: { className?: string }) {
  return <div aria-hidden className={cn("ticks h-2 w-full opacity-60", className)} />;
}
export default Legend;
