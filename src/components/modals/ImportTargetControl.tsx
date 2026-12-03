import { useId } from 'react';
import type { Messages } from '../../i18n/types';
import type { FusionMode } from '../../utils/fuseWraps';

interface ImportTargetControlProps {
  value: FusionMode;
  onChange: (mode: FusionMode) => void;
  messages: Messages;
  slideCount: number;
  hashWarning?: boolean;
  droppedCount?: number;
}

export function ImportTargetControl({
  value,
  onChange,
  messages,
  slideCount,
  hashWarning = false,
  droppedCount = 0,
}: ImportTargetControlProps) {
  const id = useId();
  const budgetText = messages.slideBudget.replace('{count}', String(slideCount));
  const droppedText = messages.droppedSlides.replace('{count}', String(droppedCount));

  const options: Array<{ value: FusionMode; label: string }> = [
    { value: 'replace', label: messages.replace },
    { value: 'smart-merge', label: messages.smartMerge },
    { value: 'append', label: messages.append },
  ];

  return (
    <fieldset className="min-w-0 space-y-2 rounded-xl border border-white/10 bg-black/25 p-3">
      <legend className="text-xs font-semibold text-zinc-300">{messages.importTarget}</legend>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <output
          aria-live="polite"
          className="rounded-md border border-white/15 px-2 py-1 text-[11px] font-semibold tabular-nums text-zinc-200"
        >
          {budgetText}
        </output>
      </div>
      <div className="grid gap-1.5">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2 text-xs text-zinc-300 transition hover:bg-white/5 active:bg-white/10"
          >
            <input
              type="radio"
              name={`import-target-${id}`}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="h-4 w-4 shrink-0 cursor-pointer accent-lime-300"
            />
            <span className="min-w-0 break-words">{option.label}</span>
          </label>
        ))}
      </div>
      {droppedCount > 0 && (
        <p role="status" className="text-[11px] leading-relaxed text-amber-200">
          {droppedText}
        </p>
      )}
      {hashWarning && (
        <p role="status" className="text-[11px] leading-relaxed text-amber-200">
          {messages.hashCapWarning}
        </p>
      )}
    </fieldset>
  );
}
