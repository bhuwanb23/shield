import { useNavigate } from "react-router-dom";
import { Button } from "../components/shared/Button";

export default function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col items-center text-center pt-16 space-y-4">
      <p className="text-gradient text-8xl font-bold" aria-hidden="true">
        404
      </p>
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="text-shield-muted">That route doesn't exist.</p>
      <Button variant="primary" onClick={() => navigate("/")}>
        Go Home
      </Button>
    </div>
  );
}
