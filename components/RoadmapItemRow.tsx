import React from "react";

// Flat item shape derived from Target+Role for rendering a single roadmap row
export interface RoadmapRowItem {
  itemId: string;
  skillName: string;
  scheduledDate: string; // ISO date
  status: "open" | "verified";
}

export interface RoadmapItemRowProps {
  item: RoadmapRowItem;
  roleId: string;
  company: string;
  role: string;
  onOpenQuiz: (item: RoadmapRowItem, roleId: string) => void;
}

function formatIsoDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function RoadmapItemRow({ item, roleId, onOpenQuiz }: RoadmapItemRowProps) {
  const isVerified = item.status === "verified";
  const itemDateIso = (item.scheduledDate || "").slice(0, 10);
  const todayIso = formatIsoDate(new Date());

  const isToday = itemDateIso === todayIso;
  const isBeforeToday = Boolean(itemDateIso) && itemDateIso < todayIso;
  const isOverdue = isBeforeToday && !isVerified;

  let dateLabel = "";
  if (isToday) {
    dateLabel = "Today";
  } else if (isOverdue) {
    dateLabel = "Overdue";
  } else if (itemDateIso) {
    const [year, month, day] = itemDateIso.split("-").map(Number);
    if (!isNaN(year) && !isNaN(month) && !isNaN(day)) {
      dateLabel = new Date(year, month - 1, day).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
    } else {
      dateLabel = itemDateIso;
    }
  }

  return (
    <div
      onClick={() => onOpenQuiz(item, roleId)}
      className={`group flex items-center justify-between p-3.5 rounded-lg transition-all border cursor-pointer select-none ${
        isVerified
          ? "bg-surface/40 hover:bg-surface/70 border-border/60 hover:border-verified/40"
          : "bg-surface/70 hover:bg-surface border-border/80 hover:border-pending/40 shadow-sm"
      }`}
    >
      <div className="flex items-center gap-3 pr-4 min-w-0 flex-1">
        {/* Status indicator dot */}
        <span
          className={`flex-shrink-0 w-2.5 h-2.5 rounded-full ${
            isVerified
              ? "bg-verified shadow-[0_0_8px_rgba(74,222,128,0.5)]"
              : "bg-pending shadow-[0_0_8px_rgba(232,163,61,0.5)]"
          }`}
        />
        <span
          className={`font-inter text-sm sm:text-base transition-colors truncate ${
            isVerified
              ? "text-text-muted line-through group-hover:text-text-primary"
              : "font-medium text-text-primary group-hover:text-white"
          }`}
        >
          {item.skillName}
        </span>
      </div>

      {/* Right side: date label + status pill */}
      <div className="flex items-center gap-3 flex-shrink-0">
        {dateLabel && (
          <span
            className={`font-mono text-xs ${
              isOverdue ? "text-pending font-semibold" : "text-text-muted"
            }`}
          >
            {dateLabel}
          </span>
        )}

        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono font-medium transition-transform group-hover:scale-105 ${
            isVerified
              ? "bg-verified/15 text-verified border border-verified/30"
              : "bg-pending/15 text-pending border border-pending/30"
          }`}
        >
          {isVerified ? (
            <>
              <svg className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
                <path
                  fillRule="evenodd"
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </svg>
              Verified
            </>
          ) : (
            <>
              <svg className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                  clipRule="evenodd"
                />
              </svg>
              Open Quiz
            </>
          )}
        </span>
      </div>
    </div>
  );
}

export default RoadmapItemRow;
