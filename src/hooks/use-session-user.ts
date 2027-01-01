import { createContext, useContext } from "react";
import type { OfflineUser } from "@/lib/offline-snapshot";

/** המשתמש המחובר, או זה שהמכשיר זוכר כשאין חיבור. */
export const SessionUserContext = createContext<OfflineUser | null>(null);

export function useSessionUser(): OfflineUser {
  const user = useContext(SessionUserContext);
  if (!user) throw new Error("useSessionUser must be used inside the authenticated layout");
  return user;
}
