import { useState } from "react";
import { toast } from "sonner";
import { ExternalLinkIcon } from "../../components/icons";
import { Button } from "../../components/ui/button";
import { FormField } from "../../components/ui/form";
import { Input } from "../../components/ui/input";

interface EndpointRowProps {
  id: string;
  label: string;
  description: string;
  defaultValue: string;
  successMessage: string;
  hint?: string;
}

function EndpointRow({ id, label, description, defaultValue, successMessage, hint }: EndpointRowProps) {
  const [url, setUrl] = useState(defaultValue);
  const [testing, setTesting] = useState(false);

  async function handleTest() {
    setTesting(true);
    try {
      // Mock API; swap for the real callback/webhook test endpoint.
      await new Promise((resolve) => setTimeout(resolve, 700));
      toast.success(successMessage);
    } finally {
      setTesting(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <FormField label={label} htmlFor={id}>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <Input
            id={id}
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="w-full sm:max-w-[480px]"
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" disabled={testing} onClick={handleTest}>
              {testing ? "Testing…" : "Test"}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => window.open("#", "_blank", "noopener,noreferrer")}
            >
              Docs
              <ExternalLinkIcon aria-hidden className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </FormField>
      <p className="text-sm leading-5 text-zinc-500">{hint ?? description}</p>
    </div>
  );
}

/** Outbound integration endpoints: grant-award callback and the events webhook. */
export function WebhooksSection() {
  return (
    <section className="w-full max-w-[1144px] rounded-[10px] border border-zinc-200 bg-white">
      <div className="px-4 py-6 md:px-9 md:py-8">
        <h2 className="text-xl leading-7 font-semibold text-zinc-900">Integrations</h2>
        <p className="mt-1.5 text-base leading-6 text-zinc-500">
          Endpoints Appcharge calls on your backend.
        </p>
      </div>

      <div className="flex flex-col gap-8 border-t border-zinc-200 px-4 py-6 md:px-9 md:py-8">
        <EndpointRow
          id="grant-award-callback"
          label="Grant Award Callback"
          description="Called after a successful purchase so you can grant the reward."
          defaultValue="https://api.mygame.com/appcharge/grant-award"
          successMessage="Callback test sent — endpoint responded 200 OK"
        />
        <EndpointRow
          id="events-webhook"
          label="Events Webhook"
          description="Delivers subscribed lifecycle and purchase events to your backend."
          defaultValue="https://api.mygame.com/appcharge/events"
          successMessage="Webhook test sent — endpoint responded 200 OK"
          hint="Events must be enabled in the Event Center to start receiving them via this webhook."
        />
      </div>
    </section>
  );
}
