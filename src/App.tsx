import { Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import { Sidebar } from "./components/sidebar/Sidebar";
import { MobileHeader } from "./components/sidebar/MobileHeader";
import { SidebarProvider } from "./components/sidebar/SidebarContext";
import { DEFAULT_PATH, NAV_SECTIONS } from "./components/sidebar/nav-config";
import { BuildsPage } from "./pages/builds/BuildsPage";
import { BuildDetailPage } from "./pages/builds/BuildDetailPage";
import { FlowTestPage } from "./pages/builds/flow-test/FlowTestPage";
import { TestersPage } from "./pages/testers/TestersPage";
import { TestReleasesPage } from "./pages/test-releases/TestReleasesPage";
import { TestReleaseDetailPage } from "./pages/test-releases/TestReleaseDetailPage";
import { PublicReleasesPage } from "./pages/public-releases/PublicReleasesPage";
import { StatsPage } from "./pages/stats/StatsPage";
import { SettingsPage } from "./pages/settings/SettingsPage";
import { Page } from "./pages/Page";

/** Nav paths with a real page component instead of the generic placeholder. */
const OVERRIDDEN_PATHS = new Set([
  "/app-direct/builds",
  "/app-direct/testers",
  "/app-direct/test-releases",
  "/app-direct/public-releases",
  "/app-direct/stats",
  "/app-direct/settings",
]);

export default function App() {
  return (
    <SidebarProvider>
      <div className="min-h-full">
        <Toaster position="bottom-right" richColors />
        <Sidebar />
        <main className="flex min-h-screen flex-col md:my-[10px] md:mr-[10px] md:ml-[260px] md:min-h-[calc(100vh-20px)] md:rounded-[10px]">
          <MobileHeader />
          <div className="flex min-h-0 flex-1 flex-col">
            <Routes>
              <Route path="/" element={<Navigate to={DEFAULT_PATH} replace />} />
              <Route path="/app-direct/builds" element={<BuildsPage />} />
              <Route path="/app-direct/builds/flow-test" element={<FlowTestPage />} />
              <Route path="/app-direct/builds/:buildId" element={<BuildDetailPage />} />
              <Route path="/app-direct/testers" element={<TestersPage />} />
              <Route path="/app-direct/test-releases" element={<TestReleasesPage />} />
              <Route path="/app-direct/test-releases/:releaseId" element={<TestReleaseDetailPage />} />
              <Route path="/app-direct/test-releases/:releaseId/edit" element={<Page title="Edit Test Release" />} />
              <Route path="/app-direct/public-releases" element={<PublicReleasesPage />} />
              <Route path="/app-direct/stats" element={<StatsPage />} />
              <Route path="/app-direct/settings" element={<SettingsPage />} />
              {NAV_SECTIONS.flatMap((section) =>
                section.children
                  .filter((child) => !OVERRIDDEN_PATHS.has(child.path))
                  .map((child) => (
                    <Route
                      key={child.path}
                      path={child.path}
                      element={<Page title={child.label} />}
                    />
                  )),
              )}
              <Route path="*" element={<Page title="Not found" />} />
            </Routes>
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}
