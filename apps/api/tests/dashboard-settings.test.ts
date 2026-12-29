import assert from "node:assert/strict";
import test from "node:test";
import { updateWorkspaceSettingsSchema } from "@repomate/shared";

test("updateWorkspaceSettingsSchema validates valid settings and rejects invalid sandbox limits", () => {
  const valid = updateWorkspaceSettingsSchema.safeParse({
    workspaceName: "RepoMate Team",
    defaultBranch: "main",
    aiProvider: "gemini",
    sandboxTimeoutSec: 90,
    requireFixApproval: true,
  });
  assert.equal(valid.success, true);

  const invalid = updateWorkspaceSettingsSchema.safeParse({
    aiProvider: "invalid-provider",
    sandboxTimeoutSec: 5,
  });
  assert.equal(invalid.success, false);
});
