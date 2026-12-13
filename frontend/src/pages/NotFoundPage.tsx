import { useNavigate } from "react-router-dom";
import { Button } from "../components/shared/Button";

export default function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col items-center px-4 pt-20 text-center sm:px-6">
      <p className="font-mono tnum text-[96px] font-medium leading-none text-[var(--c-ghost)]" aria-hidden="true">
        404
      </p>
      <h1 className="mt-6 font-display text-2xl font-semibold tracking-[-0.02em] text-ink">Page not found</h1>
      <p className="mt-3 text-body">That route doesn't exist.</p>
      <div className="mt-8">
        <Button variant="primary" onClick={() => navigate("/")}>
          Go Home
        </Button>
      </div>
    </div>
  );
}
