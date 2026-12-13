import React from 'react';

const STATUS_BAR_STYLES = {
  completed: 'bg-emerald-100/95 border-emerald-500 text-emerald-950',
  in_progress: 'bg-sky-100/95 border-sky-500 text-sky-950',
  upcoming: 'bg-slate-100 border-slate-400 text-slate-700',
  unscheduled: 'bg-rose-50/95 border-rose-500 text-rose-900 border-dashed',
  transfer: 'bg-indigo-50 border-indigo-400 text-indigo-900',
  default: 'bg-indigo-100/90 border-indigo-600 text-indigo-950',
};

/**
 * Renders the week header rows (Tháng, Tuần, Từ ngày, Đến ngày) for the Gantt table
 */
export function GanttHeaderMonthRow({ monthGroups }) {
  return monthGroups.map((mg, idx) => (
    <th
      key={`${mg.year}-${mg.month}-${idx}`}
      colSpan={mg.span}
      className="bg-slate-100 text-slate-800 text-[10px] font-bold py-0.5 text-center whitespace-nowrap overflow-hidden"
    >
      {mg.span >= 3 ? `Tháng ${mg.label}` : `T${mg.label}`}
    </th>
  ));
}

export function GanttHeaderWeekRow({ weeks, currentWeek, weekWidth = 26 }) {
  return weeks.map((w) => {
    const isCurrent = w.weekNum === currentWeek;
    const hasDayOff = w.weekDayOffs && w.weekDayOffs.length > 0;
    const dayOffTitle = hasDayOff
      ? `\nNgày lễ: ${w.weekDayOffs.map((d) => `${d.label} (T${d.day} ${d.session})`).join('; ')}`
      : '';
    return (
      <th
        key={w.weekNum}
        style={{ width: `${weekWidth}px`, minWidth: `${weekWidth}px`, maxWidth: `${weekWidth}px` }}
        className={`relative text-[10px] font-bold py-0.5 text-center p-0 ${
          isCurrent
            ? 'bg-indigo-600 text-white'
            : w.holiday
            ? 'bg-orange-200 text-orange-950'
            : hasDayOff
            ? 'bg-amber-100 text-amber-950'
            : 'bg-slate-50 text-slate-700'
        }`}
        title={`Tuần ${w.displayWeek ?? w.weekNum}: ${w.startDay}/${w.month} - ${w.endDay}/${w.end.getMonth() + 1}${dayOffTitle}`}
      >
        {w.displayWeek ?? w.weekNum}
        {hasDayOff && (
          <span className="no-print absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-orange-600" />
        )}
      </th>
    );
  });
}

export function GanttHeaderDateRow({ weeks, which, currentWeek, weekWidth = 26 }) {
  return weeks.map((w) => {
    const isCurrent = w.weekNum === currentWeek;
    const val = which === 'start' ? w.startDay : w.endDay;
    return (
      <th
        key={`${which}-${w.weekNum}`}
        style={{ width: `${weekWidth}px`, minWidth: `${weekWidth}px`, maxWidth: `${weekWidth}px` }}
        className={`text-[9.5px] font-semibold py-0.5 text-center p-0 ${
          isCurrent
            ? 'bg-indigo-100 text-indigo-900'
            : w.holiday
            ? 'bg-orange-100 text-orange-900'
            : 'bg-indigo-50 text-slate-700'
        }`}
      >
        {val}
      </th>
    );
  });
}

/**
 * Renders a single row's timeline cells using 100% proportional CSS Grid (1fr per week) & percentage positioning
 * so vertical borders and Gantt bars align with 0px drift against the header at every zoom level!
 */
export function GanttTimelineRowCells({
  weeks,
  segments = [],
  currentWeek,
  status = 'default',
  useStatusColor = false,
  onClickBar,
  isTotalRow = false,
  customText = null,
  remainderInfo = null,
  showRemainderHints = true,
  weekWidth = 26,
}) {
  const totalCols = weeks.length;
  const barStyle = useStatusColor
    ? STATUS_BAR_STYLES[status] || STATUS_BAR_STYLES.default
    : STATUS_BAR_STYLES.default;

  const lastNormalIdx = (segments || []).reduce(
    (acc, s, idx) => (!s.isTransfer ? idx : acc),
    -1
  );

  return (
    <td
      colSpan={totalCols}
      className="p-0 relative align-middle"
      style={{ width: `${totalCols * weekWidth}px`, minWidth: `${totalCols * weekWidth}px` }}
    >
      {/* Background week grid — proportional 1fr columns lock 1:1 with header borders */}
      <div
        className="grid w-full h-full min-h-[26px]"
        style={{ gridTemplateColumns: `repeat(${totalCols}, minmax(0, 1fr))` }}
      >
        {weeks.map((w) => {
          const isCurrent = w.weekNum === currentWeek;
          return (
            <div
              key={w.weekNum}
              className={`border-r border-slate-200/80 last:border-r-0 h-full box-border ${
                w.holiday
                  ? 'bg-orange-200/80'
                  : isCurrent
                  ? 'bg-indigo-50/80'
                  : isTotalRow
                  ? 'bg-slate-50'
                  : ''
              }`}
            />
          );
        })}
      </div>

      {/* Custom text (e.g. "Không tham gia" / "Tham gia") */}
      {customText && (
        <div className="absolute inset-0 flex items-center pl-2 pointer-events-none">
          <span className="text-[10px] font-medium italic text-slate-500 bg-white/85 px-1.5 py-0.5 rounded">
            {customText}
          </span>
        </div>
      )}

      {/* Gantt Segment Bars — percentage positioned to stay 100% locked to columns */}
      {!isTotalRow &&
        (segments || []).map((seg, idx) => {
          if (seg.isTransfer) {
            return (
              <div
                key={idx}
                className="absolute inset-y-0.5 left-1 flex items-center pointer-events-none"
              >
                <span className="text-[9.5px] font-bold tracking-wide px-1.5 py-0.5 rounded bg-sky-100 text-sky-800 border border-sky-300">
                  {seg.label || 'CHUYỂN KHOA VH'}
                </span>
              </div>
            );
          }

          const startW = Math.max(1, Number(seg.startWeek) || 1);
          const endW = Math.min(totalCols, Number(seg.endWeek) || startW);
          if (startW > totalCols) return null;

          const startFrac = Math.max(0, Math.min(0.95, Number(seg.startFrac) || 0));
          const endFrac =
            seg.endFrac != null && Number(seg.endFrac) > 0
              ? Math.min(1, Number(seg.endFrac))
              : 1;

          const spanCols = Math.max(0.15, endW - startW + endFrac - startFrac);
          const leftPct = ((startW - 1 + startFrac) / totalCols) * 100;
          const spanPct = (spanCols / totalCols) * 100;

          const isHandoffEnd = endFrac < 0.999;
          const isHandoffStart = startFrac > 0.001;
          const isLastSeg = idx === lastNormalIdx;
          const isUltraNarrow =
            spanCols < 0.92 ||
            (spanCols <= 1.01 && isLastSeg && (seg.label || '').length > 5);
          const canFloatRight = endW <= totalCols - 3;
          const showMergeBadge =
            showRemainderHints && isLastSeg && remainderInfo?.kind === 'merge_last';

          const weekOffset = weeks?.[0]
            ? (weeks[0].displayWeek ?? weeks[0].weekNum) - weeks[0].weekNum
            : 0;
          const dispStart = Number(seg.startWeek) + weekOffset;
          const dispEnd = Number(seg.endWeek) + weekOffset;

          const handoffNote =
            seg.handoffWeek || isHandoffStart || isHandoffEnd
              ? `\nĐồng giảng nối tiếp trong Tuần ${(seg.handoffWeek ? Number(seg.handoffWeek) : isHandoffStart ? Number(seg.startWeek) : Number(seg.endWeek)) + weekOffset} (không trùng lịch, không dư buổi)`
              : '';
          const segRoomNote = seg.room ? `\nPhòng riêng chặng này: ${seg.room}` : '';
          const segSlotNote = seg.slot ? ` · Buổi: ${seg.slot}` : '';

          // If multiple segments share the exact same week range (e.g. W12 S4 P3.5 + W12 S6 P3.7), stack cleanly
          const sameSpanSiblings = (segments || []).filter(
            (s2) => !s2.isTransfer && Number(s2.startWeek) === startW && Number(s2.endWeek) === endW
          );
          const stackCount = sameSpanSiblings.length;
          const stackPos = stackCount > 1 ? sameSpanSiblings.indexOf(seg) : 0;
          const stackPosClass =
            stackCount > 1
              ? stackPos === 0
                ? 'top-0 bottom-1/2'
                : 'top-1/2 bottom-0'
              : 'top-0.5 bottom-0.5';

          const seamClass = [
            isHandoffEnd ? 'rounded-r-none border-r-2 border-r-violet-600' : '',
            isHandoffStart ? 'rounded-l-none border-l-2 border-l-violet-600' : '',
          ]
            .filter(Boolean)
            .join(' ');

          const tooltipText = showMergeBadge
            ? `Tuần ${dispStart} → Tuần ${dispEnd}: ${seg.label}${segSlotNote}${segRoomNote}\n${remainderInfo.tooltip}`
            : `Tuần ${dispStart} → Tuần ${dispEnd}: ${seg.label}${segSlotNote}${segRoomNote}${handoffNote}`;

          if (isUltraNarrow) {
            return (
              <React.Fragment key={idx}>
                <button
                  type="button"
                  onClick={onClickBar}
                  title={tooltipText}
                  style={{
                    left: `calc(${leftPct}% + 0.5px)`,
                    width: `calc(${spanPct}% - 1px)`,
                  }}
                  className={`absolute ${stackPosClass} rounded-[3px] border-b-2 border transition-all hover:brightness-95 cursor-pointer ${barStyle} ${seamClass}`}
                />
                <button
                  type="button"
                  onClick={onClickBar}
                  title={tooltipText}
                  style={
                    canFloatRight
                      ? { left: `calc(${leftPct + spanPct}% + 2px)` }
                      : { right: `calc(${100 - leftPct}% + 2px)` }
                  }
                  className="absolute top-0.5 bottom-0.5 z-10 inline-flex items-center gap-0.5 px-1 rounded bg-white/95 border border-violet-300 text-violet-900 text-[8.5px] font-extrabold leading-none whitespace-nowrap shadow-2xs hover:bg-violet-50 cursor-pointer"
                >
                  <span>{seg.label}</span>
                  {isHandoffEnd ? (
                    <span className="text-violet-600">⇢</span>
                  ) : isLastSeg ? (
                    <span className="text-[7.5px] opacity-80">▶</span>
                  ) : null}
                </button>
              </React.Fragment>
            );
          }

          return (
            <button
              key={idx}
              type="button"
              onClick={onClickBar}
              title={tooltipText}
              style={{
                left: `calc(${leftPct}% + 0.5px)`,
                width: `calc(${spanPct}% - 1px)`,
              }}
              className={`absolute ${stackPosClass} rounded-[3px] border-b-2 border px-1 flex items-center justify-between gap-0.5 text-[9.5px] font-bold leading-none transition-all hover:brightness-95 hover:shadow-sm cursor-pointer overflow-hidden whitespace-nowrap ${barStyle} ${seamClass}`}
            >
              <span className="truncate">
                {isHandoffStart && <span className="text-violet-700 mr-0.5">⇢</span>}
                {seg.label}
                {seg.room ? ` [${seg.room}]` : ''}
              </span>
              <span className="shrink-0 flex items-center gap-0.5">
                {showMergeBadge && (
                  <span className="no-print text-[8.5px] font-extrabold px-1 py-0.5 rounded bg-emerald-600 text-white leading-none">
                    5t
                  </span>
                )}
                {isLastSeg && <span className="text-[8px] opacity-80">▶</span>}
              </span>
            </button>
          );
        })}

      {/* Per-week absence / school day-off markers on the bar */}
      {!isTotalRow &&
        showRemainderHints &&
        Object.entries(remainderInfo?.disruptions?.markersByWeek || {}).map(([wkStr, items]) => {
          const wk = Number(wkStr);
          if (wk < 1 || wk > totalCols || !items.length) return null;
          const weekOffset = weeks?.[0]
            ? (weeks[0].displayWeek ?? weeks[0].weekNum) - weeks[0].weekNum
            : 0;
          const hasUnmadeAbsence = items.some((x) => x.kind === 'absence');
          const hasHoliday = items.some((x) => x.kind === 'holiday');
          const dotColor = hasUnmadeAbsence
            ? 'bg-red-600 ring-white'
            : hasHoliday
            ? 'bg-orange-500 ring-white'
            : 'bg-emerald-600 ring-white';
          const centerPct = ((wk - 0.5) / totalCols) * 100;
          return (
            <button
              key={`mk-${wk}`}
              type="button"
              onClick={onClickBar}
              title={`Tuần ${wk + weekOffset}:\n${items.map((x) => '• ' + x.text).join('\n')}`}
              style={{ left: `calc(${centerPct}% - 4px)` }}
              className={`no-print absolute top-0.5 w-2 h-2 rounded-full ring-1 z-10 cursor-pointer ${dotColor}`}
            />
          );
        })}

      {/* Spillover Tail for +2G / +3G / missed-session leftover in next teaching week */}
      {!isTotalRow &&
        showRemainderHints &&
        remainderInfo?.kind === 'next_week' &&
        remainderInfo.spilloverWeek <= totalCols && (
          <button
            type="button"
            onClick={onClickBar}
            title={remainderInfo.tooltip}
            style={{
              left: `calc(${((remainderInfo.spilloverWeek - 1) / totalCols) * 100}% + 1px)`,
              width: `calc(${(1 / totalCols) * 100}% - 2px)`,
            }}
            className="no-print absolute top-0.5 bottom-0.5 rounded-[3px] border border-dashed border-amber-500 bg-amber-50/95 text-amber-900 text-[8.5px] font-extrabold flex items-center justify-center leading-none hover:bg-amber-100 cursor-pointer"
          >
            +{remainderInfo.remainder}
          </button>
        )}
    </td>
  );
}
