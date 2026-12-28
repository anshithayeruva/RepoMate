import type { Request, Response } from "express";
import { generateTestsBodySchema } from "@repomate/shared";
import { testGenerationService } from "./test-generation.service";

export class TestGenerationController {
  public async listTests(req: Request, res: Response): Promise<void> {
    const fixId = req.params.fixId
      ? String(req.params.fixId)
      : String(req.query.fixId ?? "");
    const tests = await testGenerationService.listTestsByFixId(fixId);
    res.json(tests);
  }

  public async getTestById(req: Request, res: Response): Promise<void> {
    const testId = String(req.params.testId);
    const testItem = await testGenerationService.getTestById(testId);
    res.json(testItem);
  }

  public async generateTests(req: Request, res: Response): Promise<void> {
    const fixId = req.params.fixId
      ? String(req.params.fixId)
      : generateTestsBodySchema.parse(req.body).fixId ?? "";
    const tests = await testGenerationService.generateTestsForFix(fixId);
    res.status(201).json(tests);
  }

  public async approveTest(req: Request, res: Response): Promise<void> {
    const testId = String(req.params.testId);
    const updated = await testGenerationService.approveTest(testId);
    res.json(updated);
  }

  public async listSuites(req: Request, res: Response): Promise<void> {
    const repositoryId = String(req.query.repositoryId ?? "");
    const suites = await testGenerationService.listTestSuites(repositoryId);
    res.json(suites);
  }
}

export const testGenerationController = new TestGenerationController();
