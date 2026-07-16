import { useNavigate } from "react-router-dom";
import { Breadcrumb } from "../../components/ui/Breadcrumb";
import { CredentialsSection } from "./CredentialsSection";

export function SettingsPage() {
  const navigate = useNavigate();

  return (
    <div className="flex h-[calc(100vh-20px)] max-w-[1192px] flex-col p-6 pb-0">
      <Breadcrumb
        items={[
          { label: "App Direct", onNavigate: () => navigate(-1) },
          { label: "Settings" },
        ]}
      />

      <div className="mt-4 min-h-0 flex-1 overflow-auto pb-6">
        <CredentialsSection />
      </div>
    </div>
  );
}
