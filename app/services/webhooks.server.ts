import { updateSessionScope } from "../repositories/session.repository.server";

export async function syncSessionScopes(sessionId: string, scopes: string[]) {
  await updateSessionScope(sessionId, scopes.toString());
}

