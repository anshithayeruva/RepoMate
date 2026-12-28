import React from "react";
import { Bot } from "lucide-react";
import { ModulePlaceholder } from "@/components/common/ModulePlaceholder";

export default function AgentsPage() {
  return (
    <ModulePlaceholder
      moduleLabel="Module 4"
      title="AI Agents"
      description="Autonomous engineering workflows and multi-step agent orchestration will be implemented in a future release."
      icon={<Bot size={24} />}
    />
  );
}
