import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import styles from "./ModulePlaceholder.module.css";

export interface ModulePlaceholderProps {
  moduleLabel: string;
  title: string;
  description: string;
  icon: React.ReactNode;
}

export function ModulePlaceholder({
  moduleLabel,
  title,
  description,
  icon,
}: ModulePlaceholderProps) {
  return (
    <div className={styles.card}>
      <div className={styles.iconWrap}>{icon}</div>
      <Badge tone="neutral">{moduleLabel} · Not Yet Implemented</Badge>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.description}>{description}</p>
      <div className={styles.actions}>
        <Link href="/repositories">
          <Button variant="primary">
            <ArrowLeft size={15} />
            Go to Repositories
          </Button>
        </Link>
      </div>
    </div>
  );
}
