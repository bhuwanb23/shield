import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { ShieldMark } from "@/components/domain/ShieldMark";

const ease = [0.16, 1, 0.3, 1] as const;

export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[68vh] max-w-[1400px] flex-col justify-center px-4 py-20 sm:px-6">
      <div className="grid gap-px bg-hair lg:grid-cols-12">
        <div className="bg-panel p-8 sm:p-12 lg:col-span-7">
          <div className="flex items-center gap-3">
            <span className="h-1.5 w-1.5 animate-blink rounded-full bg-amber " />
            <span className="legend text-amber">No route</span>
          </div>

          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease }}
            className="mt-7 font-display font-bold uppercase text-ink"
            style={{
              fontSize: "clamp(56px, 13vw, 148px)",
              lineHeight: 0.86,
              letterSpacing: "-0.05em",
            }}
          >
            404
          </motion.h1>

          <p className="mt-7 max-w-[46ch] text-[15px] leading-[1.72] text-body">
            That address does not resolve to anything in this build. The
            instrument is fine — the destination is wrong.
          </p>

          <div className="mt-9 flex flex-wrap gap-3">
            <Link to="/">
              <Button icon={<ArrowLeft size={14} strokeWidth={1.8} />}>
                Back to home
              </Button>
            </Link>
            <Link to="/scan">
              <Button variant="secondary">Open scanner</Button>
            </Link>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center gap-5 bg-panel p-10 lg:col-span-5">
          <ShieldMark size={72} className="text-ink" />
          <div className="ticks h-3 w-32 opacity-50" />
          <span className="legend text-center">
            Shield · signal intelligence console
          </span>
        </div>
      </div>
    </div>
  );
}
