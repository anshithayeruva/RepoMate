"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Bell,
  Bot,
  Container,
  Database,
  GitBranch,
  Palette,
  RefreshCw,
  Save,
  Server,
  ShieldCheck,
  SlidersHorizontal,
  User,
} from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { ErrorState, LoadingState } from "@/components/common/StateFeedback";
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

type SettingsSection =
  | "general"
  | "appearance"
  | "github"
  | "ai"
  | "notifications"
  | "account";

const NAV_ITEMS: { id: SettingsSection; label: string; icon: React.ReactNode }[] = [
  { id: "general", label: "General", icon: <SlidersHorizontal size={15} /> },
  { id: "appearance", label: "Appearance", icon: <Palette size={15} /> },
  { id: "github", label: "GitHub Integration", icon: <GitBranch size={15} /> },
  { id: "ai", label: "AI Configuration", icon: <Bot size={15} /> },
  { id: "notifications", label: "Notifications", icon: <Bell size={15} /> },
  { id: "account", label: "Account Settings", icon: <User size={15} /> },
];

export default function SettingsPage() {
  const mockActive = isMockMode();
  const [activeSection, setActiveSection] = useState<SettingsSection>("general");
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
      setFeedback("Settings saved successfully.");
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

  const saveBar = (
    <div className={styles.actionsRow}>
      <div>
        {feedback && <span className={styles.feedbackText}>{feedback}</span>}
        {error && <span className={styles.errorText}>{error}</span>}
      </div>
      <Button type="submit" variant="primary" disabled={saving}>
        <Save size={14} />
        {saving ? "Saving..." : "Save Changes"}
      </Button>
    </div>
  );

  return (
    <div className="pageContainer">
      <PageHeader
        eyebrow="System"
        title="Settings"
        description="Configure your workspace preferences, AI defaults, integrations, and notification behavior."
        actions={
          <Button
            variant="secondary"
            onClick={() => void handleTestConnections()}
            disabled={testing}
          >
            <RefreshCw size={14} className={testing ? "spin" : ""} />
            {testing ? "Checking..." : "Test Connections"}
          </Button>
        }
      />

      {error && !settings && <ErrorState message={error} onRetry={() => void loadSettings()} />}

      <div className={styles.settingsLayout}>
        <nav className={styles.settingsNav} aria-label="Settings sections">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`${styles.navBtn} ${
                activeSection === item.id ? styles.navBtnActive : ""
              }`}
              onClick={() => {
                setActiveSection(item.id);
                setFeedback(null);
              }}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div>
          {loading ? (
            <Card>
              <LoadingState message="Loading settings..." />
            </Card>
          ) : !settings ? (
            <Card>
              <div className={styles.formBody}>
                <p className={styles.fieldHint} style={{ margin: 0 }}>
                  Settings could not be loaded. Click Retry above or verify the backend API server
                  has been restarted after regenerating the Prisma client.
                </p>
              </div>
            </Card>
          ) : (
            <form onSubmit={(e) => void handleSave(e)}>
              {activeSection === "general" && (
                <Card>
                  <CardHeader
                    title="General"
                    subtitle="Workspace identity, default branch, and indexing behavior"
                  />
                  <div className={styles.formBody}>
                    <div className={styles.fieldRow}>
                      <label className={styles.fieldLabel}>Workspace Name</label>
                      <input
                        className={styles.input}
                        value={settings.workspaceName}
                        onChange={(e) =>
                          setSettings({ ...settings, workspaceName: e.target.value })
                        }
                      />
                    </div>

                    <div className={styles.fieldRow}>
                      <label className={styles.fieldLabel}>Default Git Branch</label>
                      <input
                        className={styles.input}
                        value={settings.defaultBranch}
                        onChange={(e) =>
                          setSettings({ ...settings, defaultBranch: e.target.value })
                        }
                      />
                    </div>

                    <label className={styles.toggleRow}>
                      <span className={styles.toggleLabel}>
                        <span className={styles.toggleTitle}>
                          Auto-index on repository connect
                        </span>
                        <span className={styles.toggleDesc}>
                          Start parsing structure and building embeddings immediately after linking a
                          repository.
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

                    {saveBar}
                  </div>
                </Card>
              )}

              {activeSection === "appearance" && (
                <Card>
                  <CardHeader
                    title="Appearance"
                    subtitle="Active RepoMate visual workstation theme"
                  />
                  <div className={styles.formBody}>
                    <div className={styles.statusRow}>
                      <span className={styles.statusLabel}>
                        <Palette size={16} />
                        Active Theme
                      </span>
                      <Badge tone="mist">Atlantic Noir</Badge>
                    </div>
                    <p className={styles.fieldHint}>
                      Atlantic Noir uses layered deep-ocean blues with muted arctic-blue accents
                      optimized for long engineering sessions.
                    </p>
                  </div>
                </Card>
              )}

              {activeSection === "github" && (
                <Card>
                  <CardHeader
                    title="GitHub Integration"
                    subtitle="Connection status (secrets and tokens are never displayed)"
                  />
                  <div className={styles.formBody}>
                    <div className={styles.statusRow}>
                      <span className={styles.statusLabel}>
                        <GitBranch size={16} />
                        GitHub Authentication
                      </span>
                      <Badge tone={integrations?.githubConfigured ? "sage" : "amber"}>
                        {integrations?.githubConfigured ? "Configured" : "Public Repos Only"}
                      </Badge>
                    </div>
                    <div className={styles.statusRow}>
                      <span className={styles.statusLabel}>
                        <Server size={16} />
                        API Mode
                      </span>
                      <Badge tone={mockActive ? "amber" : "sage"}>
                        {mockActive ? "Mock Mode" : API_BASE_URL || "Live API"}
                      </Badge>
                    </div>
                    <div className={styles.statusRow}>
                      <span className={styles.statusLabel}>
                        <Database size={16} />
                        PostgreSQL & pgvector
                      </span>
                      <Badge tone={integrations?.databaseConnected ? "sage" : "coral"}>
                        {integrations?.databaseConnected ? "Connected" : "Disconnected"}
                      </Badge>
                    </div>
                  </div>
                </Card>
              )}

              {activeSection === "ai" && (
                <Card>
                  <CardHeader
                    title="AI Configuration"
                    subtitle="Model preferences, approval gates, and sandbox limits"
                  />
                  <div className={styles.formBody}>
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
                        <option value="auto">Auto (Gemini / OpenAI / Fallback)</option>
                        <option value="gemini">Google Gemini</option>
                        <option value="openai">OpenAI</option>
                      </select>
                    </div>

                    <div className={styles.fieldRow}>
                      <label className={styles.fieldLabel}>Sandbox Timeout (seconds)</label>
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
                        <span className={styles.toggleTitle}>Require human fix approval</span>
                        <span className={styles.toggleDesc}>
                          Prevent automated test execution until a generated fix is reviewed and
                          approved.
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

                    <div className={styles.statusRow}>
                      <span className={styles.statusLabel}>
                        <Container size={16} />
                        Docker Sandbox Daemon
                      </span>
                      <Badge tone={integrations?.dockerAvailable ? "sage" : "amber"}>
                        {integrations?.dockerAvailable ? "Available" : "Unavailable"}
                      </Badge>
                    </div>

                    {saveBar}
                  </div>
                </Card>
              )}

              {activeSection === "notifications" && (
                <Card>
                  <CardHeader
                    title="Notifications"
                    subtitle="Control alerts for investigations, fixes, and test runs"
                  />
                  <div className={styles.formBody}>
                    <label className={styles.toggleRow}>
                      <span className={styles.toggleLabel}>
                        <span className={styles.toggleTitle}>Workspace notifications</span>
                        <span className={styles.toggleDesc}>
                          Receive status updates when indexing jobs, investigations, or tests finish.
                        </span>
                      </span>
                      <input
                        type="checkbox"
                        checked={settings.notificationsEnabled}
                        onChange={(e) =>
                          setSettings({ ...settings, notificationsEnabled: e.target.checked })
                        }
                      />
                    </label>

                    {saveBar}
                  </div>
                </Card>
              )}

              {activeSection === "account" && (
                <Card>
                  <CardHeader
                    title="Account Settings"
                    subtitle="Local workstation identity and security guardrails"
                  />
                  <div className={styles.formBody}>
                    <div className={styles.statusRow}>
                      <span className={styles.statusLabel}>
                        <User size={16} />
                        Active Profile
                      </span>
                      <span style={{ fontSize: 13, color: "var(--text-primary)" }}>
                        Local Engineer Workspace
                      </span>
                    </div>
                    <div className={styles.statusRow}>
                      <span className={styles.statusLabel}>
                        <ShieldCheck size={16} />
                        Security Guardrails
                      </span>
                      <Badge tone="sage">Enabled (No Host Exec)</Badge>
                    </div>
                  </div>
                </Card>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
