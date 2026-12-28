import React from "react";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { getStatusLabel } from "@/lib/format";
import type { RepositoryStatus } from "@/types";

export function StatusBadge({ status }: { status: RepositoryStatus }) {
  const toneMap: Record<RepositoryStatus, BadgeTone> = {
    indexed: "sage",
    indexing: "mist",
    queued: "amber",
    error: "coral",
    not_indexed: "neutral",
  };

  return (
    <Badge tone={toneMap[status]} dot pulse={status === "indexing"}>
      {getStatusLabel(status)}
    </Badge>
  );
}
