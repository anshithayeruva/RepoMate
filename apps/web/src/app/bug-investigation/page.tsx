import React from "react";
import { Bug } from "lucide-react";
import { ModulePlaceholder } from "@/components/common/ModulePlaceholder";

export default function BugInvestigationPage() {
  return (
    <ModulePlaceholder
      moduleLabel="Module 2"
      title="Bug Investigation"
      description="Root-cause analysis, stack trace correlation, and repository-grounded bug triage will be built here after Module 1 backend integration is complete."
      icon={<Bug size={24} />}
    />
  );
}
