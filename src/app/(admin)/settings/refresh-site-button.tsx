"use client";

import { useActionState } from "react";
import { RefreshCw } from "lucide-react";
import { refreshSiteAction, type SettingsState } from "./actions";
import { useSubmitToast } from "@/components/toast";

const initialState: SettingsState = {};

export function RefreshSiteButton() {
  const [state, formAction, pending] = useActionState(refreshSiteAction, initialState);
  useSubmitToast(pending, state.error, "Site refreshed.");

  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6">
      <div>
        <p className="text-sm font-semibold text-slate-800">Refresh site</p>
        <p className="mt-1 text-sm text-slate-500">
          Pull in your latest content and booking-system changes immediately (otherwise this
          happens automatically within an hour).
        </p>
      </div>
      <form action={formAction}>
        <button
          type="submit"
          disabled={pending}
          className="flex shrink-0 items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-dark disabled:opacity-60"
        >
          <RefreshCw className={`size-4 ${pending ? "animate-spin" : ""}`} />
          {pending ? "Refreshing…" : "Refresh site"}
        </button>
      </form>
    </div>
  );
}
