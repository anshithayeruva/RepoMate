"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bot,
  Bug,
  ChevronRight,
  Database,
  FolderGit2,
  LayoutDashboard,
  Menu,
  Settings,
  Wrench,
  X,
} from "lucide-react";
import { isMockMode } from "@/services/api";
import styles from "./AppShell.module.css";

interface NavEntry {
  label: string;
  href: string;
  icon: React.ReactNode;
  matchPrefix: string;
  upcoming?: boolean;
}

const PRIMARY_NAV: NavEntry[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    matchPrefix: "/dashboard",
    icon: <LayoutDashboard size={17} />,
  },
  {
    label: "Repositories",
    href: "/repositories",
    matchPrefix: "/repositories",
    icon: <FolderGit2 size={17} />,
  },
  {
    label: "Bug Investigation",
    href: "/bug-investigation/issues",
    matchPrefix: "/bug-investigation",
    icon: <Bug size={17} />,
  },
  {
    label: "Fixes & Testing",
    href: "/fixes-testing/fix-generation",
    matchPrefix: "/fixes-testing",
    icon: <Wrench size={17} />,
  },
  {
    label: "AI Agents",
    href: "/agents",
    matchPrefix: "/agents",
    icon: <Bot size={17} />,
  },
];

const BUG_INVESTIGATION_SUBNAV = [
  { label: "Issues", href: "/bug-investigation/issues" },
  { label: "Root Cause Analysis", href: "/bug-investigation/root-cause" },
  { label: "Affected Modules", href: "/bug-investigation/affected-modules" },
];

const FIXES_TESTING_SUBNAV = [
  { label: "AI Fix Generation", href: "/fixes-testing/fix-generation" },
  { label: "Code Changes", href: "/fixes-testing/code-changes" },
  { label: "Test Generation", href: "/fixes-testing/test-generation" },
  { label: "Test Execution", href: "/fixes-testing/test-execution" },
];

const AGENTS_SUBNAV = [
  { label: "Agents Overview", href: "/agents" },
  { label: "Orchestrator", href: "/agents/orchestrator" },
  { label: "Agent Activity", href: "/agents#activity" },
];

const UPCOMING_NAV: NavEntry[] = [];

function getBreadcrumbs(pathname: string): string[] {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return ["Dashboard"];

  const labelMap: Record<string, string> = {
    dashboard: "Dashboard",
    repositories: "Repositories",
    structure: "Structure",
    dependencies: "Dependencies",
    search: "Semantic Search",
    "bug-investigation": "Bug Investigation",
    issues: "Issues",
    analysis: "AI Bug Analysis",
    "root-cause": "Root Cause Analysis",
    "affected-modules": "Affected Modules",
    "fixes-testing": "Fixes & Testing",
    "fix-generation": "AI Fix Generation",
    "code-changes": "Code Changes",
    "test-generation": "Test Generation",
    "test-execution": "Test Execution",
    agents: "AI Agents",
    orchestrator: "Orchestrator",
    workflows: "Workflows",
    settings: "Settings",
  };

  return segments.map((seg) => labelMap[seg] ?? seg);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const crumbs = getBreadcrumbs(pathname);
  const mockActive = isMockMode();

  return (
    <div className={styles.shell}>
      {sidebarOpen && (
        <div className={styles.overlay} onClick={() => setSidebarOpen(false)} />
      )}

      <aside className={`${styles.sidebar} ${sidebarOpen ? styles.sidebarOpen : ""}`}>
        <div className={styles.brand}>
          <Link href="/dashboard" className={styles.brandLink} onClick={() => setSidebarOpen(false)}>
            <div className={styles.brandMark}>
              <img src="/logo-mark.svg" alt="RepoMate" width={30} height={30} />
            </div>
            <div className={styles.brandText}>
              <span className={styles.brandName}>RepoMate</span>
              <span className={styles.brandTag}>Engineering AI</span>
            </div>
          </Link>
          <button
            type="button"
            className={styles.mobileClose}
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className={styles.nav} aria-label="Main navigation">
          <div>
            <p className={styles.sectionLabel}>Active Modules</p>
            <div className={styles.navList}>
              {PRIMARY_NAV.map((item) => {
                const active = pathname.startsWith(item.matchPrefix);
                return (
                  <React.Fragment key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={`${styles.navItem} ${active ? styles.navItemActive : ""}`}
                    >
                      <span className={styles.navItemLeft}>
                        {item.icon}
                        <span>{item.label}</span>
                      </span>
                    </Link>
                    {item.matchPrefix === "/bug-investigation" && (
                      <div style={{ paddingLeft: 28, display: "flex", flexDirection: "column", gap: 2 }}>
                        {BUG_INVESTIGATION_SUBNAV.map((sub) => {
                          const subActive = pathname.startsWith(sub.href);
                          return (
                            <Link
                              key={sub.href}
                              href={sub.href}
                              onClick={() => setSidebarOpen(false)}
                              className={`${styles.navItem} ${subActive ? styles.navItemActive : ""}`}
                              style={{ fontSize: 13, padding: "6px 10px" }}
                            >
                              <span>{sub.label}</span>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                    {item.matchPrefix === "/fixes-testing" && (
                      <div style={{ paddingLeft: 28, display: "flex", flexDirection: "column", gap: 2 }}>
                        {FIXES_TESTING_SUBNAV.map((sub) => {
                          const subActive = pathname.startsWith(sub.href);
                          return (
                            <Link
                              key={sub.href}
                              href={sub.href}
                              onClick={() => setSidebarOpen(false)}
                              className={`${styles.navItem} ${subActive ? styles.navItemActive : ""}`}
                              style={{ fontSize: 13, padding: "6px 10px" }}
                            >
                              <span>{sub.label}</span>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                    {item.matchPrefix === "/agents" && (
                      <div style={{ paddingLeft: 28, display: "flex", flexDirection: "column", gap: 2 }}>
                        {AGENTS_SUBNAV.map((sub) => {
                          const subActive =
                            sub.href === "/agents"
                              ? pathname === "/agents"
                              : pathname.startsWith(sub.href.split("#")[0]) && sub.href !== "/agents#activity";
                          return (
                            <Link
                              key={sub.href}
                              href={sub.href}
                              onClick={() => setSidebarOpen(false)}
                              className={`${styles.navItem} ${subActive ? styles.navItemActive : ""}`}
                              style={{ fontSize: 13, padding: "6px 10px" }}
                            >
                              <span>{sub.label}</span>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          <div>
            <p className={styles.sectionLabel}>Planned Modules</p>
            <div className={styles.navList}>
              {UPCOMING_NAV.map((item) => {
                const active = pathname.startsWith(item.matchPrefix);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={`${styles.navItem} ${active ? styles.navItemActive : ""}`}
                  >
                    <span className={styles.navItemLeft}>
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    <span className={styles.soonTag}>Soon</span>
                  </Link>
                );
              })}
            </div>
          </div>

          <div>
            <p className={styles.sectionLabel}>Workspace</p>
            <div className={styles.navList}>
              <Link
                href="/settings"
                onClick={() => setSidebarOpen(false)}
                className={`${styles.navItem} ${
                  pathname.startsWith("/settings") ? styles.navItemActive : ""
                }`}
              >
                <span className={styles.navItemLeft}>
                  <Settings size={17} />
                  <span>Settings</span>
                </span>
              </Link>
            </div>
          </div>
        </nav>

        <div className={styles.footer}>
          <div className={styles.modeCard}>
            <div className={styles.modeHeader}>
              <Database size={13} />
              <span>{mockActive ? "Mock Data Mode" : "Live API Mode"}</span>
            </div>
            <p className={styles.modeDesc}>
              {mockActive
                ? "Using local fixtures until backend endpoints are configured."
                : "Connected via NEXT_PUBLIC_API_BASE_URL."}
            </p>
          </div>
        </div>
      </aside>

      <div className={styles.main}>
        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <button
              type="button"
              className={styles.menuBtn}
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={18} />
            </button>

            <div className={styles.breadcrumbs}>
              {crumbs.map((crumb, index) => (
                <React.Fragment key={`${crumb}-${index}`}>
                  {index > 0 && <ChevronRight size={14} />}
                  <span className={index === crumbs.length - 1 ? styles.crumbCurrent : undefined}>
                    {crumb}
                  </span>
                </React.Fragment>
              ))}
            </div>
          </div>

          <div className={styles.topbarRight}>
            <span className={styles.modulePill}>Module 1 · Repositories</span>
          </div>
        </header>

        <main className={styles.content}>{children}</main>
      </div>
    </div>
  );
}
