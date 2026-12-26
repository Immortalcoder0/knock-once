import {
  CalendarRange,
  ChartNoAxesColumn,
  ClipboardCheck,
  Inbox,
  LayoutGrid,
  Users,
} from "lucide-react";

export const nav = [
  ["overview", "Overview", LayoutGrid],
  ["inbox", "Decisions", Inbox],
  ["schedule", "Schedule", CalendarRange],
  ["reviews", "My reviews", ClipboardCheck],
  ["team", "Team", Users],
  ["insights", "Insights", ChartNoAxesColumn],
] as const;
