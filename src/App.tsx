import { Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import { Sidebar } from "./components/sidebar/Sidebar";
import { DEFAULT_PATH, NAV_SECTIONS } from "./components/sidebar/nav-config";
import { BuildsPage } from "./pages/builds/BuildsPage";
import { TestersPage } from "./pages/testers/TestersPage";
import { TestReleasesPage } from "./pages/test-releases/TestReleasesPage";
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
    <div className="min-h-full">
      <Toaster position="bottom-right" richColors />
      <Sidebar />
      {/* Offset by the floating sidebar (10px + 240px + 10px); only this area scrolls.
          White card matching the sidebar's floating-card style. */}
      <main className="my-[10px] mr-[10px] ml-[260px] min-h-[calc(100vh-20px)] rounded-[10px]">
        <Routes>
          <Route path="/" element={<Navigate to={DEFAULT_PATH} replace />} />
          <Route path="/app-direct/builds" element={<BuildsPage />} />
          <Route path="/app-direct/builds/:buildId" element={<Page title="Build Details" />} />
          <Route path="/app-direct/testers" element={<TestersPage />} />
          <Route path="/app-direct/test-releases" element={<TestReleasesPage />} />
          <Route path="/app-direct/test-releases/:releaseId" element={<Page title="Test Release Details" />} />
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
      </main>
    </div>
  );
}
