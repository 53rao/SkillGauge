import React from "react";

// Flat item shape derived from Target for the WeekStrip
export interface WeekItem {
  itemId: string;
  scheduledDate: string; // ISO date
  status: "open" | "verified";
}

export interface WeekStripProps {
  items: WeekItem[];
  activeDayFilter: string | null;
  onSelectDay: (dayIso: string | null) => void;
}

function formatIsoDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function WeekStrip({ items, activeDayFilter, onSelectDay }: WeekStripProps) {
  const todayIso = formatIsoDate(new Date());

  // Generate 7 days starting from today
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const iso = formatIsoDate(d);
    const dayLabel = d.toLocaleDateString("en-US", { weekday: "short" });
    const dateNum = d.getDate();
    const isToday = i === 0;

    // Count open items. For "today" column also count overdue open items.
    const count = items.filter((item) => {
      if (item.status !== "open") return false;
      const itemDate = (item.scheduledDate || "").slice(0, 10);
      if (!itemDate) return false;
      if (isToday) return itemDate === iso || itemDate < iso;
      return itemDate === iso;
    }).length;

    return { iso, dayLabel, dateNum, isToday, count };
  });

  return (
    <div className="w-full my-6">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-space font-bold text-sm text-text-primary uppercase tracking-wider flex items-center gap-2">
          Study Calendar
          <span className="font-mono text-xs font-normal text-text-muted lowercase">
            (7-day open skills forecast)
          </span>
        </h3>
        {activeDayFilter && (
          <button
            type="button"
            onClick={() => onSelectDay(null)}
            className="text-xs font-mono text-text-muted hover:text-text-primary flex items-center gap-1 transition-colors cursor-pointer"
          >
            <span>Reset filter</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-7 gap-2 sm:gap-3 overflow-x-auto pb-2">
        {days.map((day) => {
          const isActive = activeDayFilter === day.iso;
          return (
            <div
              key={day.iso}
              onClick={() => onSelectDay(isActive ? null : day.iso)}
              className={`flex flex-col items-center justify-between p-2.5 sm:p-3 rounded-xl transition-all cursor-pointer select-none border min-w-[56px] sm:min-w-0 ${
                isActive
                  ? "bg-verified/20 border-2 border-verified shadow-[0_0_15px_rgba(74,222,128,0.25)] scale-[1.03]"
                  : day.isToday
                  ? "bg-surface/80 hover:bg-surface border-2 border-verified shadow-[0_0_10px_rgba(74,222,128,0.15)]"
                  : "bg-surface/50 hover:bg-surface border-border/80 hover:border-border"
              }`}
            >
              <div className="flex flex-col items-center">
                {day.isToday ? (
                  <span className="font-mono text-[9px] uppercase tracking-tighter px-1.5 py-0.2 rounded bg-verified text-graphite font-bold mb-1">
                    Today
                  </span>
                ) : (
                  <span className="font-space text-xs font-semibold uppercase tracking-wider text-text-muted mb-1">
                    {day.dayLabel}
                  </span>
                )}
                <span
                  className={`font-mono text-lg sm:text-xl font-bold ${
                    isActive ? "text-verified" : "text-text-primary"
                  }`}
                >
                  {day.dateNum}
                </span>
              </div>

              <div className="mt-2 w-full flex justify-center">
                <span
                  className={`font-mono text-[10px] sm:text-[11px] px-2 py-0.5 rounded-full font-medium whitespace-nowrap ${
                    day.count > 0
                      ? day.isToday
                        ? "bg-pending/20 text-pending border border-pending/30"
                        : "bg-verified/20 text-verified border border-verified/30"
                      : "bg-border/60 text-text-muted"
                  }`}
                >
                  {day.count} open
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default WeekStrip;
