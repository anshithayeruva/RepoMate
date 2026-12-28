import { Router } from "express";
import { asyncHandler } from "../../../utils/async-handler";
import { issueController } from "./issue.controller";

export const issueRouter = Router();

issueRouter.get("/issues", asyncHandler((req, res) => issueController.listIssues(req, res)));
issueRouter.get("/issues/:issueId", asyncHandler((req, res) => issueController.getIssueById(req, res)));
issueRouter.post("/issues/sync", asyncHandler((req, res) => issueController.syncIssues(req, res)));

issueRouter.get(
  "/repositories/:repositoryId/issues",
  asyncHandler((req, res) => issueController.listIssues(req, res))
);
issueRouter.get(
  "/repositories/:repositoryId/issues/:issueNumber",
  asyncHandler((req, res) => issueController.getIssueByNumber(req, res))
);
issueRouter.get(
  "/repositories/:repositoryId/issues/:issueNumber/comments",
  asyncHandler((req, res) => issueController.getIssueComments(req, res))
);
issueRouter.post(
  "/repositories/:repositoryId/issues/sync",
  asyncHandler((req, res) => issueController.syncIssues(req, res))
);
