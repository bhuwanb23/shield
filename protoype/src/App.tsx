import { lazy } from "react";
import { MotionConfig } from "framer-motion";
import { HashRouter, Route, Routes } from "react-router-dom";
import { Layout } from "@/components/shared/Layout";

/* The Phase 4 spec names <BrowserRouter>. This build ships as a single
   inlined index.html that can be served from any path (or opened from disk),
   where path-based routing would 404 on the first click — so the router
   carries the location in the fragment instead. Route table is unchanged. */
const Router = HashRouter;

/* Phase 4.4 — route-level code splitting; Suspense lives in <Layout>. */
const HomePage = lazy(() =>
  import("@/pages/HomePage").then((m) => ({ default: m.HomePage })),
);
const ScanPage = lazy(() =>
  import("@/pages/ScanPage").then((m) => ({ default: m.ScanPage })),
);
const CrisisGatewayPage = lazy(() =>
  import("@/pages/CrisisGatewayPage").then((m) => ({ default: m.CrisisGatewayPage })),
);
const TriagePage = lazy(() =>
  import("@/pages/TriagePage").then((m) => ({ default: m.TriagePage })),
);
const ActionPlanPage = lazy(() =>
  import("@/pages/ActionPlanPage").then((m) => ({ default: m.ActionPlanPage })),
);
const NotFoundPage = lazy(() =>
  import("@/pages/NotFoundPage").then((m) => ({ default: m.NotFoundPage })),
);

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <Router>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/scan" element={<ScanPage />} />
            <Route path="/crisis" element={<CrisisGatewayPage />} />
            <Route path="/crisis/:scenario" element={<TriagePage />} />
            <Route path="/crisis/:scenario/plan" element={<ActionPlanPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Router>
    </MotionConfig>
  );
}
