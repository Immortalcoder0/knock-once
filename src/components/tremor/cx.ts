// Tremor (Apache-2.0), https://www.tremor.so. Modified: see THIRD_PARTY_NOTICES.md
// Tremor cx [v0.0.0]

import clsx, { type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cx(...args: ClassValue[]) {
  return twMerge(clsx(...args));
}
