import type { Slide } from '../../schema/wrap.schema';

interface SlideFormEditorProps {
  slide: Slide;
  durationLabel: string;
  onChange: (next: Slide) => void;
}

const inputCls =
  'min-h-10 w-full rounded-xl border border-white/10 bg-black/50 px-3 text-xs text-zinc-200 outline-none focus:border-lime-300/60 sm:min-h-8';
const labelCls = 'block text-[11px] font-medium text-zinc-400';

export function SlideFormEditor({ slide, durationLabel, onChange }: SlideFormEditorProps) {
  const clampedDuration = Math.min(15000, Math.max(1500, slide.durationMs));

  return (
    <div className="space-y-3 rounded-2xl border border-white/10 bg-black/30 p-3.5">
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-medium text-zinc-400">{durationLabel}</span>
          <span className="font-mono font-bold text-lime-300">
            {(clampedDuration / 1000).toFixed(1)}s
          </span>
        </div>
        <input
          type="range"
          min={1500}
          max={15000}
          step={500}
          value={clampedDuration}
          onChange={(e) => onChange({ ...slide, durationMs: Number(e.target.value) })}
          className="h-2 w-full cursor-pointer accent-lime-300"
        />
      </div>

      <div className="space-y-1">
        <label className={labelCls}>Kicker</label>
        <input
          type="text"
          maxLength={80}
          value={slide.kicker ?? ''}
          onChange={(e) => onChange({ ...slide, kicker: e.target.value || undefined })}
          className={inputCls}
        />
      </div>

      {slide.type === 'hero' && (
        <>
          <div className="space-y-1">
            <label className={labelCls}>Badge</label>
            <input
              type="text"
              maxLength={80}
              value={slide.badge}
              onChange={(e) => onChange({ ...slide, badge: e.target.value || ' ' })}
              className={inputCls}
            />
          </div>
          <div className="space-y-1">
            <label className={labelCls}>Title</label>
            <input
              type="text"
              maxLength={160}
              value={slide.title}
              onChange={(e) => onChange({ ...slide, title: e.target.value || ' ' })}
              className={inputCls}
            />
          </div>
          <div className="space-y-1">
            <label className={labelCls}>Subtitle</label>
            <textarea
              rows={2}
              maxLength={400}
              value={slide.subtitle}
              onChange={(e) => onChange({ ...slide, subtitle: e.target.value || ' ' })}
              className="w-full rounded-xl border border-white/10 bg-black/50 p-2.5 text-xs text-zinc-200 outline-none focus:border-lime-300/60"
            />
          </div>
        </>
      )}

      {slide.type === 'big-stat' && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className={labelCls}>Value</label>
              <input
                type="number"
                value={slide.value}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (Number.isFinite(val)) onChange({ ...slide, value: val });
                }}
                className={inputCls}
              />
            </div>
            <div className="space-y-1">
              <label className={labelCls}>Unit</label>
              <input
                type="text"
                maxLength={40}
                value={slide.unit}
                onChange={(e) => onChange({ ...slide, unit: e.target.value || ' ' })}
                className={inputCls}
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className={labelCls}>Label</label>
            <input
              type="text"
              maxLength={160}
              value={slide.label}
              onChange={(e) => onChange({ ...slide, label: e.target.value || ' ' })}
              className={inputCls}
            />
          </div>
          <div className="space-y-1">
            <label className={labelCls}>Comparison</label>
            <input
              type="text"
              maxLength={400}
              value={slide.comparison ?? ''}
              onChange={(e) => onChange({ ...slide, comparison: e.target.value || undefined })}
              className={inputCls}
            />
          </div>
        </>
      )}

      {slide.type === 'comparison' && (
        <>
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2 space-y-1">
              <label className={labelCls}>Title</label>
              <input
                type="text"
                maxLength={160}
                value={slide.title}
                onChange={(e) => onChange({ ...slide, title: e.target.value || ' ' })}
                className={inputCls}
              />
            </div>
            <div className="space-y-1">
              <label className={labelCls}>Delta</label>
              <input
                type="text"
                maxLength={40}
                value={slide.deltaLabel}
                onChange={(e) => onChange({ ...slide, deltaLabel: e.target.value || ' ' })}
                className={inputCls}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              maxLength={60}
              value={slide.beforeLabel}
              onChange={(e) => onChange({ ...slide, beforeLabel: e.target.value || ' ' })}
              className={inputCls}
            />
            <input
              type="text"
              maxLength={40}
              value={slide.beforeValue}
              onChange={(e) => onChange({ ...slide, beforeValue: e.target.value || ' ' })}
              className={inputCls}
            />
            <input
              type="number"
              min={0}
              max={100}
              value={slide.beforePercent}
              onChange={(e) =>
                onChange({
                  ...slide,
                  beforePercent: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                })
              }
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              maxLength={60}
              value={slide.afterLabel}
              onChange={(e) => onChange({ ...slide, afterLabel: e.target.value || ' ' })}
              className={inputCls}
            />
            <input
              type="text"
              maxLength={40}
              value={slide.afterValue}
              onChange={(e) => onChange({ ...slide, afterValue: e.target.value || ' ' })}
              className={inputCls}
            />
            <input
              type="number"
              min={0}
              max={100}
              value={slide.afterPercent}
              onChange={(e) =>
                onChange({
                  ...slide,
                  afterPercent: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                })
              }
              className={inputCls}
            />
          </div>
        </>
      )}

      {slide.type === 'top-list' && (
        <>
          <div className="space-y-1">
            <label className={labelCls}>Title</label>
            <input
              type="text"
              maxLength={160}
              value={slide.title}
              onChange={(e) => onChange({ ...slide, title: e.target.value || ' ' })}
              className={inputCls}
            />
          </div>
          <div className="space-y-1.5">
            {slide.items.map((item, idx) => (
              <div key={item.rank} className="grid grid-cols-3 gap-1.5">
                <input
                  type="text"
                  maxLength={80}
                  value={item.title}
                  onChange={(e) => {
                    const items = slide.items.map((it, i) =>
                      i === idx ? { ...it, title: e.target.value || ' ' } : it
                    );
                    onChange({ ...slide, items });
                  }}
                  className={`col-span-2 ${inputCls}`}
                />
                <input
                  type="text"
                  maxLength={40}
                  value={item.metric}
                  onChange={(e) => {
                    const items = slide.items.map((it, i) =>
                      i === idx ? { ...it, metric: e.target.value || ' ' } : it
                    );
                    onChange({ ...slide, items });
                  }}
                  className={inputCls}
                />
              </div>
            ))}
          </div>
        </>
      )}

      {slide.type === 'persona' && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className={labelCls}>Archetype</label>
              <input
                type="text"
                maxLength={80}
                value={slide.archetype}
                onChange={(e) => onChange({ ...slide, archetype: e.target.value || ' ' })}
                className={inputCls}
              />
            </div>
            <div className="space-y-1">
              <label className={labelCls}>Title</label>
              <input
                type="text"
                maxLength={160}
                value={slide.title}
                onChange={(e) => onChange({ ...slide, title: e.target.value || ' ' })}
                className={inputCls}
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className={labelCls}>Description</label>
            <textarea
              rows={2}
              maxLength={400}
              value={slide.description}
              onChange={(e) => onChange({ ...slide, description: e.target.value || ' ' })}
              className="w-full rounded-xl border border-white/10 bg-black/50 p-2.5 text-xs text-zinc-200 outline-none focus:border-lime-300/60"
            />
          </div>
          <div className="space-y-1">
            <label className={labelCls}>Traits (comma-separated)</label>
            <input
              type="text"
              value={slide.traits.join(', ')}
              onChange={(e) => {
                const traits = e.target.value
                  .split(',')
                  .map((s) => s.trim().slice(0, 40))
                  .filter(Boolean)
                  .slice(0, 6);
                if (traits.length > 0) onChange({ ...slide, traits });
              }}
              className={inputCls}
            />
          </div>
        </>
      )}

      {slide.type === 'summary' && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className={labelCls}>Title</label>
              <input
                type="text"
                maxLength={160}
                value={slide.title}
                onChange={(e) => onChange({ ...slide, title: e.target.value || ' ' })}
                className={inputCls}
              />
            </div>
            <div className="space-y-1">
              <label className={labelCls}>Handle</label>
              <input
                type="text"
                maxLength={80}
                value={slide.handle}
                onChange={(e) => onChange({ ...slide, handle: e.target.value || ' ' })}
                className={inputCls}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            {slide.stats.map((st, idx) => (
              <div key={idx} className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  maxLength={40}
                  value={st.label}
                  onChange={(e) => {
                    const stats = slide.stats.map((s, i) =>
                      i === idx ? { ...s, label: e.target.value || ' ' } : s
                    );
                    onChange({ ...slide, stats });
                  }}
                  className={inputCls}
                />
                <input
                  type="text"
                  maxLength={40}
                  value={st.value}
                  onChange={(e) => {
                    const stats = slide.stats.map((s, i) =>
                      i === idx ? { ...s, value: e.target.value || ' ' } : s
                    );
                    onChange({ ...slide, stats });
                  }}
                  className={inputCls}
                />
              </div>
            ))}
          </div>
        </>
      )}

      {slide.type === 'heatmap' && (
        <>
          <div className="space-y-1">
            <label className={labelCls}>Title</label>
            <input
              type="text"
              maxLength={120}
              value={slide.title}
              onChange={(e) => onChange({ ...slide, title: e.target.value || ' ' })}
              className={inputCls}
            />
          </div>
          <div className="space-y-1">
            <label className={labelCls}>Subtitle</label>
            <input
              type="text"
              maxLength={180}
              value={slide.subtitle ?? ''}
              onChange={(e) => onChange({ ...slide, subtitle: e.target.value || undefined })}
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className={labelCls}>Legend Low</label>
              <input
                type="text"
                maxLength={24}
                value={slide.legendLow}
                onChange={(e) => onChange({ ...slide, legendLow: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="space-y-1">
              <label className={labelCls}>Legend High</label>
              <input
                type="text"
                maxLength={24}
                value={slide.legendHigh}
                onChange={(e) => onChange({ ...slide, legendHigh: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className={labelCls}>Footnote</label>
            <input
              type="text"
              maxLength={140}
              value={slide.footnote ?? ''}
              onChange={(e) => onChange({ ...slide, footnote: e.target.value || undefined })}
              className={inputCls}
            />
          </div>
        </>
      )}

      {slide.type === 'sparkline' && (
        <>
          <div className="space-y-1">
            <label className={labelCls}>Title</label>
            <input
              type="text"
              maxLength={120}
              value={slide.title}
              onChange={(e) => onChange({ ...slide, title: e.target.value || ' ' })}
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1">
              <label className={labelCls}>Headline</label>
              <input
                type="text"
                maxLength={32}
                value={slide.headlineValue}
                onChange={(e) => onChange({ ...slide, headlineValue: e.target.value || ' ' })}
                className={inputCls}
              />
            </div>
            <div className="space-y-1">
              <label className={labelCls}>Unit</label>
              <input
                type="text"
                maxLength={24}
                value={slide.unit ?? ''}
                onChange={(e) => onChange({ ...slide, unit: e.target.value || undefined })}
                className={inputCls}
              />
            </div>
            <div className="space-y-1">
              <label className={labelCls}>Delta</label>
              <input
                type="text"
                maxLength={24}
                value={slide.deltaBadge ?? ''}
                onChange={(e) => onChange({ ...slide, deltaBadge: e.target.value || undefined })}
                className={inputCls}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className={labelCls}>Start Label</label>
              <input
                type="text"
                maxLength={24}
                value={slide.startLabel}
                onChange={(e) => onChange({ ...slide, startLabel: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="space-y-1">
              <label className={labelCls}>End Label</label>
              <input
                type="text"
                maxLength={24}
                value={slide.endLabel}
                onChange={(e) => onChange({ ...slide, endLabel: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className={labelCls}>Peak Label</label>
            <input
              type="text"
              maxLength={64}
              value={slide.peakLabel ?? ''}
              onChange={(e) => onChange({ ...slide, peakLabel: e.target.value || undefined })}
              className={inputCls}
            />
          </div>
          <div className="flex items-center gap-4 pt-1 text-xs text-zinc-300">
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={slide.smooth}
                onChange={(e) => onChange({ ...slide, smooth: e.target.checked })}
                className="accent-lime-300"
              />
              <span>Smooth</span>
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={slide.fillArea}
                onChange={(e) => onChange({ ...slide, fillArea: e.target.checked })}
                className="accent-lime-300"
              />
              <span>Fill Area</span>
            </label>
          </div>
        </>
      )}

      {slide.type === 'quiz' && (
        <>
          <div className="space-y-1">
            <label className={labelCls}>Question</label>
            <input
              type="text"
              maxLength={160}
              value={slide.question}
              onChange={(e) => onChange({ ...slide, question: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="space-y-1">
            <label className={labelCls}>Reveal Value</label>
            <input
              type="text"
              maxLength={60}
              value={slide.revealValue}
              onChange={(e) => onChange({ ...slide, revealValue: e.target.value })}
              className={inputCls}
            />
          </div>
        </>
      )}
    </div>
  );
}
