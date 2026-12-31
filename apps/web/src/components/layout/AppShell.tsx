"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { clearAuthSession, getStoredUser } from "@/services/auth.service";
import {
  Bot,
  Bug,
  ChevronRight,
  Database,
  FolderGit2,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Workflow,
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
  exact?: boolean;
  subNav?: { label: string; href: string }[];
}

const WORKSPACE_NAV: NavEntry[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    matchPrefix: "/dashboard",
    icon: <LayoutDashboard size={17} strokeWidth={1.75} />,
  },
  {
    label: "Repositories",
    href: "/repositories",
    matchPrefix: "/repositories",
    icon: <FolderGit2 size={17} strokeWidth={1.75} />,
  },
  {
    label: "Bug Investigation",
    href: "/bug-investigation/issues",
    matchPrefix: "/bug-investigation",
    icon: <Bug size={17} strokeWidth={1.75} />,
    subNav: [
      { label: "Issues", href: "/bug-investigation/issues" },
      { label: "Root Cause", href: "/bug-investigation/root-cause" },
      { label: "Affected Modules", href: "/bug-investigation/affected-modules" },
    ],
  },
  {
    label: "Fixes & Testing",
    href: "/fixes-testing/fix-generation",
    matchPrefix: "/fixes-testing",
    icon: <Wrench size={17} strokeWidth={1.75} />,
    subNav: [
      { label: "Fix Generation", href: "/fixes-testing/fix-generation" },
      { label: "Code Changes", href: "/fixes-testing/code-changes" },
      { label: "Test Generation", href: "/fixes-testing/test-generation" },
      { label: "Test Execution", href: "/fixes-testing/test-execution" },
    ],
  },
];

const INTELLIGENCE_NAV: NavEntry[] = [
  {
    label: "AI Agents",
    href: "/agents",
    matchPrefix: "/agents",
    exact: true,
    icon: <Bot size={17} strokeWidth={1.75} />,
  },
  {
    label: "Orchestrator",
    href: "/agents/orchestrator",
    matchPrefix: "/agents/orchestrator",
    icon: <Workflow size={17} strokeWidth={1.75} />,
  },
];

const SYSTEM_NAV: NavEntry[] = [
  {
    label: "Settings",
    href: "/settings",
    matchPrefix: "/settings",
    icon: <Settings size={17} strokeWidth={1.75} />,
  },
];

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
    analysis: "AI Analysis",
    "root-cause": "Root Cause",
    "affected-modules": "Affected Modules",
    "fixes-testing": "Fixes & Testing",
    "fix-generation": "Fix Generation",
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
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const crumbs = getBreadcrumbs(pathname);
  const mockActive = isMockMode();

  useEffect(() => {
    const user = getStoredUser();
    if (!user && pathname !== "/login") {
      router.replace("/login");
    } else {
      setAuthChecked(true);
    }
  }, [pathname, router]);

  if (pathname === "/login") {
    return <>{children}</>;
  }

  if (!authChecked) {
    return null;
  }

  const renderGroup = (label: string, items: NavEntry[]) => (
    <div className={styles.navGroup}>
      <p className={styles.sectionLabel}>{label}</p>
      <div className={styles.navList}>
        {items.map((item) => {
          const isAgentsParent = item.href === "/agents";
          const active = isAgentsParent
            ? pathname === "/agents" ||
              (pathname.startsWith("/agents/") &&
                !pathname.startsWith("/agents/orchestrator"))
            : item.exact
            ? pathname === item.href
            : pathname.startsWith(item.matchPrefix);

          return (
            <React.Fragment key={item.href}>
              <Link
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`${styles.navItem} ${active ? styles.navItemActive : ""}`}
              >
                <span className={styles.navItemLeft}>
                  <span className={styles.navIcon}>{item.icon}</span>
                  <span>{item.label}</span>
                </span>
              </Link>

              {item.subNav && active && (
                <div className={styles.subNav}>
                  {item.subNav.map((sub) => {
                    const subActive = pathname.startsWith(sub.href);
                    return (
                      <Link
                        key={sub.href}
                        href={sub.href}
                        onClick={() => setSidebarOpen(false)}
                        className={`${styles.subNavItem} ${
                          subActive ? styles.subNavItemActive : ""
                        }`}
                      >
                        {sub.label}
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
  );

  return (
    <div className={styles.shell}>
      {sidebarOpen && (
        <div className={styles.overlay} onClick={() => setSidebarOpen(false)} />
      )}

      <aside className={`${styles.sidebar} ${sidebarOpen ? styles.sidebarOpen : ""}`}>
        <div className={styles.brand}>
          <Link
            href="/dashboard"
            className={styles.brandLink}
            onClick={() => setSidebarOpen(false)}
          >
            <div className={styles.brandMark}>
              <img src="/logo-mark.svg" alt="RepoMate" width={36} height={36} style={{ display: "block" }} />
            </div>
            <div className={styles.brandText}>
              <span className={styles.brandName}>RepoMate</span>
              <span className={styles.brandTag}>Engineering Intelligence</span>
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
          {renderGroup("Workspace", WORKSPACE_NAV)}
          <div className={styles.navDivider} />
          {renderGroup("Intelligence", INTELLIGENCE_NAV)}
          <div className={styles.navDivider} />
          {renderGroup("System", SYSTEM_NAV)}
        </nav>

        <div className={styles.footer}>
          <div className={styles.modeCard}>
            <div className={styles.modeHeader}>
              <Database size={12} />
              <span>{mockActive ? "MOCK MODE" : "LIVE API"}</span>
            </div>
            <p className={styles.modeDesc}>
              {mockActive
                ? "Local fixtures active until API base URL is set."
                : "Connected to RepoMate backend."}
            </p>
          </div>

          <div className={styles.profileBar}>
            <div className={styles.profileLeft}>
              <div className={styles.avatar}>RM</div>
              <div className={styles.profileMeta}>
                <span className={styles.profileName}>Engineer</span>
                <span className={styles.profileRole}>Local Workspace</span>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <Link
                href="/settings"
                className={styles.profileSettingsBtn}
                aria-label="Workspace settings"
                onClick={() => setSidebarOpen(false)}
              >
                <Settings size={15} />
              </Link>
              <button
                type="button"
                aria-label="Log out"
                title="Log out"
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#D98D89",
                  padding: 6,
                  borderRadius: 6,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
                onClick={() => {
                  clearAuthSession();
                  setSidebarOpen(false);
                  router.replace("/login");
                }}
              >
                <LogOut size={15} />
              </button>
            </div>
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
                  {index > 0 && <ChevronRight size={13} />}
                  <span className={index === crumbs.length - 1 ? styles.crumbCurrent : undefined}>
                    {crumb}
                  </span>
                </React.Fragment>
              ))}
            </div>
          </div>

          <div className={styles.topbarRight}>
            <span className={styles.modulePill}>
              <span className={styles.statusDot} />
              ATLANTIC NOIR
            </span>
          </div>
        </header>

        <main className={styles.content}>{children}</main>
      </div>
    </div>
  );
}
