import React from 'react';
import { Check } from 'lucide-react';

/**
 * Unified Subject / Module Cell with 2 clean modes:
 * 1. Auto (Loading):
 *    - 100% completed -> fresh emerald fill + ✓ badge
 *    - 1..99% in progress -> live horizontal sky-blue loading bar + exact %
 *    - 0% upcoming -> calm slate tint + 0%
 * 2. Unscheduled:
 *    - Crisp red dashed inner frame (clearly distinguishing planned-but-not-yet-taught courses)
 * Click to toggle Auto <-> Unscheduled in 1 tap!
 */
export default function SubjectProgressCell({
  subject,
  progress,
  isSuperseded = false,
  supersededLabel = '',
  onToggleMode,
  maxWidthClass = 'max-w-[144px]',
}) {
  if (isSuperseded) {
    return (
      <td className="px-1.5 py-1 bg-slate-50 text-slate-400">
        <div className="line-through truncate">{subject}</div>
        {supersededLabel && (
          <div className="no-print text-[9.5px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded px-1 py-0.5 inline-block mt-0.5">
            {supersededLabel}
          </div>
        )}
      </td>
    );
  }

  const { state, percent, taughtHours, totalHours } = progress;
  const canToggle = state !== 'transfer' && typeof onToggleMode === 'function';

  const tooltip =
    state === 'transfer'
      ? `${subject} — Chuyển khoa khác phụ trách`
      : state === 'unscheduled'
      ? `${subject}\nTrạng thái: CHƯA LÊN LỊCH (0 / ${totalHours} tiết)\nBấm để chuyển về Tự động (Loading)`
      : `${subject}\nTự động tính: ${taughtHours} / ${totalHours} tiết (${percent}%)\nBấm để đánh dấu "Chưa lên lịch"`;

  // Mode 2: Unscheduled (dashed red frame)
  if (state === 'unscheduled') {
    return (
      <td
        onClick={canToggle ? onToggleMode : undefined}
        title={tooltip}
        className={`p-0.5 bg-white select-none ${canToggle ? 'cursor-pointer hover:brightness-95' : ''}`}
      >
        <div className="h-full min-h-[24px] px-1.5 py-0.5 rounded-[3px] border-[1.5px] border-dashed border-rose-500 bg-rose-50/90 text-rose-900 font-semibold flex items-center justify-between gap-1">
          <span className={`truncate ${maxWidthClass}`}>{subject}</span>
          <span className="shrink-0 text-[8.5px] font-bold px-1 py-0.5 rounded bg-rose-100 text-rose-700 border border-rose-300 leading-none">
            Chưa xếp
          </span>
        </div>
      </td>
    );
  }

  // Transfer
  if (state === 'transfer') {
    return (
      <td title={tooltip} className="px-1.5 py-1 bg-indigo-50/70 text-indigo-900 font-medium">
        <div className="flex items-center justify-between gap-1">
          <span className={`truncate ${maxWidthClass}`}>{subject}</span>
          <span className="shrink-0 text-[8.5px] font-bold text-indigo-600">VH</span>
        </div>
      </td>
    );
  }

  // Mode 1A: Completed 100% (Emerald)
  if (state === 'completed') {
    return (
      <td
        onClick={canToggle ? onToggleMode : undefined}
        title={tooltip}
        className={`px-1.5 py-1 bg-emerald-100/95 text-emerald-950 font-semibold relative select-none transition ${
          canToggle ? 'cursor-pointer hover:bg-emerald-200/80' : ''
        }`}
        style={{ boxShadow: 'inset 3px 0 0 #059669' }}
      >
        <div className="flex items-center justify-between gap-1 pl-0.5">
          <span className={`truncate ${maxWidthClass}`}>{subject}</span>
          <span className="shrink-0 inline-flex items-center gap-0.5 text-[9px] font-extrabold text-emerald-800 bg-emerald-200/80 px-1 py-0.5 rounded leading-none">
            <Check className="w-2.5 h-2.5 stroke-[3]" />
            100%
          </span>
        </div>
      </td>
    );
  }

  // Mode 1B: In Progress (1..99% Sky-Blue Loading Bar)
  if (state === 'in_progress') {
    return (
      <td
        onClick={canToggle ? onToggleMode : undefined}
        title={tooltip}
        className={`p-0 relative bg-white select-none overflow-hidden ${
          canToggle ? 'cursor-pointer hover:brightness-95' : ''
        }`}
      >
        {/* Live horizontal progress fill */}
        <div
          style={{ width: `${percent}%` }}
          className="absolute inset-y-0 left-0 bg-sky-200/80 border-r border-sky-400/70 transition-all duration-300 pointer-events-none"
        />
        <div className="relative z-10 px-1.5 py-1 flex items-center justify-between gap-1">
          <span className={`truncate font-medium text-slate-900 ${maxWidthClass}`}>{subject}</span>
          <span className="shrink-0 font-mono text-[9px] font-extrabold text-sky-900 bg-white/80 px-1 py-0.5 rounded border border-sky-200 leading-none">
            {percent}%
          </span>
        </div>
      </td>
    );
  }

  // Mode 1C: Upcoming (0%)
  return (
    <td
      onClick={canToggle ? onToggleMode : undefined}
      title={tooltip}
      className={`px-1.5 py-1 bg-slate-50/90 text-slate-600 select-none ${
        canToggle ? 'cursor-pointer hover:bg-slate-100' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-1">
        <span className={`truncate ${maxWidthClass}`}>{subject}</span>
        <span className="shrink-0 font-mono text-[9px] font-semibold text-slate-400">0%</span>
      </div>
    </td>
  );
}
