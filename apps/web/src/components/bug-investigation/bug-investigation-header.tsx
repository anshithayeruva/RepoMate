"use client";

import React from "react";
import { PageHeader } from "@/components/common/PageHeader";

interface BugInvestigationHeaderProps {
  title: string;
  description: string;
  eyebrow?: string;
  actions?: React.ReactNode;
}

export function BugInvestigationHeader({
  title,
  description,
  eyebrow,
  actions,
}: BugInvestigationHeaderProps) {
  return (
    <PageHeader
      eyebrow={eyebrow}
      title={title}
      description={description}
      actions={actions}
    />
  );
}
