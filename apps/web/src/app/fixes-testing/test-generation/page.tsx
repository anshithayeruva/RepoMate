"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, FlaskConical, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { BugInvestigationHeader } from "@/components/bug-investigation/bug-investigation-header";
import { TestCaseCard } from "@/components/fixes-testing/test-case-card";
import { listProposedFixes } from "@/services/fix-generation.service";
import { generateTests, listGeneratedTests } from "@/services/test-generation.service";
import type { GeneratedTest, ProposedFix } from "@/types";
import styles from "@/components/bug-investigation/bug-investigation.module.css";

export default function TestGenerationPage() {
  const [fixes, setFixes] = useState<ProposedFix[]>([]);
  const [selectedFixId, setSelectedFixId] = useState("fix-104-v1");
  const [tests, setTests] = useState<GeneratedTest[]>([]);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    listProposedFixes().then((data) => {
      setFixes(data);
      if (data[0]) setSelectedFixId(data[0].id);
    });
  }, []);

  useEffect(() => {
    listGeneratedTests(selectedFixId).then(setTests);
  }, [selectedFixId]);

  const currentFix = fixes.find((f) => f.id === selectedFixId) ?? fixes[0];

  const handleGenerate = async () => {
    if (!currentFix) return;
    setGenerating(true);
    try {
      const created = await generateTests(
        currentFix.id,
        currentFix.issueId,
        currentFix.repositoryId
      );
      setTests(created);
    } finally {
      setGenerating(false);
    }
  };

  const handleAddToChanges = (testId: string) => {
    setTests((prev) =>
      prev.map((t) => (t.id === testId ? { ...t, status: "added_to_changes" } : t))
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <BugInvestigationHeader
        title="Automated Test Generation"
        description="Generate unit, regression, and edge-case tests for proposed fixes. Tests must be executed by the backend to verify."
        actions={
          <>
            <div className={styles.selectWrapper}>
              <span className={styles.selectLabel}>Fix</span>
              <select
                className={styles.select}
                value={selectedFixId}
                onChange={(e) => setSelectedFixId(e.target.value)}
                aria-label="Select proposed fix"
              >
                {fixes.map((fix) => (
                  <option key={fix.id} value={fix.id}>
                    {fix.id} · {fix.title.slice(0, 28)}
                  </option>
                ))}
              </select>
            </div>
            <Button variant="secondary" onClick={handleGenerate} disabled={generating || !currentFix}>
              {generating ? <RefreshCw size={14} className="spin" /> : <FlaskConical size={14} />}
              {tests.length > 0 ? "Regenerate Tests" : "Generate Tests"}
            </Button>
            <Link href="/fixes-testing/test-execution">
              <Button variant="primary">
                Test Execution
                <ArrowRight size={14} />
              </Button>
            </Link>
          </>
        }
      />

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {tests.map((test) => (
          <TestCaseCard key={test.id} test={test} onAddToChanges={handleAddToChanges} />
        ))}
      </div>
    </div>
  );
}
