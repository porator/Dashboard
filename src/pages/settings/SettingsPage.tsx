import { useNavigate } from "react-router-dom";
import { Breadcrumb } from "../../components/ui/Breadcrumb";
import { CredentialsSection } from "./CredentialsSection";
import { ProjectInfoSection } from "./ProjectInfoSection";
import { WebhooksSection } from "./WebhooksSection";

export function SettingsPage() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-0 flex-1 flex-col p-4 pb-4 md:h-[calc(100vh-20px)] md:max-w-[1192px] md:p-6 md:pb-0">
      <Breadcrumb
        items={[
          { label: "App Direct", onNavigate: () => navigate(-1) },
          { label: "Settings" },
        ]}
      />

      <div className="mt-4 flex min-h-0 flex-1 flex-col gap-6 overflow-auto pb-6">
        <ProjectInfoSection />
        <CredentialsSection />
        <WebhooksSection />
      </div>
    </div>
  );
}
