import { Router } from "express";
import { asyncHandler } from "../../utils/async-handler";
import { getUserById, loginUser, registerUser, verifyToken } from "./auth.service";

export const authRouter = Router();

authRouter.post(
  "/register",
  asyncHandler(async (req, res) => {
    const { name, email, password } = req.body ?? {};
    if (!name || !email || !password || String(password).length < 6) {
      res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Name, email, and a password of at least 6 characters are required.",
        },
      });
      return;
    }

    try {
      const result = await registerUser({ name, email, password });
      res.status(201).json(result);
    } catch (err: unknown) {
      const e = err as { status?: number; code?: string; message?: string };
      res.status(e.status ?? 500).json({
        error: { code: e.code ?? "INTERNAL_ERROR", message: e.message ?? "Registration failed" },
      });
    }
  })
);

authRouter.post(
  "/login",
  asyncHandler(async (req, res) => {
    const { email, password } = req.body ?? {};
    if (!email || !password) {
      res.status(400).json({
        error: { code: "VALIDATION_ERROR", message: "Email and password are required." },
      });
      return;
    }

    try {
      const result = await loginUser({ email, password });
      res.json(result);
    } catch (err: unknown) {
      const e = err as { status?: number; code?: string; message?: string };
      res.status(e.status ?? 500).json({
        error: { code: e.code ?? "INTERNAL_ERROR", message: e.message ?? "Login failed" },
      });
    }
  })
);

authRouter.get(
  "/me",
  asyncHandler(async (req, res) => {
    const authHeader = req.headers.authorization ?? "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    const payload = token ? verifyToken(token) : null;

    if (!payload) {
      res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid authorization token." },
      });
      return;
    }

    const user = await getUserById(payload.sub);
    if (!user) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "User not found." } });
      return;
    }

    res.json({ user });
  })
);
