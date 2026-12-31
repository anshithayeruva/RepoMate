import React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { OrbitalLoader } from "@/components/ui/OrbitalLoader";
import styles from "./StateFeedback.module.css";

export function LoadingState({ message = "Loading..." }: { message?: string }) {
  return <OrbitalLoader message={message} />;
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
