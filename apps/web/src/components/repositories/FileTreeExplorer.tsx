"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  FileCode2,
  Folder,
  FolderOpen,
  Search,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { formatBytes } from "@/lib/format";
import type { FileContentResult, FileTreeNode } from "@/types";
import styles from "./FileTreeExplorer.module.css";

export interface FileTreeExplorerProps {
  tree: FileTreeNode[];
  selectedPath: string | null;
  fileContent: FileContentResult | null;
  loadingFile?: boolean;
  onSelectFile: (path: string) => void;
}

function filterTree(nodes: FileTreeNode[], query: string): FileTreeNode[] {
  if (!query.trim()) return nodes;
  const q = query.toLowerCase();

  return nodes
    .map((node): FileTreeNode | null => {
      if (node.type === "file") {
        return node.name.toLowerCase().includes(q) || node.path.toLowerCase().includes(q)
          ? node
          : null;
      }
      const children = filterTree(node.children ?? [], query);
      if (children.length > 0 || node.name.toLowerCase().includes(q)) {
        return { ...node, children };
      }
      return null;
    })
    .filter((n): n is FileTreeNode => n !== null);
}

export function FileTreeExplorer({
  tree,
  selectedPath,
  fileContent,
  loadingFile = false,
  onSelectFile,
}: FileTreeExplorerProps) {
  const [search, setSearch] = useState("");
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(["src", "src/indexer", "src/parser", "src/graph", "src/search"])
  );

  const filteredTree = useMemo(() => filterTree(tree, search), [tree, search]);

  const toggleDir = (path: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const handleCopy = async () => {
    if (!fileContent?.content) return;
    try {
      await navigator.clipboard.writeText(fileContent.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors in restricted contexts
    }
  };

  const renderNodes = (nodes: FileTreeNode[], depth = 0): React.ReactNode => {
    return nodes.map((node) => {
      const isDir = node.type === "directory";
      const isOpen = isDir && (expanded.has(node.path) || search.trim().length > 0);
      const isActive = !isDir && node.path === selectedPath;

      return (
        <div key={node.id}>
          <button
            type="button"
            className={`${styles.nodeBtn} ${isActive ? styles.nodeActive : ""}`}
            style={{ paddingLeft: `${8 + depth * 14}px` }}
            onClick={() => (isDir ? toggleDir(node.path) : onSelectFile(node.path))}
          >
            <span className={styles.nodeLeft}>
              {isDir ? (
                <>
                  {isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                  {isOpen ? (
                    <FolderOpen size={14} color="#A9B9AE" />
                  ) : (
                    <Folder size={14} color="#AAB9BA" />
                  )}
                </>
              ) : (
                <>
                  <span style={{ width: 13 }} />
                  <FileCode2 size={14} color={isActive ? "#DCE7E8" : "#7F9194"} />
                </>
              )}
              <span className={styles.nodeName}>{node.name}</span>
            </span>
            {!isDir && node.lines !== undefined && (
              <span className={styles.nodeMeta}>{node.lines}L</span>
            )}
          </button>

          {isDir && isOpen && node.children && node.children.length > 0 && (
            <div>{renderNodes(node.children, depth + 1)}</div>
          )}
        </div>
      );
    });
  };

  const codeLines = fileContent?.content.split("\n") ?? [];

  return (
    <div className={styles.container}>
      <div className={styles.treePane}>
        <div className={styles.treeHeader}>
          <div className={styles.treeTitle}>
            <span>Repository Files</span>
            <Badge tone="neutral">Explorer</Badge>
          </div>
          <div className={styles.searchWrap}>
            <Search size={13} className={styles.searchIcon} />
            <input
              className={styles.searchInput}
              placeholder="Filter files..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className={styles.treeList}>
          {filteredTree.length > 0 ? (
            renderNodes(filteredTree)
          ) : (
            <div className={styles.placeholder}>No matching files.</div>
          )}
        </div>
      </div>

      <div className={styles.previewPane}>
        {selectedPath && fileContent ? (
          <>
            <div className={styles.previewHeader}>
              <div>
                <div className={styles.filePath}>{fileContent.path}</div>
                <div className={styles.fileStats}>
                  <span>{fileContent.language}</span>
                  <span>·</span>
                  <span>{codeLines.length} lines</span>
                  <span>·</span>
                  <span>{formatBytes(fileContent.sizeBytes)}</span>
                </div>
              </div>
              <Button variant="secondary" size="sm" onClick={handleCopy}>
                {copied ? <Check size={13} /> : <Copy size={13} />}
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>

            {fileContent.symbols.length > 0 && (
              <div className={styles.symbolsBar}>
                <span className={styles.symbolsLabel}>Symbols:</span>
                {fileContent.symbols.map((sym) => (
                  <Badge key={sym} tone="mist">
                    {sym}
                  </Badge>
                ))}
              </div>
            )}

            <div className={styles.codeWrap}>
              {loadingFile ? (
                <div className={styles.placeholder}>Loading file preview...</div>
              ) : (
                <table className={styles.codeTable}>
                  <tbody>
                    {codeLines.map((line, i) => (
                      <tr key={i}>
                        <td className={styles.lineNum}>{i + 1}</td>
                        <td className={styles.lineCode}>{line || " "}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        ) : (
          <div className={styles.placeholder}>
            Select a file from the explorer to inspect source code and extracted symbols.
          </div>
        )}
      </div>
    </div>
  );
}
