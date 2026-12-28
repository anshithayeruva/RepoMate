import { Router } from "express";
import { asyncHandler } from "../../../utils/async-handler";
import { testGenerationController } from "./test-generation.controller";

export const testGenerationRouter = Router();

// Frontend-aligned routes
testGenerationRouter.get(
  "/tests",
  asyncHandler((req, res) => testGenerationController.listTests(req, res))
);
testGenerationRouter.post(
  "/tests/generate",
  asyncHandler((req, res) => testGenerationController.generateTests(req, res))
);
testGenerationRouter.get(
  "/suites",
  asyncHandler((req, res) => testGenerationController.listSuites(req, res))
);

// Section 8 REST contract routes
testGenerationRouter.post(
  "/fixes/:fixId/generate-tests",
  asyncHandler((req, res) => testGenerationController.generateTests(req, res))
);
testGenerationRouter.get(
  "/fixes/:fixId/tests",
  asyncHandler((req, res) => testGenerationController.listTests(req, res))
);
testGenerationRouter.get(
  "/tests/:testId",
  asyncHandler((req, res) => testGenerationController.getTestById(req, res))
);
testGenerationRouter.post(
  "/tests/:testId/approve",
  asyncHandler((req, res) => testGenerationController.approveTest(req, res))
);
