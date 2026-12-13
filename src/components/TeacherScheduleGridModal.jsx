import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Layers,
  Maximize2,
  Minimize2,
  X,
} from 'lucide-react';
import {
  buildWeeks,
  getRoomForSegment,
  getSlotForSegment,
  parseScheduleSlots,
} from '../utils/calendar';

const DAYS = [
  { day: 2, label: 'T2', full: 'Thứ 2' },
  { day: 3, label: 'T3', full: 'Thứ 3' },
  { day: 4, label: 'T4', full: 'Thứ 4' },
  { day: 5, label: 'T5', full: 'Thứ 5' },
  { day: 6, label: 'T6', full: 'Thứ 6' },
  { day: 7, label: 'T7', full: 'Thứ 7' },
];

const SESSIONS = [
  { key: 'S', label: 'Sáng', short: 'S', periods: '1–4' },
  { key: 'C', label: 'Chiều', short: 'C', periods: '7–10' },
];

const CARD_PALETTES = [
  'bg-emerald-50 border-emerald-300 text-emerald-950',
  'bg-sky-50 border-sky-300 text-sky-950',
  'bg-indigo-50 border-indigo-300 text-indigo-950',
  'bg-amber-50 border-amber-300 text-amber-950',
  'bg-violet-50 border-violet-300 text-violet-950',
  'bg-teal-50 border-teal-300 text-teal-950',
];

export default function TeacherScheduleGridModal({
  data,
  initialTeacherId,
  onClose,
  onEditAssignment,
}) {
  const [teacherId, setTeacherId] = useState(initialTeacherId);
  const [includeRealTeacher, setIncludeRealTeacher] = useState(true);
  // Default: Fit-to-Screen (ZERO horizontal scrollbar!) + hide completely empty Thứ/Buổi rows
  const [fitMode, setFitMode] = useState(true);
  const [compactEmptyRows, setCompactEmptyRows] = useState(true);

  const teacherMap = useMemo(
    () => Object.fromEntries((data.teachers || []).map((t) => [t.id, t])),
    [data.teachers]
  );

  const activeTeacher = teacherMap[teacherId] || data.teachers?.[0];

  const hasPairedRealCourses = useMemo(() => {
    return (data.assignments || []).some(
      (a) =>
        a.activeInProgress &&
        a.status !== 'transfer' &&
        a.realTeacherId === teacherId &&
        a.teacherId !== teacherId
    );
  }, [data.assignments, teacherId]);

  const { weeks } = useMemo(
    () => buildWeeks(data.calendar, data.calendar.progressWeeks || data.calendar.totalWeeks || 23),
    [data.calendar]
  );

  const dayOffMap = useMemo(() => {
    const m = new Map();
    for (const d of data.calendar?.dayOffs || []) {
      const sessList = d.session === 'SC' ? ['S', 'C'] : [d.session];
      for (const s of sessList) {
        m.set(`${d.week}-${s}${d.day}`, d.label || 'Nghỉ lễ');
      }
    }
    return m;
  }, [data.calendar]);

  // Build lookup: cellKey ("w-S2") -> array of entries (excluding holiday day-offs from taught hours!)
  const { cellMap, weekHours, totalSessions, conflictCells, activeCourses } = useMemo(() => {
    const courses = (data.assignments || []).filter((a) => {
      if (!a.activeInProgress || a.status === 'transfer') return false;
      if (a.teacherId === teacherId) return true;
      if (includeRealTeacher && a.realTeacherId === teacherId) return true;
      return false;
    });

    const colorMap = new Map();
    let colorIdx = 0;
    for (const a of courses) {
      const k = `${a.className}||${a.group}||${a.subject}`;
      if (!colorMap.has(k)) {
        colorMap.set(k, CARD_PALETTES[colorIdx % CARD_PALETTES.length]);
        colorIdx++;
      }
    }

    const map = new Map();
    const wHours = {};
    let sessCount = 0;

    for (const a of courses) {
      const segs = (a.segments || []).filter((s) => !s.isTransfer);
      const isPaired = a.teacherId !== teacherId && a.realTeacherId === teacherId;
      segs.forEach((seg, segIdx) => {
        const slotStr = getSlotForSegment(a, segIdx);
        const atomicSlots = parseScheduleSlots(slotStr);
        if (atomicSlots.size === 0) return;
        const effectiveRoom = getRoomForSegment(a, segIdx);
        const isRoomOverride =
          Boolean(seg.room && seg.room.trim()) &&
          Boolean(a.room && a.room.trim()) &&
          seg.room.trim().toLowerCase() !== a.room.trim().toLowerCase();

        const sw = Math.max(1, Number(seg.startWeek) || 1);
        const ew = Math.min(weeks.length, Number(seg.endWeek) || sw);
        for (let w = sw; w <= ew; w++) {
          const wkObj = weeks[w - 1];
          if (wkObj?.holiday) continue;
          for (const sl of atomicSlots) {
            const key = `${w}-${sl}`;
            const isDayOff = dayOffMap.has(key);
            if (!map.has(key)) map.set(key, []);
            const arr = map.get(key);
            const dupSibling = arr.find(
              (x) =>
                x.assignment.className === a.className &&
                Number(x.assignment.group) === Number(a.group) &&
                x.assignment.subject.trim().toLowerCase() === a.subject.trim().toLowerCase()
            );
            if (!dupSibling) {
              arr.push({
                assignment: a,
                seg,
                effectiveRoom,
                isRoomOverride,
                isPaired,
                isDayOff,
                coTeachers: [
                  {
                    teacherId: a.teacherId,
                    hours: (Number(a.theoryHours) || 0) + (Number(a.practiceHours) || 0),
                  },
                ],
                colorClass: colorMap.get(`${a.className}||${a.group}||${a.subject}`) || CARD_PALETTES[0],
              });
              // Do NOT count fixed holiday day-offs as taught sessions/hours!
              if (!isDayOff) {
                wHours[w] = (wHours[w] || 0) + 4;
                sessCount++;
              }
            } else {
              if (!dupSibling.coTeachers.some((ct) => ct.teacherId === a.teacherId)) {
                dupSibling.coTeachers.push({
                  teacherId: a.teacherId,
                  hours: (Number(a.theoryHours) || 0) + (Number(a.practiceHours) || 0),
                });
              }
            }
          }
        }
      });
    }

    let cCells = 0;
    for (const [k, arr] of map.entries()) {
      if (!dayOffMap.has(k) && arr.length > 1) cCells++;
    }

    return {
      cellMap: map,
      weekHours: wHours,
      totalSessions: sessCount,
      conflictCells: cCells,
      activeCourses: courses,
    };
  }, [data.assignments, teacherId, includeRealTeacher, weeks, dayOffMap]);

  const peakWeekHours = useMemo(() => {
    const vals = Object.values(weekHours);
    return vals.length ? Math.max(...vals) : 0;
  }, [weekHours]);

  const rowDefs = useMemo(() => {
    const all = [];
    for (const d of DAYS) {
      for (const s of SESSIONS) {
        const slotCode = `${s.key}${d.day}`;
        let hasAny = false;
        for (let w = 1; w <= weeks.length; w++) {
          if (cellMap.has(`${w}-${slotCode}`)) {
            hasAny = true;
            break;
          }
        }
        if (!compactEmptyRows || hasAny) {
          all.push({
            day: d.day,
            dayShort: d.label,
            dayFull: d.full,
            key: s.key,
            sessLabel: s.label,
            sessShort: s.short,
            periods: s.periods,
            slotCode,
          });
        }
      }
    }
    return all;
  }, [weeks.length, cellMap, compactEmptyRows]);

  // Build row cells — in Fit mode, merge consecutive identical single-course weeks (colSpan)
  // so every week fits 100% on 1 screen with WIDE, readable labels while room switches & holidays stay distinct!
  const buildRowRuns = (slotCode) => {
    if (!fitMode) {
      return weeks.map((w) => {
        const cellKey = `${w.weekNum}-${slotCode}`;
        return {
          startWeek: w.weekNum,
          endWeek: w.weekNum,
          span: 1,
          holiday: w.holiday,
          dayOffLabel: dayOffMap.get(cellKey),
          entries: cellMap.get(cellKey) || [],
        };
      });
    }

    const sigOf = (w) => {
      if (w.holiday) return `HOL::${w.holiday.id || w.holiday.label}`;
      const cellKey = `${w.weekNum}-${slotCode}`;
      const dayOff = dayOffMap.get(cellKey);
      if (dayOff) return `DAYOFF::${w.weekNum}`; // Never merge across single-day holidays
      const entries = cellMap.get(cellKey) || [];
      if (entries.length === 0) return 'EMPTY';
      if (entries.length > 1) return `CONFLICT::${w.weekNum}`; // Keep conflicts unmerged so they stand out
      const e = entries[0];
      const coTag = e.coTeachers && e.coTeachers.length > 1 ? `CO${e.coTeachers.length}` : '0';
      return `ONE::${e.assignment.id}::${e.effectiveRoom}::${e.isRoomOverride ? '1' : '0'}::${coTag}`;
    };

    const runs = [];
    for (const w of weeks) {
      const cellKey = `${w.weekNum}-${slotCode}`;
      const sig = sigOf(w);
      const prev = runs[runs.length - 1];
      // Merge identical single-course runs (don't merge EMPTY cells so vertical grid lines stay crisp!)
      if (prev && prev.sig === sig && sig.startsWith('ONE::')) {
        prev.endWeek = w.weekNum;
        prev.span += 1;
      } else {
        runs.push({
          sig,
          startWeek: w.weekNum,
          endWeek: w.weekNum,
          span: 1,
          holiday: w.holiday,
          dayOffLabel: dayOffMap.get(cellKey),
          entries: cellMap.get(cellKey) || [],
        });
      }
    }
    return runs;
  };

  const selectableTeachers = useMemo(
    () => (data.teachers || []).filter((t) => t.type !== 'chuyen'),
    [data.teachers]
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-2 sm:p-3">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-[98vw] max-h-[94vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/90 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <CalendarDays className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900 truncate">
                  Lịch GV — {activeTeacher?.name || teacherId}
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-indigo-100 text-indigo-800">
                  {data.meta.semesterLabel} · {data.meta.academicYear}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Bấm vào bất kỳ ô môn học nào để mở sửa buổi / đổi phòng riêng từng chặng.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <select
              value={teacherId}
              onChange={(e) => setTeacherId(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 cursor-pointer"
              title="Chuyển nhanh sang giáo viên khác"
            >
              {selectableTeachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.type === 'co_huu' ? 'Cơ hữu' : 'Hợp đồng'})
                </option>
              ))}
            </select>

            {hasPairedRealCourses && (
              <button
                type="button"
                onClick={() => setIncludeRealTeacher((v) => !v)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer inline-flex items-center gap-1.5 ${
                  includeRealTeacher
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
                title="Gộp cả các môn do GV khác đứng tên hợp đồng nhưng thầy/cô này thực dạy"
              >
                <Layers className="w-3.5 h-3.5" />
                {includeRealTeacher ? 'Gộp thực dạy' : 'Chỉ đứng tên'}
              </button>
            )}

            <button
              type="button"
              onClick={() => setFitMode((v) => !v)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer inline-flex items-center gap-1.5 ${
                fitMode
                  ? 'bg-indigo-600 border-indigo-600 text-white shadow-2xs'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
              title="Vừa màn hình (gộp các tuần dạy giống nhau để xem đủ 100% không cần kéo ngang) vs Mở rộng từng tuần"
            >
              {fitMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              {fitMode ? 'Vừa màn hình' : 'Chi tiết từng ô'}
            </button>

            <button
              type="button"
              onClick={() => setCompactEmptyRows((v) => !v)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                !compactEmptyRows
                  ? 'bg-slate-800 border-slate-800 text-white'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
              title="Hiện đủ 12 hàng Thứ 2–7 hay chỉ hiện các buổi có lịch dạy"
            >
              {compactEmptyRows ? 'Hiện đủ T2–T7' : 'Chỉ buổi có dạy'}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 hover:text-slate-900 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Grid Body */}
        <div className={`flex-1 px-2.5 py-3 bg-white ${fitMode ? 'overflow-y-auto overflow-x-hidden' : 'overflow-auto'}`}>
          {rowDefs.length === 0 ? (
            <div className="py-16 text-center text-slate-400 text-sm">
              Giáo viên này chưa có buổi dạy nào được xếp lịch trong học kỳ.
            </div>
          ) : (
            <table
              className={`border-collapse ${
                fitMode ? 'table-fixed w-full text-[10px]' : 'w-max min-w-full text-[11px]'
              }`}
            >
              <thead>
                <tr>
                  <th
                    rowSpan={3}
                    className={`sticky left-0 z-30 bg-slate-100 border border-slate-300 text-center font-bold text-slate-700 ${
                      fitMode ? 'w-[34px] px-0.5 py-1' : 'w-14 px-2 py-1.5'
                    }`}
                  >
                    Thứ
                  </th>
                  <th
                    rowSpan={3}
                    className={`sticky z-30 bg-slate-100 border border-slate-300 text-center font-bold text-slate-700 ${
                      fitMode ? 'left-[34px] w-[38px] px-0.5 py-1' : 'left-[56px] w-16 px-2 py-1.5'
                    }`}
                  >
                    Buổi
                  </th>
                  {weeks.map((w) => {
                    const isCur = w.weekNum === Number(data.meta.currentWeek);
                    const hrs = weekHours[w.weekNum] || 0;
                    return (
                      <th
                        key={`w-${w.weekNum}`}
                        className={`border border-slate-300 text-center font-bold ${
                          fitMode ? 'px-0.5 py-1' : 'px-1.5 py-1 min-w-[104px]'
                        } ${
                          isCur
                            ? 'bg-indigo-600 text-white'
                            : w.holiday
                            ? 'bg-orange-200 text-orange-950'
                            : hrs > 40
                            ? 'bg-rose-100 text-rose-900'
                            : 'bg-slate-100 text-slate-800'
                        }`}
                        title={`Tuần ${w.displayWeek ?? w.weekNum}: ${w.startDay}/${w.month} – ${w.endDay}/${w.end.getMonth() + 1} (${hrs}G)`}
                      >
                        <div>{fitMode ? `T${w.displayWeek ?? w.weekNum}` : `Tuần ${w.displayWeek ?? w.weekNum}`}</div>
                        <div
                          className={`text-[8.5px] font-semibold leading-tight ${
                            isCur ? 'text-indigo-100' : 'text-slate-500'
                          }`}
                        >
                          {w.holiday ? 'TVH' : hrs > 0 ? `${hrs}G` : '—'}
                        </div>
                      </th>
                    );
                  })}
                </tr>
                <tr>
                  {weeks.map((w) => (
                    <th
                      key={`d1-${w.weekNum}`}
                      className={`border border-slate-300 px-0.5 py-0.5 text-center font-medium ${
                        fitMode ? 'text-[8.5px]' : 'text-[9.5px]'
                      } ${w.holiday ? 'bg-orange-100 text-orange-900' : 'bg-indigo-50/70 text-slate-600'}`}
                    >
                      {fitMode
                        ? `${w.startDay}/${w.month}`
                        : `${String(w.startDay).padStart(2, '0')}/${String(w.month).padStart(2, '0')}`}
                    </th>
                  ))}
                </tr>
                <tr>
                  {weeks.map((w) => (
                    <th
                      key={`d2-${w.weekNum}`}
                      className={`border border-slate-300 px-0.5 py-0.5 text-center font-medium ${
                        fitMode ? 'text-[8.5px]' : 'text-[9.5px]'
                      } ${w.holiday ? 'bg-orange-100 text-orange-900' : 'bg-indigo-50/70 text-slate-600'}`}
                    >
                      {fitMode
                        ? `${w.endDay}/${w.end.getMonth() + 1}`
                        : `${String(w.endDay).padStart(2, '0')}/${String(w.end.getMonth() + 1).padStart(2, '0')}`}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rowDefs.map((row) => {
                  const runs = buildRowRuns(row.slotCode);
                  return (
                    <tr key={row.slotCode} className="hover:bg-slate-50/50">
                      <td
                        className={`sticky left-0 z-20 bg-slate-50 border border-slate-300 text-center font-bold text-slate-800 whitespace-nowrap ${
                          fitMode ? 'px-0.5 py-1.5' : 'px-2 py-2'
                        }`}
                      >
                        {fitMode ? row.dayShort : row.dayFull}
                      </td>
                      <td
                        className={`sticky z-20 bg-white border border-slate-300 text-center whitespace-nowrap ${
                          fitMode ? 'left-[34px] px-0.5 py-1.5' : 'left-[56px] px-1.5 py-2'
                        }`}
                      >
                        <div className="font-bold text-slate-700">{row.sessLabel}</div>
                        <div className="text-[8.5px] text-slate-400">{row.periods}</div>
                      </td>

                      {runs.map((run) => {
                        const key = `${row.slotCode}-${run.startWeek}-${run.endWeek}`;
                        const isConflict = run.entries.length > 1;

                        if (run.holiday) {
                          return (
                            <td
                              key={key}
                              colSpan={run.span}
                              className="border border-slate-200 bg-orange-100/75 text-center text-[8.5px] font-bold text-orange-800 px-0.5"
                              title={run.holiday.label}
                            >
                              {fitMode ? 'TVH' : run.holiday.label?.slice(0, 12) || 'Nghỉ'}
                            </td>
                          );
                        }

                        if (run.dayOffLabel) {
                          const affectedNames = run.entries
                            .map((x) => `${x.assignment.className} (${x.assignment.subject})`)
                            .join(', ');
                          return (
                            <td
                              key={key}
                              colSpan={run.span}
                              className="border border-slate-200 bg-amber-50/90 align-middle p-0.5 text-center"
                              title={`NGHỈ LỄ (KHÔNG DẠY): ${run.dayOffLabel}${affectedNames ? `\nBuổi nghỉ của: ${affectedNames} (đã tính bù vào lịch)` : ''}`}
                            >
                              <div className="px-1 py-0.5 rounded bg-amber-200 text-amber-950 text-[8.5px] font-extrabold leading-tight">
                                {fitMode ? 'Nghỉ lễ' : `Nghỉ: ${run.dayOffLabel}`}
                              </div>
                              {run.entries.length > 0 && (
                                <div className="mt-0.5 text-[8px] text-amber-800/75 line-through truncate">
                                  {run.entries[0].assignment.className}
                                </div>
                              )}
                            </td>
                          );
                        }

                        return (
                          <td
                            key={key}
                            colSpan={run.span}
                            className={`border border-slate-200 align-middle ${
                              fitMode ? 'p-0.5' : 'p-1 align-top'
                            } ${isConflict ? 'bg-rose-50' : ''}`}
                          >
                            <div className="space-y-1">
                              {run.entries.map((item, eIdx) => {
                                const weekOffset = Number(data.calendar?.weekNumberOffset) || 0;
                                const dStart = run.startWeek + weekOffset;
                                const dEnd = run.endWeek + weekOffset;
                                const weekBadge =
                                  run.span > 1 ? `T${dStart}–${dEnd}` : `T${dStart}`;
                                const coLabel =
                                  item.coTeachers && item.coTeachers.length > 1
                                    ? item.coTeachers
                                        .map((ct) => `${teacherMap[ct.teacherId]?.shortName || ct.teacherId} (${ct.hours}G)`)
                                        .join(' + ')
                                    : '';
                                return (
                                  <button
                                    key={`${item.assignment.id}-${eIdx}`}
                                    type="button"
                                    onClick={() => {
                                      if (onEditAssignment) {
                                        onClose();
                                        onEditAssignment(item.assignment);
                                      }
                                    }}
                                    title={`${weekBadge} (${row.dayFull} ${row.sessLabel})\n${item.assignment.className} (Nhóm ${item.assignment.group}) — ${item.assignment.subject}\nPhòng: ${item.effectiveRoom || 'Chưa xếp'}${item.isRoomOverride ? ' (đổi phòng riêng chặng này)' : ''}${coLabel ? `\nĐồng giảng nối tiếp: ${coLabel}` : ''}${item.isPaired && !coLabel ? `\nĐứng tên HĐ: ${teacherMap[item.assignment.teacherId]?.name || item.assignment.teacherId}` : ''}\nBấm để mở sửa phân công`}
                                    className={`w-full text-left rounded-md border transition hover:brightness-95 cursor-pointer leading-tight overflow-hidden ${
                                      fitMode ? 'px-1.5 py-1' : 'p-1.5 rounded-lg'
                                    } ${
                                      isConflict
                                        ? 'bg-rose-100 border-rose-400 text-rose-950'
                                        : item.colorClass
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-1 font-extrabold text-[9.5px]">
                                      <span className="truncate">
                                        {item.assignment.className}
                                        {Number(item.assignment.group) > 1 ? ` N${item.assignment.group}` : ''}
                                      </span>
                                      {item.effectiveRoom && (
                                        <span
                                          className={`px-1 rounded font-mono text-[8.5px] shrink-0 ${
                                            item.isRoomOverride
                                              ? 'bg-amber-500 text-white'
                                              : 'bg-white/85 text-slate-800 border border-slate-300/60'
                                          }`}
                                        >
                                          {fitMode && run.span === 1 ? item.effectiveRoom : `P.${item.effectiveRoom}`}
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[9.5px] font-medium truncate mt-0.5 flex items-center gap-1">
                                      <span className="truncate">{item.assignment.subject}</span>
                                      {coLabel && (
                                        <span className="shrink-0 px-1 py-0 rounded bg-violet-600 text-white text-[8px] font-bold">
                                          ĐG
                                        </span>
                                      )}
                                    </div>
                                    {(run.span > 1 || !fitMode) && (
                                      <div className="flex items-center justify-between gap-1 text-[8.5px] opacity-75 mt-0.5">
                                        <span className="font-mono font-semibold">
                                          {run.span > 1 ? `${weekBadge} (${run.span}T)` : ''}
                                        </span>
                                        {item.isPaired && (
                                          <span className="italic truncate">
                                            HĐ: {teacherMap[item.assignment.teacherId]?.shortName || item.assignment.teacherId}
                                          </span>
                                        )}
                                      </div>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer Summary */}
        <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-3 text-slate-700">
            <span>
              Môn đang xếp: <strong>{activeCourses.length}</strong>
            </span>
            <span>•</span>
            <span>
              Tổng buổi: <strong>{totalSessions} buổi</strong> ({totalSessions * 4}G)
            </span>
            <span>•</span>
            <span>
              Cao điểm tuần:{' '}
              <strong className={peakWeekHours > 40 ? 'text-rose-600' : 'text-slate-900'}>
                {peakWeekHours}G/tuần
              </strong>
            </span>
            <span>•</span>
            {conflictCells === 0 ? (
              <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" /> 0 buổi trùng lịch
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-rose-700 font-bold">
                <AlertTriangle className="w-3.5 h-3.5" /> {conflictCells} ô bị trùng lịch!
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <span className="px-1.5 py-0.5 rounded bg-amber-500 text-white font-mono text-[9.5px] font-bold">
                P.3.5
              </span>
              = Đổi phòng riêng theo chặng
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
