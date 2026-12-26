import { createContext, useContext } from "react";
import type { WorkspaceState } from "./useWorkspaceState";

export const WorkspaceContext = createContext<WorkspaceState | null>(null);

export function useWorkspace() {
  const state = useContext(WorkspaceContext);
  if (!state) throw Error("useWorkspace needs a WorkspaceContext provider.");
  return state;
}
