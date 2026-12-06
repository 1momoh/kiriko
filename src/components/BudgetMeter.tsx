import type { BudgetMeterView } from "../game/budget";

interface BudgetMeterProps {
  meter: BudgetMeterView;
  compact?: boolean;
}

export function BudgetMeter({ meter, compact = false }: BudgetMeterProps) {
  return (
    <div
      className={`budget-meter budget-meter--${meter.tone} ${compact ? "budget-meter--compact" : ""}`}
      role={meter.tone === "blocked" ? "alert" : "status"}
      aria-live="polite"
    >
      <span className="budget-meter__text">{meter.text}</span>
      <span className="budget-meter__track" aria-hidden="true">
        <span
          className="budget-meter__fill"
          style={{ width: `${Math.round(meter.percent)}%` }}
        />
      </span>
    </div>
  );
}
