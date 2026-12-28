import fs from "fs/promises";
import os from "os";
import path from "path";
import { validateSafeRepoPath } from "../utils/patch-validator";

export class SandboxService {
  public async prepareWorkspace(params: {
    executionId: string;
    repoFiles: Array<{ path: string; content: string }>;
    fixChanges: Array<{ filePath: string; changeType: string; proposedCode: string }>;
    testFiles: Array<{ filePath: string; code: string }>;
  }): Promise<string> {
    const safeId = params.executionId.replace(/[^a-zA-Z0-9_-]/g, "");
    const workspaceDir = path.join(os.tmpdir(), `repomate-sandbox-${safeId}`);
    await fs.mkdir(workspaceDir, { recursive: true });

    const writeSafeFile = async (relPath: string, content: string): Promise<void> => {
      const check = validateSafeRepoPath(relPath);
      if (!check.valid) {
        throw new Error(`Unsafe sandbox path "${relPath}": ${check.errors.join(", ")}`);
      }
      const target = path.resolve(workspaceDir, check.normalizedPath);
      if (!target.startsWith(workspaceDir)) {
        throw new Error(`Resolved path escaped sandbox root: ${relPath}`);
      }
      await fs.mkdir(path.dirname(target), { recursive: true });
      await fs.writeFile(target, content, "utf8");
    };

    for (const file of params.repoFiles) {
      await writeSafeFile(file.path, file.content);
    }

    for (const change of params.fixChanges) {
      if (change.changeType === "deleted") {
        const check = validateSafeRepoPath(change.filePath);
        if (check.valid) {
          const target = path.resolve(workspaceDir, check.normalizedPath);
          await fs.rm(target, { force: true });
        }
      } else {
        await writeSafeFile(change.filePath, change.proposedCode);
      }
    }

    for (const testFile of params.testFiles) {
      await writeSafeFile(testFile.filePath, testFile.code);
    }

    return workspaceDir;
  }

  public async cleanupWorkspace(workspaceDir: string): Promise<void> {
    if (!workspaceDir) return;
    await fs.rm(workspaceDir, { recursive: true, force: true }).catch(() => undefined);
  }
}

export const sandboxService = new SandboxService();
