"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Bot,
  Container,
  Database,
  GitBranch,
  RefreshCw,
  Save,
  Server,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { API_BASE_URL, isMockMode } from "@/services/api";
import {
  getWorkspaceSettings,
  testWorkspaceConnections,
  updateWorkspaceSettings,
} from "@/services/settings.service";
import type { AiProviderPreference, IntegrationHealthStatus, WorkspaceSettings } from "@/types";
import styles from "./page.module.css";

export default function SettingsPage() {
  const mockActive = isMockMode();
  const [settings, setSettings] = useState<WorkspaceSettings | null>(null);
  const [integrations, setIntegrations] = useState<IntegrationHealthStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadSettings = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getWorkspaceSettings();
      setSettings(res.settings);
      setIntegrations(res.integrations);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    try {
      setSaving(true);
      setFeedback(null);
      setError(null);
      const res = await updateWorkspaceSettings({
        workspaceName: settings.workspaceName,
        defaultBranch: settings.defaultBranch,
        autoIndexOnConnect: settings.autoIndexOnConnect,
        aiProvider: settings.aiProvider,
        aiModel: settings.aiModel,
        requireFixApproval: settings.requireFixApproval,
        requireTestApproval: settings.requireTestApproval,
        sandboxTimeoutSec: settings.sandboxTimeoutSec,
        sandboxMemoryMb: settings.sandboxMemoryMb,
        notificationsEnabled: settings.notificationsEnabled,
      });
      setSettings(res.settings);
      setIntegrations(res.integrations);
      setFeedback("Settings saved to Neon PostgreSQL.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  };

  const handleTestConnections = async () => {
    try {
      setTesting(true);
      setFeedback(null);
      const status = await testWorkspaceConnections();
      setIntegrations(status);
      setFeedback("Connection health check completed.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to test connections.");
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="pageContainer">
      <div className="pageHeader">
        <div className="pageTitleGroup">
          <h1 className="pageTitle">Settings</h1>
          <p className="pageSubtitle">
            Manage workspace preferences, AI provider defaults, sandbox limits, and service health.
          </p>
        </div>
        <div className="pageActions">
          <Button variant="secondary" onClick={() => void handleTestConnections()} disabled={testing}>
            <RefreshCw size={14} />
            {testing ? "Checking..." : "Test Connections"}
          </Button>
        </div>
      </div>

      <div className="twoColGrid">
        <Card>
          <CardHeader
            title="Workspace & Workflow Preferences"
            subtitle="Persisted in Neon PostgreSQL"
          />
          {loading || !settings ? (
            <div className={styles.formBody}>
              <span style={{ color: "var(--text-muted)" }}>Loading settings...</span>
            </div>
          ) : (
            <form className={styles.formBody} onSubmit={(e) => void handleSave(e)}>
              <div className={styles.fieldRow}>
                <label className={styles.fieldLabel}>Workspace Name</label>
                <input
                  className={styles.input}
                  value={settings.workspaceName}
                  onChange={(e) => setSettings({ ...settings, workspaceName: e.target.value })}
                />
              </div>

              <div className={styles.fieldRow}>
                <label className={styles.fieldLabel}>Default Git Branch</label>
                <input
                  className={styles.input}
                  value={settings.defaultBranch}
                  onChange={(e) => setSettings({ ...settings, defaultBranch: e.target.value })}
                />
              </div>

              <div className={styles.fieldRow}>
                <label className={styles.fieldLabel}>Preferred AI Provider</label>
                <select
                  className={styles.select}
                  value={settings.aiProvider}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      aiProvider: e.target.value as AiProviderPreference,
                    })
                  }
                >
                  <option value="auto">Auto (Gemini / OpenAI / Deterministic fallback)</option>
                  <option value="gemini">Google Gemini</option>
                  <option value="openai">OpenAI</option>
                </select>
              </div>

              <div className={styles.fieldRow}>
                <label className={styles.fieldLabel}>Docker Sandbox Timeout (seconds)</label>
                <input
                  type="number"
                  min={10}
                  max={300}
                  className={styles.input}
                  value={settings.sandboxTimeoutSec}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      sandboxTimeoutSec: Number(e.target.value) || 60,
                    })
                  }
                />
              </div>

              <label className={styles.toggleRow}>
                <span className={styles.toggleLabel}>
                  <span className={styles.toggleTitle}>Auto-Index on Repository Connect</span>
                  <span className={styles.toggleDesc}>
                    Automatically start Module 1 indexing when connecting a new repo
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={settings.autoIndexOnConnect}
                  onChange={(e) =>
                    setSettings({ ...settings, autoIndexOnConnect: e.target.checked })
                  }
                />
              </label>

              <label className={styles.toggleRow}>
                <span className={styles.toggleLabel}>
                  <span className={styles.toggleTitle}>Require Human Fix Approval</span>
                  <span className={styles.toggleDesc}>
                    Block sandbox execution and workflow completion until fix is explicitly approved
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={settings.requireFixApproval}
                  onChange={(e) =>
                    setSettings({ ...settings, requireFixApproval: e.target.checked })
                  }
                />
              </label>

              <div className={styles.actionsRow}>
                <div>
                  {feedback && <span className={styles.feedbackText}>{feedback}</span>}
                  {error && <span className={styles.errorText}>{error}</span>}
                </div>
                <Button type="submit" variant="primary" disabled={saving}>
                  <Save size={14} />
                  {saving ? "Saving..." : "Save Settings"}
                </Button>
              </div>
            </form>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Integration & Service Health"
            subtitle="Live backend status without exposing secrets"
          />
          <div className={styles.formBody}>
            <div className={styles.statusRow}>
              <span className={styles.statusLabel}>
                <Server size={16} />
                API Mode & Endpoint
              </span>
              <Badge tone={mockActive ? "amber" : "sage"}>
                {mockActive ? "Mock Mode" : API_BASE_URL || "Live API"}
              </Badge>
            </div>

            <div className={styles.statusRow}>
              <span className={styles.statusLabel}>
                <Database size={16} />
                Neon PostgreSQL & pgvector
              </span>
              <Badge tone={integrations?.databaseConnected ? "sage" : "coral"}>
                {integrations?.databaseConnected ? "Connected" : "Disconnected"}
              </Badge>
            </div>

            <div className={styles.statusRow}>
              <span className={styles.statusLabel}>
                <GitBranch size={16} />
                GitHub Authentication
              </span>
              <Badge tone={integrations?.githubConfigured ? "sage" : "amber"}>
                {integrations?.githubConfigured ? "Token Configured" : "Public Only"}
              </Badge>
            </div>

            <div className={styles.statusRow}>
              <span className={styles.statusLabel}>
                <Bot size={16} />
                LLM Providers (Gemini / OpenAI)
              </span>
              <Badge
                tone={
                  integrations?.geminiConfigured || integrations?.openaiConfigured
                    ? "sage"
                    : "amber"
                }
              >
                {integrations?.geminiConfigured
                  ? "Gemini Active"
                  : integrations?.openaiConfigured
                    ? "OpenAI Active"
                    : "Deterministic Fallback"}
              </Badge>
            </div>

            <div className={styles.statusRow}>
              <span className={styles.statusLabel}>
                <Container size={16} />
                Docker Sandbox Daemon
              </span>
              <Badge tone={integrations?.dockerAvailable ? "sage" : "amber"}>
                {integrations?.dockerAvailable ? "Available" : "Unavailable"}
              </Badge>
            </div>

            <div className={styles.statusRow}>
              <span className={styles.statusLabel}>
                <ShieldCheck size={16} />
                Security Guardrails
              </span>
              <Badge tone="sage">Active (No Host Exec)</Badge>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
