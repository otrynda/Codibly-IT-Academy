import type { CSSProperties, ReactNode } from "react";

type SkeletonProps = {
  width?: CSSProperties["width"];
  height?: CSSProperties["height"];
  shape?: "line" | "block" | "circle";
  className?: string;
};

export function Skeleton({ width, height, shape = "line", className }: SkeletonProps) {
  const classes = ["skeleton", `skeleton-${shape}`, className].filter(Boolean).join(" ");
  return <span className={classes} style={{ width, height }} aria-hidden="true" />;
}

type LoadingProps = {
  label: string;
  showLabel?: boolean;
  className?: string;
  children: ReactNode;
};

export function Loading({ label, showLabel = false, className, children }: LoadingProps) {
  return (
    <div className={className} role="status">
      <p className={showLabel ? "loading" : "sr-only"}>{label}</p>
      {children}
    </div>
  );
}
