import type { WorkStatus } from "@/lib/types";
import { Badge } from "./ui";

const LABELS: Record<WorkStatus, { label: string; tone: "live" | "ochre" | "earth" | "neutral" }> = {
  published: { label: "Published", tone: "live" },
  pending: { label: "Waiting for review", tone: "ochre" },
  rejected: { label: "Sent back", tone: "earth" },
  draft: { label: "Draft", tone: "neutral" },
};

export function WorkStatusBadge({ status }: { status: WorkStatus }) {
  const { label, tone } = LABELS[status];
  return <Badge tone={tone}>{label}</Badge>;
}
