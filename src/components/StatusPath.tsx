import React from 'react';
import { Check } from 'lucide-react';

interface StatusPathProps<T extends string> {
  stages: T[];
  currentStage: T;
  lostStage?: T;
  wonStage?: T;
  onSelectStage: (stage: T) => void;
  disabled?: boolean;
}

export function StatusPath<T extends string>({
  stages,
  currentStage,
  lostStage,
  wonStage,
  onSelectStage,
  disabled = false,
}: StatusPathProps<T>) {
  const currentIdx = stages.indexOf(currentStage);
  const isCurrentLost = lostStage ? currentStage === lostStage : false;
  const isCurrentWon = wonStage ? currentStage === wonStage : false;

  return (
    <div className="w-full overflow-x-auto pb-1">
      <div className="flex items-center gap-1 min-w-max">
        {stages.map((stage, idx) => {
          const isCurrent = stage === currentStage;
          const isLost = lostStage ? stage === lostStage : false;
          const isWon = wonStage ? stage === wonStage : false;
          const isCompleted =
            !isCurrentLost &&
            !isLost &&
            (isCurrentWon ? true : currentIdx > idx);

          let styleClasses =
            'bg-[#E8F1FF] text-[#0A2540] hover:bg-blue-200/70 border border-blue-100';

          if (isCurrent) {
            if (isLost) {
              styleClasses = 'bg-red-600 text-white border border-red-600 shadow-xs';
            } else if (isWon) {
              styleClasses = 'bg-emerald-600 text-white border border-emerald-600 shadow-xs';
            } else {
              styleClasses = 'bg-[#0B5FFF] text-white border border-[#0B5FFF] shadow-xs';
            }
          } else if (isCompleted) {
            styleClasses =
              'bg-[#0A2540] text-white border border-[#0A2540] hover:bg-[#14375C]';
          }

          return (
            <button
              key={stage}
              type="button"
              disabled={disabled}
              onClick={() => onSelectStage(stage)}
              className={`relative inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${styleClasses}`}
              title={`Set status to ${stage}`}
            >
              {isCompleted && !isCurrent && <Check className="w-3.5 h-3.5 shrink-0" />}
              <span>{stage}</span>
              {idx < stages.length - 1 && (
                <span className="sr-only">&gt;</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
