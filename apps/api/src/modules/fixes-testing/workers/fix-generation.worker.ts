import { fixService } from "../fix-generation/fix.service";

export class FixGenerationWorker {
  public async enqueueFixGeneration(investigationId: string) {
    return fixService.generateFixForInvestigation(investigationId);
  }
}

export const fixGenerationWorker = new FixGenerationWorker();
