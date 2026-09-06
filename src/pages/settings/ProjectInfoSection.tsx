import { useState } from "react";
import { toast } from "sonner";
import { CopyIcon, ExternalLinkIcon } from "../../components/icons";
import { Button } from "../../components/ui/button";
import { FormField } from "../../components/ui/form";
import { Input } from "../../components/ui/input";

const PROJECT_ID = "ad_proj_8f3k2m9x";
const PROJECT_DOMAIN = "mygame.appdirect.appcharge.com";

function copyText(value: string, label: string) {
  navigator.clipboard?.writeText(value);
  toast.success(`${label} copied to clipboard`);
}

/** Project identity: editable display name plus read-only ID / domain. */
export function ProjectInfoSection() {
  const [projectName, setProjectName] = useState("My Game — App Direct");

  return (
    <section className="w-full max-w-[1144px] rounded-[10px] border border-zinc-200 bg-white">
      <div className="px-4 py-6 md:px-9 md:py-8">
        <h2 className="text-xl leading-7 font-semibold text-zinc-900">Project Info</h2>
        <p className="mt-1.5 text-base leading-6 text-zinc-500">
          Identifiers for this App Direct project.
        </p>
      </div>

      <div className="flex flex-col gap-5 border-t border-zinc-200 px-4 py-6 md:px-9 md:py-8">
        <FormField label="Project Name" htmlFor="project-name" className="w-full max-w-[360px]">
          <Input
            id="project-name"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
          />
        </FormField>

        <FormField label="Project ID" htmlFor="project-id" className="w-full max-w-[360px]">
          <div className="flex items-center gap-2">
            <Input id="project-id" value={PROJECT_ID} readOnly disabled className="min-w-0 flex-1 font-mono" />
            <Button
              variant="secondary"
              size="icon"
              aria-label="Copy project ID"
              onClick={() => copyText(PROJECT_ID, "Project ID")}
            >
              <CopyIcon aria-hidden className="h-4 w-4" />
            </Button>
          </div>
        </FormField>

        <FormField label="Domain" htmlFor="project-domain" className="w-full max-w-[360px]">
          <div className="flex items-center gap-2">
            <Input id="project-domain" value={PROJECT_DOMAIN} readOnly disabled className="min-w-0 flex-1" />
            <Button
              variant="secondary"
              size="icon"
              aria-label="Copy domain"
              onClick={() => copyText(PROJECT_DOMAIN, "Domain")}
            >
              <CopyIcon aria-hidden className="h-4 w-4" />
            </Button>
            <Button
              variant="secondary"
              size="icon"
              aria-label="Open domain in a new tab"
              onClick={() => window.open(`https://${PROJECT_DOMAIN}`, "_blank")}
            >
              <ExternalLinkIcon aria-hidden className="h-4 w-4" />
            </Button>
          </div>
        </FormField>
      </div>
    </section>
  );
}
