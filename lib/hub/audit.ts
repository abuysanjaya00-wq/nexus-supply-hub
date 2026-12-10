import { newId } from "@/lib/hub/ids";
import type { AuditAction, HubState } from "@/lib/hub/types";

export function appendAudit(
  state: HubState,
  partial: {
    actor: string;
    action: AuditAction;
    entity: string;
    entity_id: string;
    detail: string;
  },
) {
  state.audit.unshift({
    id: newId("aud"),
    at: new Date().toISOString(),
    ...partial,
  });
  state.audit = state.audit.slice(0, 200);
}
