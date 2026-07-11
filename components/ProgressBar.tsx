import React from "react";

export interface GaugeProps {
  verified: number;
  total: number;
  size?: "sm" | "md" | "lg";
  showPercentage?: boolean;
  className?: string;
}

export function Gauge({
  verified,
  total,
  size = "md",
  showPercentage = true,
  className = "",
}: GaugeProps) {
  const percentage = total > 0 ? Math.round((verified / total) * 100) : 0;
  
  // Dimensions and sizing
  const dimensions = {
    sm: { width: 44, height: 44, strokeWidth: 5, fontSize: "text-xs" },
    md: { width: 68, height: 68, strokeWidth: 6.5, fontSize: "text-sm" },
    lg: { width: 96, height: 96, strokeWidth: 8, fontSize: "text-lg" },
  }[size];

  const radius = (100 - dimensions.strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  // We use a 270-degree arc for an instrument/gauge panel aesthetic
  const arcLength = circumference * 0.75;
  const progressLength = total > 0 ? (Math.min(verified, total) / total) * arcLength : 0;

  return (
    <div
      className={`relative inline-flex flex-col items-center justify-center ${className}`}
      style={{ width: dimensions.width, height: dimensions.height }}
      role="progressbar"
      aria-valuenow={verified}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-label={`Readiness gauge: ${verified} verified of ${total} total items (${percentage}%)`}
    >
      <svg
        viewBox="0 0 100 100"
        className="w-full h-full transform -rotate-[225deg]"
      >
        {/* Background track (border color #2A2F38) */}
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="var(--color-border, #2A2F38)"
          strokeWidth={dimensions.strokeWidth}
          strokeDasharray={`${arcLength} ${circumference}`}
          strokeLinecap="round"
        />
        
        {/* Progress arc (verified #4ADE80 if completed or >0, pending #E8A33D if low/in progress) */}
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={
            percentage === 100 && total > 0
              ? "var(--color-verified, #4ADE80)"
              : percentage > 0
              ? "var(--color-verified, #4ADE80)"
              : "var(--color-pending, #E8A33D)"
          }
          strokeWidth={dimensions.strokeWidth}
          strokeDasharray={`${progressLength} ${circumference}`}
          strokeLinecap="round"
          className="transition-all duration-700 ease-out motion-reduce:transition-none"
        />
      </svg>

      {/* Center percentage indicator (IBM Plex Mono font-mono) */}
      {showPercentage && (
        <div className="absolute inset-0 flex items-center justify-center pt-1">
          <span className={`font-mono font-semibold tracking-tighter text-text-primary ${dimensions.fontSize}`}>
            {percentage}%
          </span>
        </div>
      )}
    </div>
  );
}

export default Gauge;
