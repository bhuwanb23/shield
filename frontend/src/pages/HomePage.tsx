import { useNavigate } from "react-router-dom";
import { HeartHandshake, ShieldCheck } from "lucide-react";
import { Button } from "../components/shared/Button";
import { Card } from "../components/shared/Card";
import { useShieldStore } from "../store/shield";

export default function HomePage() {
  const navigate = useNavigate();
  // Store is read here per §4.9 shell convention (mode wiring lands in later phases).
  const activeMode = useShieldStore((s) => s.activeMode);
  void activeMode;

  return (
    <div className="space-y-12">
      <section className="pt-6 sm:pt-10">
        <h1 className="text-gradient text-4xl sm:text-5xl font-bold tracking-tight text-center">
          Your safety shield online.
        </h1>
        <p className="text-shield-muted text-lg text-center max-w-xl mx-auto mt-4">
          Real-time scam detection and crisis guidance, built for students.
        </p>
      </section>

      <section className="grid gap-6 xs:grid-cols-1 sm:grid-cols-2">
        <Card glow="purple" padding="lg" onClick={() => navigate("/scan")}>
          <div className="flex flex-col items-start gap-3">
            <ShieldCheck className="h-10 w-10 text-shield-shieldPurple" aria-hidden="true" />
            <h2 className="text-xl font-semibold">Scan a Message or Link</h2>
            <p className="text-shield-muted">Paste anything suspicious</p>
            <Button
              variant="primary"
              onClick={(event) => {
                event.stopPropagation();
                navigate("/scan");
              }}
            >
              Start Scanning
            </Button>
          </div>
        </Card>

        <Card glow="purple" padding="lg" onClick={() => navigate("/crisis")}>
          <div className="flex flex-col items-start gap-3">
            <HeartHandshake className="h-10 w-10 text-shield-supportTeal" aria-hidden="true" />
            <h2 className="text-xl font-semibold">I Need Crisis Help</h2>
            <p className="text-shield-muted">Guided step-by-step support</p>
            <Button
              variant="danger"
              onClick={(event) => {
                event.stopPropagation();
                navigate("/crisis");
              }}
            >
              Get Help Now
            </Button>
          </div>
        </Card>
      </section>

      <section id="stats">
        {/* Stats section — populated in Phase 5 */}
      </section>
    </div>
  );
}
