import { EventEmitter } from "events";
import type { Workflow } from "@repomate/shared";

export class WorkflowEventService {
  private readonly emitter = new EventEmitter();

  constructor() {
    this.emitter.setMaxListeners(200);
  }

  public emitWorkflowUpdate(workflow: Workflow): void {
    this.emitter.emit(`workflow:${workflow.id}`, workflow);
    this.emitter.emit("orchestrator:all", workflow);
  }

  public subscribeToWorkflow(
    workflowId: string,
    listener: (workflow: Workflow) => void
  ): () => void {
    const channel = `workflow:${workflowId}`;
    this.emitter.on(channel, listener);
    return () => {
      this.emitter.off(channel, listener);
    };
  }

  public subscribeToAllWorkflows(listener: (workflow: Workflow) => void): () => void {
    this.emitter.on("orchestrator:all", listener);
    return () => {
      this.emitter.off("orchestrator:all", listener);
    };
  }
}

export const workflowEventService = new WorkflowEventService();
