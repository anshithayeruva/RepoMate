"use client";

import React from "react";
import { Database, Server, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { API_BASE_URL, isMockMode } from "@/services/api";

export default function SettingsPage() {
  const mockActive = isMockMode();

  return (
    <div className="pageContainer">
      <div className="pageHeader">
        <div className="pageTitleGroup">
          <h1 className="pageTitle">Workspace Settings</h1>
          <p className="pageSubtitle">
            Environment configuration and backend API integration readiness for Module 1.
          </p>
        </div>
      </div>

      <div className="twoColGrid">
        <Card>
          <CardHeader
            title="Backend API Connection"
            subtitle="Configured via environment variables in apps/web/.env.local"
          />
          <div style={{ padding: "18px", display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--text-secondary)" }}>
                <Database size={16} />
                Data Source Mode
              </span>
              <Badge tone={mockActive ? "amber" : "sage"}>
                {mockActive ? "Mock Data Mode" : "Live API Mode"}
              </Badge>
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
              <span style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--text-secondary)" }}>
                <Server size={16} />
                API Base URL
              </span>
              <code
                style={{
                  fontSize: 12,
                  padding: "4px 8px",
                  borderRadius: 6,
                  backgroundColor: "var(--bg-input)",
                  border: "1px solid var(--border)",
                  color: API_BASE_URL ? "var(--accent-mist)" : "var(--text-muted)",
                }}
              >
                {API_BASE_URL || "Not configured (NEXT_PUBLIC_API_BASE_URL)"}
              </code>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Integration Checklist"
            subtitle="Steps to connect live backend endpoints"
          />
          <div
            style={{
              padding: "18px",
              display: "flex",
              flexDirection: "column",
              gap: 10,
              fontSize: 13,
              color: "var(--text-secondary)",
            }}
          >
            <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
              <ShieldCheck size={16} color="#A9B9AE" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                Copy <code>apps/web/.env.example</code> to <code>apps/web/.env.local</code> and set{" "}
                <code>NEXT_PUBLIC_API_BASE_URL</code>.
              </span>
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
              <ShieldCheck size={16} color="#A9B9AE" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                Promote shared interfaces from <code>apps/web/src/types/repository.ts</code> into{" "}
                <code>packages/shared/src/types/</code> once agreed with backend.
              </span>
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
              <ShieldCheck size={16} color="#A9B9AE" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                Replace mock branches in <code>src/services/*.service.ts</code> using{" "}
                <code>apiRequest()</code> with finalized endpoint paths.
              </span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
