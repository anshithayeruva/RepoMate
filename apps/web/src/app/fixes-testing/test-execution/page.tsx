"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatCard } from "@/components/common/StatCard";
import { BugInvestigationHeader } from "@/components/bug-investigation/bug-investigation-header";
import { RepositorySelector } from "@/components/bug-investigation/repository-selector";
import { TestResultTable } from "@/components/fixes-testing/test-result-table";
import { TestLogViewer } from "@/components/fixes-testing/test-log-viewer";
import { listRepositories } from "@/services/repository.service";
import { listProposedFixes } from "@/services/fix-generation.service";
import { listTestSuites } from "@/services/test-generation.service";
import {
  listTestExecutions,
  runTestExecution,
  subscribeToTestExecution,
} from "@/services/test-execution.service";
import type {
  ProposedFix,
  Repository,
  TestExecution,
  TestResult,
  TestSuite,
} from "@/types";
import styles from "@/components/bug-investigation/bug-investigation.module.css";

export default function TestExecutionPage() {
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [selectedRepoId, setSelectedRepoId] = useState("repomate-core");
  const [fixes, setFixes] = useState<ProposedFix[]>([]);
  const [selectedFixId, setSelectedFixId] = useState("fix-104-v1");
  const [suites, setSuites] = useState<TestSuite[]>([]);
  const [selectedSuiteId, setSelectedSuiteId] = useState("suite-api-unit");

  const [execution, setExecution] = useState<TestExecution | null>(null);
  const [selectedResult, setSelectedResult] = useState<TestResult | null>(null);
  const [running, setRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    listRepositories()
      .then((repos) => {
        setRepositories(repos);
        if (repos.length > 0) setSelectedRepoId(repos[0].id);
      })
      .catch(() => {});
    listProposedFixes().then((data) => {
      setFixes(data);
      if (data[0]) setSelectedFixId(data[0].id);
    });
  }, []);

  useEffect(() => {
    listTestSuites(selectedRepoId).then((data) => {
      setSuites(data);
      if (data[0]) setSelectedSuiteId(data[0].id);
    });
    listTestExecutions(selectedFixId).then((execs) => {
      if (execs[0]) setExecution(execs[0]);
    });
  }, [selectedRepoId, selectedFixId]);

  const handleRunTests = async (failedOnly = false) => {
    setRunning(true);
    setErrorMsg(null);
    try {
      const started = await runTestExecution(
        selectedRepoId,
        selectedFixId,
        selectedSuiteId,
        failedOnly
      );
      setExecution(started);
      subscribeToTestExecution(started.id, (updated) => {
        setExecution(updated);
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Backend test execution endpoint is not available yet. Real test results will appear once the backend runner is connected."
      );
    } finally {
      setRunning(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <BugInvestigationHeader
        title="Test Execution"
        description="Execute unit and regression tests in an isolated backend environment and inspect actual results."
        actions={
          <>
            <RepositorySelector
              repositories={repositories}
              selectedRepoId={selectedRepoId}
              onChange={setSelectedRepoId}
            />
            <div className={styles.selectWrapper}>
              <span className={styles.selectLabel}>Suite</span>
              <select
                className={styles.select}
                value={selectedSuiteId}
                onChange={(e) => setSelectedSuiteId(e.target.value)}
                aria-label="Select test suite"
              >
                {suites.map((suite) => (
                  <option key={suite.id} value={suite.id}>
                    {suite.name} ({suite.framework})
                  </option>
                ))}
              </select>
            </div>
            <Button variant="primary" onClick={() => handleRunTests(false)} disabled={running}>
              <Play size={14} />
              {running ? "Running Tests..." : "Run Tests"}
            </Button>
          </>
        }
      />

      {errorMsg && (
        <div
          className={styles.card}
          style={{
            borderColor: "rgba(199, 126, 136, 0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10, color: "var(--accent-blush)" }}>
            <AlertCircle size={18} />
            <span style={{ fontSize: 13 }}>{errorMsg}</span>
          </div>
          <Link href="/fixes-testing/fix-generation">
            <Button variant="secondary">
              <ArrowLeft size={14} />
              Back to Fix Generation
            </Button>
          </Link>
        </div>
      )}

      {!execution ? (
        <EmptyState
          icon={<Play size={28} />}
          title="No test execution results yet"
          description="Click Run Tests to execute the selected suite in the backend runner. Results are only displayed from actual backend execution."
        />
      ) : (
        <>
          <div className={styles.grid4}>
            <StatCard label="Total Tests" value={execution.totalTests} icon={<Play size={18} />} />
            <StatCard label="Passed" value={execution.passedTests} icon={<Play size={18} />} />
            <StatCard label="Failed" value={execution.failedTests} icon={<AlertCircle size={18} />} />
            <StatCard label="Duration" value={`${execution.durationMs}ms`} icon={<RotateCcw size={18} />} />
          </div>

          <TestResultTable
            results={execution.results}
            selectedResultId={selectedResult?.id}
            onSelectResult={setSelectedResult}
          />

          {selectedResult?.stackTrace && (
            <div className={styles.card}>
              <h2 className={styles.cardTitle}>Stack Trace — {selectedResult.name}</h2>
              <pre className={styles.codeBlock}>{selectedResult.stackTrace}</pre>
            </div>
          )}

          <TestLogViewer logs={execution.logs} />
        </>
      )}
    </div>
  );
}
