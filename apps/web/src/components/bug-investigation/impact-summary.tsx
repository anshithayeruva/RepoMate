"use client";

import React from "react";
import { Boxes, FileCode, GitBranch, Network } from "lucide-react";
import { StatCard } from "@/components/common/StatCard";
import type { ImpactAnalysis } from "@/types";
import styles from "./bug-investigation.module.css";

interface ImpactSummaryProps {
  analysis: ImpactAnalysis;
}

export function ImpactSummary({ analysis }: ImpactSummaryProps) {
  return (
    <div className={styles.grid4}>
      <StatCard
        label="Affected Files"
        value={analysis.totalAffectedFiles}
        icon={<FileCode size={18} />}
      />
      <StatCard
        label="Affected Modules"
        value={analysis.totalAffectedModules}
        icon={<Boxes size={18} />}
      />
      <StatCard
        label="Direct Dependencies"
        value={analysis.directDependenciesCount}
        icon={<GitBranch size={18} />}
      />
      <StatCard
        label="Indirect Dependencies"
        value={analysis.indirectDependenciesCount}
        icon={<Network size={18} />}
      />
    </div>
  );
}
