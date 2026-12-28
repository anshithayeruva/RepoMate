import { prisma } from "@repomate/database";
import { createApp } from "./app";
import { env } from "./config/env";
import { logger } from "./utils/logger";

const app = createApp();

const server = app.listen(env.PORT, () => {
  logger.info(`RepoMate API listening on http://localhost:${env.PORT}/api`, {
    nodeEnv: env.NODE_ENV,
  });
});

async function shutdown(signal: string): Promise<void> {
  logger.info(`Received ${signal}; shutting down gracefully...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
