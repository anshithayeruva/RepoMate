"use client";

import React from "react";
import type { FixFileChange } from "@/types";
import diffStyles from "./fixes-testing.module.css";

interface CodeDiffViewerProps {
  fileChange: FixFileChange;
}

export function CodeDiffViewer({ fileChange }: CodeDiffViewerProps) {
  const { diff } = fileChange;

  return (
    <div className={diffStyles.diffContainer}>
      <div className={diffStyles.diffHeader}>
        <span style={{ color: "var(--accent-mist)", fontWeight: 600 }}>
          {diff.filePath}
        </span>
        <div style={{ display: "flex", gap: 12, fontSize: 12 }}>
          <span style={{ color: "#8FBA9A" }}>+{diff.additions} additions</span>
          <span style={{ color: "#D98D89" }}>-{diff.deletions} deletions</span>
        </div>
      </div>

      <div className={diffStyles.diffSplit}>
        <div className={diffStyles.diffPane}>
          <div className={diffStyles.diffPaneTitle}>Previous Code</div>
          {diff.previousCode.split("\n").map((line, idx) => (
            <div key={idx} className={`${diffStyles.diffLine} ${diffStyles.diffLineContext}`}>
              <span className={diffStyles.diffLineNum}>{idx + 1}</span>
              <span>{line}</span>
            </div>
          ))}
        </div>

        <div className={diffStyles.diffPane}>
          <div className={diffStyles.diffPaneTitle}>Proposed Code</div>
          {diff.proposedCode.split("\n").map((line, idx) => (
            <div key={idx} className={`${diffStyles.diffLine} ${diffStyles.diffLineAdded}`}>
              <span className={diffStyles.diffLineNum}>{idx + 1}</span>
              <span>{line}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
