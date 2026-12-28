import { spawn, spawnSync } from "child_process";
import type { DockerRunOptions, DockerRunResult } from "./test-execution.types";

const DEFAULT_TIMEOUT_MS = 60_000;
const DEFAULT_IMAGE = process.env.SANDBOX_DOCKER_IMAGE || "node:20-alpine";

export class DockerRunnerService {
  private readonly cancelledContainers = new Set<string>();

  public isDockerAvailable(): boolean {
    const check = spawnSync("docker", ["info", "--format", "{{.ServerVersion}}"], {
      stdio: "pipe",
      timeout: 4000,
    });
    return check.status === 0;
  }

  public getRunnerCommand(framework: string, testFilePaths: string[]): string[] {
    const safeFiles = testFilePaths.filter((p) => /^[a-zA-Z0-9_./-]+$/.test(p));
    switch (framework.toLowerCase()) {
      case "vitest":
        return ["npx", "--no-install", "vitest", "run", ...safeFiles];
      case "jest":
        return ["npx", "--no-install", "jest", "--runInBand", ...safeFiles];
      case "mocha":
        return ["npx", "--no-install", "mocha", ...safeFiles];
      default:
        return ["node", "--test", ...safeFiles];
    }
  }

  public async cancelExecution(containerName: string): Promise<void> {
    this.cancelledContainers.add(containerName);
    spawnSync("docker", ["rm", "-f", containerName], {
      stdio: "pipe",
      timeout: 5000,
    });
  }

  public async runInContainer(options: DockerRunOptions): Promise<DockerRunResult> {
    const startedMs = Date.now();

    if (!this.isDockerAvailable()) {
      return {
        exitCode: 1,
        stdout: "",
        stderr:
          "Docker daemon is not running or not installed. Isolated container execution is required; host execution is disabled for security.",
        timedOut: false,
        cancelled: false,
        durationMs: Date.now() - startedMs,
        dockerUnavailable: true,
      };
    }

    const timeoutMs = Math.min(options.timeoutMs ?? DEFAULT_TIMEOUT_MS, 120_000);
    const runnerCmd = this.getRunnerCommand(options.framework, options.testFilePaths);

    const dockerArgs = [
      "run",
      "--rm",
      "--name",
      options.containerName,
      "--network=none",
      "--cpus=1",
      "--memory=512m",
      "--pids-limit=64",
      "--security-opt=no-new-privileges",
      "--user=1000:1000",
      "-v",
      `${options.workspaceDir}:/workspace:rw`,
      "-w",
      "/workspace",
      DEFAULT_IMAGE,
      ...runnerCmd,
    ];

    return new Promise<DockerRunResult>((resolve) => {
      let stdout = "";
      let stderr = "";
      let timedOut = false;

      const child = spawn("docker", dockerArgs, {
        stdio: ["ignore", "pipe", "pipe"],
        env: { PATH: process.env.PATH ?? "" },
      });

      const timer = setTimeout(() => {
        timedOut = true;
        spawnSync("docker", ["rm", "-f", options.containerName], {
          stdio: "pipe",
          timeout: 5000,
        });
      }, timeoutMs);

      child.stdout?.on("data", (chunk: Buffer) => {
        if (stdout.length < 64_000) stdout += chunk.toString("utf8");
      });

      child.stderr?.on("data", (chunk: Buffer) => {
        if (stderr.length < 64_000) stderr += chunk.toString("utf8");
      });

      child.on("close", (code) => {
        clearTimeout(timer);
        const cancelled = this.cancelledContainers.delete(options.containerName);
        resolve({
          exitCode: code,
          stdout,
          stderr,
          timedOut,
          cancelled,
          durationMs: Date.now() - startedMs,
        });
      });

      child.on("error", (err) => {
        clearTimeout(timer);
        this.cancelledContainers.delete(options.containerName);
        resolve({
          exitCode: 1,
          stdout,
          stderr: err.message,
          timedOut: false,
          cancelled: false,
          durationMs: Date.now() - startedMs,
        });
      });
    });
  }
}

export const dockerRunnerService = new DockerRunnerService();
