export type Draft = {
  answer?: string;
  ask?: string;
  context?: string;
  skill?: string;
  due?: number;
};

// Unsent team text lives only in this tab's memory, keyed by account, so it
// survives replans and an expired session without reaching another user.
export const drafts = new Map<string, Draft>();
