"use client";

import Skeleton, { SkeletonTheme } from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";

const styles = {
  cardGrid: "grid grid-cols-3 gap-4 max-[641px]:grid-cols-1",
  card: "flex min-h-[130px] flex-col justify-between rounded-2xl bg-white p-5 ring-1 ring-tixora-surface/5 max-[641px]:min-h-[110px]",
  cardTop: "flex items-center justify-between gap-3",
  cardLabel: "min-w-0 flex-1",

  panel:
    "mt-5 overflow-hidden rounded-2xl bg-white ring-1 ring-tixora-surface/5",
  panelHeading: "border-b border-tixora-surface/5 px-5 py-4",
  row: "flex min-h-[76px] items-center gap-4 border-b border-tixora-surface/5 px-5 last:border-b-0",
  rowText: "min-w-0 flex-1",
  rowStatus: "shrink-0 max-[641px]:hidden",
};

function Loading({ children }) {
  return (
    <SkeletonTheme baseColor="#eef0ec" highlightColor="#f9faf8" duration={1.4}>
      <div role="status" aria-busy="true">
        <span className="sr-only">Loading…</span>
        <div aria-hidden="true">{children}</div>
      </div>
    </SkeletonTheme>
  );
}

export function CardSkeleton({ count = 3, className = "" }) {
  return (
    <Loading>
      <div className={className || styles.cardGrid}>
        {Array.from({ length: count }, (_, index) => (
          <div className={styles.card} key={index}>
            <div className={styles.cardTop}>
              <div className={styles.cardLabel}>
                <Skeleton width="55%" height={10} />
              </div>
              <Skeleton width={32} height={32} borderRadius={10} />
            </div>
            <div>
              <Skeleton width="58%" height={26} />
              <Skeleton width="72%" height={9} />
            </div>
          </div>
        ))}
      </div>
    </Loading>
  );
}

export function RowSkeleton({ count = 5 }) {
  return (
    <Loading>
      <div className={styles.panel}>
        <div className={styles.panelHeading}>
          <Skeleton width={140} height={16} />
          <div>
            <Skeleton width="min(220px, 70%)" height={10} />
          </div>
        </div>
        {Array.from({ length: count }, (_, index) => (
          <div className={styles.row} key={index}>
            <Skeleton width={44} height={44} borderRadius={12} />
            <div className={styles.rowText}>
              <Skeleton width="42%" height={12} />
              <Skeleton width="68%" height={9} />
            </div>
            <div className={styles.rowStatus}>
              <Skeleton width={70} height={24} borderRadius={999} />
            </div>
          </div>
        ))}
      </div>
    </Loading>
  );
}
