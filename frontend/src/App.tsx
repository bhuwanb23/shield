import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Layout } from "./components/shared/Layout";
import { PageSkeleton } from "./components/shared/PageSkeleton";
import { UpdateBanner } from "./components/shared/UpdateBanner";

// Every page is code-split (§4.4) and rendered inside <Layout>.
const HomePage = lazy(() => import("./pages/HomePage"));
const ScanPage = lazy(() => import("./pages/ScanPage"));
const CrisisGatewayPage = lazy(() => import("./pages/CrisisGatewayPage"));
const TriagePage = lazy(() => import("./pages/TriagePage"));
const ActionPlanPage = lazy(() => import("./pages/ActionPlanPage"));
const PracticePage = lazy(() => import("./pages/PracticePage"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Layout>
          <Suspense fallback={<PageSkeleton />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/scan" element={<ScanPage />} />
              <Route path="/practice" element={<PracticePage />} />
              <Route path="/crisis" element={<CrisisGatewayPage />} />
              <Route path="/crisis/:scenario" element={<TriagePage />} />
              <Route path="/crisis/:scenario/plan" element={<ActionPlanPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </Layout>
        {/* §8.2 — outside <Layout> so a route change never unmounts it. */}
        <UpdateBanner />
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
