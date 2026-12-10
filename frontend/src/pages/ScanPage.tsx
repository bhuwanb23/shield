import { Button } from "../components/shared/Button";
import { Card } from "../components/shared/Card";
import { useShieldStore } from "../store/shield";

export default function ScanPage() {
  const scanResult = useShieldStore((s) => s.scanResult);
  const scanStatus = useShieldStore((s) => s.scanStatus);
  void scanStatus;

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-3xl font-bold tracking-tight">Scan for Scams</h1>
        <p className="text-shield-muted mt-2">
          Paste any message, link, or QR code text below.
        </p>
      </section>

      <Card>
        {/* TextInput component — Phase 5 */}
        <p className="text-shield-muted">Text input lands in Phase 5.</p>
        <div className="mt-4">
          <Button variant="primary" disabled isLoading={false}>
            Analyze
          </Button>
        </div>
      </Card>

      {scanResult !== null && (
        <Card>
          {/* ScanResult component — Phase 5 */}
          <p className="text-shield-muted">Scan results land in Phase 5.</p>
        </Card>
      )}
    </div>
  );
}
