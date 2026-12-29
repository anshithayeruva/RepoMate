import React from "react";
import { AlertCircle, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import styles from "./StateFeedback.module.css";

export function LoadingState({ message = "Loading..." }: { message?: string }) {
  return (
    <div className={styles.container} role="status" aria-live="polite">
      <Loader2 size={16} className="spin" color="var(--accent-secondary)" />
      <span>{message}</span>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className={styles.errorBox} role="alert">
      <div className={styles.errorLeft}>
        <AlertCircle size={16} style={{ flexShrink: 0 }} />
        <span>{message}</span>
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          <RefreshCw size={13} />
          Retry
        </Button>
      )}
    </div>
  );
}
