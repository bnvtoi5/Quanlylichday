import React, { useMemo, useState } from 'react';
import { AlertTriangle, CalendarDays, CheckCircle2, Layers, X } from 'lucide-react';
import {
  buildWeeks,
  getRoomForSegment,
  getSlotForSegment,
  parseScheduleSlots,
} from '../utils/calendar';

const DAYS = [
  { day: 2, label: 'Thứ 2' },
  { day: 3, label: 'Thứ 3' },
  { day: 4, label: 'Thứ 4' },
  { day: 5, label: 'Thứ 5' },
  { day: 6, label: 'Thứ 6' },
  { day: 7, label: 'Thứ 7' },
];

const SESSIONS = [
  { key: 'S', label: 'Sáng', periods: 'T1–4' },
  { key: 'C', label: 'Chiều', periods: 'T7–10' },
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

  // Build lookup: cellKey ("w-S2") -> array of entries { assignment, seg, effectiveRoom, isRoomOverride, isPaired }
  const { cellMap, weekHours, courseColors, totalSessions, conflictCells, activeCourses } = useMemo(() => {
    const courses = (data.assignments || []).filter((a) => {
      if (!a.activeInProgress || a.status === 'transfer') return false;
      if (a.teacherId === teacherId) return true;
      if (includeRealTeacher && a.realTeacherId === teacherId) return true;
      return false;
    });

    // Assign stable pastel color per (className, group, subject)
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
            if (!map.has(key)) map.set(key, []);
            const arr = map.get(key);
            // Deduplicate co-teaching siblings of exact same class+group+subject in the same slot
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
                colorClass: colorMap.get(`${a.className}||${a.group}||${a.subject}`) || CARD_PALETTES[0],
              });
              wHours[w] = (wHours[w] || 0) + 4;
              sessCount++;
            }
          }
        }
      });
    }

    let cCells = 0;
    for (const arr of map.values()) {
      if (arr.length > 1) cCells++;
    }

    return {
      cellMap: map,
      weekHours: wHours,
      courseColors: colorMap,
      totalSessions: sessCount,
      conflictCells: cCells,
      activeCourses: courses,
    };
  }, [data.assignments, teacherId, includeRealTeacher, weeks]);

  // Day-off lookup by `${week}-${S|C}${day}`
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

  const peakWeekHours = useMemo(() => {
    const vals = Object.values(weekHours);
    return vals.length ? Math.max(...vals) : 0;
  }, [weekHours]);

  // Filter rows to hide completely unused day-sessions? No — keep all 6 days (S/C) like Phòng Đào Tạo, or toggle!
  const [compactEmptyRows, setCompactEmptyRows] = useState(false);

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
          all.push({ ...d, ...s, slotCode });
        }
      }
    }
    return all;
  }, [weeks.length, cellMap, compactEmptyRows]);

  const selectableTeachers = useMemo(
    () => (data.teachers || []).filter((t) => t.type !== 'chuyen'),
    [data.teachers]
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-[96vw] max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 bg-slate-50/90 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <CalendarDays className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900 truncate">
                  Lịch chi tiết GV — {activeTeacher?.name || teacherId}
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800">
                  {data.meta.semesterLabel} · {data.meta.academicYear}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Góc nhìn lưới Thứ × Buổi × Tuần (giống bảng Phòng Đào Tạo) · Bấm vào ô môn học để sửa nhanh buổi/phòng từng chặng.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
                {includeRealTeacher ? 'Đang gộp GV thực dạy' : 'Chỉ môn đứng tên'}
              </button>
            )}

            <button
              type="button"
              onClick={() => setCompactEmptyRows((v) => !v)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                compactEmptyRows
                  ? 'bg-indigo-50 border-indigo-300 text-indigo-800'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
              title="Ẩn các hàng Thứ/Buổi hoàn toàn trống suốt học kỳ"
            >
              {compactEmptyRows ? 'Hiện đủ Thứ 2–7' : 'Thu gọn hàng trống'}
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
        <div className="flex-1 overflow-auto p-3 bg-white">
          {rowDefs.length === 0 ? (
            <div className="py-16 text-center text-slate-400 text-sm">
              Giáo viên này chưa có buổi dạy nào được xếp lịch trong học kỳ.
            </div>
          ) : (
            <table className="border-collapse text-[11px] w-max min-w-full">
              <thead>
                <tr>
                  <th
                    rowSpan={3}
                    className="sticky left-0 z-30 bg-slate-100 border border-slate-300 px-2 py-1.5 text-center font-bold text-slate-700 w-14"
                  >
                    Thứ
                  </th>
                  <th
                    rowSpan={3}
                    className="sticky left-[56px] z-30 bg-slate-100 border border-slate-300 px-2 py-1.5 text-center font-bold text-slate-700 w-16"
                  >
                    Buổi
                  </th>
                  {weeks.map((w) => {
                    const isCur = w.weekNum === Number(data.meta.currentWeek);
                    const hrs = weekHours[w.weekNum] || 0;
                    return (
                      <th
                        key={`w-${w.weekNum}`}
                        className={`border border-slate-300 px-1.5 py-1 text-center font-bold min-w-[104px] ${
                          isCur
                            ? 'bg-indigo-600 text-white'
                            : w.holiday
                            ? 'bg-orange-200 text-orange-950'
                            : hrs > 40
                            ? 'bg-rose-100 text-rose-900'
                            : 'bg-slate-100 text-slate-800'
                        }`}
                      >
                        <div>Tuần {w.weekNum}</div>
                        <div className={`text-[9.5px] font-semibold ${isCur ? 'text-indigo-100' : 'text-slate-500'}`}>
                          {w.holiday ? 'Nghỉ/TVH' : hrs > 0 ? `${hrs}G` : '—'}
                        </div>
                      </th>
                    );
                  })}
                </tr>
                <tr>
                  {weeks.map((w) => (
                    <th
                      key={`d1-${w.weekNum}`}
                      className={`border border-slate-300 px-1 py-0.5 text-center text-[9.5px] font-medium ${
                        w.holiday ? 'bg-orange-100 text-orange-900' : 'bg-indigo-50/70 text-slate-600'
                      }`}
                    >
                      {String(w.startDay).padStart(2, '0')}/{String(w.month).padStart(2, '0')}
                    </th>
                  ))}
                </tr>
                <tr>
                  {weeks.map((w) => (
                    <th
                      key={`d2-${w.weekNum}`}
                      className={`border border-slate-300 px-1 py-0.5 text-center text-[9.5px] font-medium ${
                        w.holiday ? 'bg-orange-100 text-orange-900' : 'bg-indigo-50/70 text-slate-600'
                      }`}
                    >
                      {String(w.endDay).padStart(2, '0')}/{String(w.end.getMonth() + 1).padStart(2, '0')}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rowDefs.map((row) => (
                  <tr key={row.slotCode} className="hover:bg-slate-50/60">
                    <td className="sticky left-0 z-20 bg-slate-50 border border-slate-300 px-2 py-2 text-center font-bold text-slate-800 whitespace-nowrap">
                      {row.label}
                    </td>
                    <td className="sticky left-[56px] z-20 bg-white border border-slate-300 px-1.5 py-2 text-center whitespace-nowrap">
                      <div className="font-bold text-slate-700">{row.key === 'S' ? 'Sáng' : 'Chiều'}</div>
                      <div className="text-[9px] text-slate-400">{row.periods}</div>
                    </td>
                    {weeks.map((w) => {
                      const cellKey = `${w.weekNum}-${row.slotCode}`;
                      const entries = cellMap.get(cellKey) || [];
                      const dayOffLabel = dayOffMap.get(cellKey);
                      const isConflict = entries.length > 1;

                      if (w.holiday) {
                        return (
                          <td
                            key={cellKey}
                            className="border border-slate-200 bg-orange-100/70 text-center text-[9.5px] font-semibold text-orange-800 px-1"
                          >
                            {w.holiday.label?.slice(0, 12) || 'Nghỉ'}
                          </td>
                        );
                      }

                      return (
                        <td
                          key={cellKey}
                          className={`border border-slate-200 p-1 align-top ${
                            isConflict
                              ? 'bg-rose-50'
                              : dayOffLabel
                              ? 'bg-amber-50/70'
                              : ''
                          }`}
                        >
                          {dayOffLabel && (
                            <div
                              className="mb-1 px-1 py-0.5 rounded bg-amber-200/80 text-amber-950 text-[9px] font-bold text-center truncate"
                              title={dayOffLabel}
                            >
                              Lễ: {dayOffLabel}
                            </div>
                          )}
                          <div className="space-y-1">
                            {entries.map((item, eIdx) => (
                              <button
                                key={`${item.assignment.id}-${eIdx}`}
                                type="button"
                                onClick={() => {
                                  if (onEditAssignment) {
                                    onClose();
                                    onEditAssignment(item.assignment);
                                  }
                                }}
                                title={`${item.assignment.className} (Nhóm ${item.assignment.group}) — ${item.assignment.subject}\nPhòng: ${item.effectiveRoom || 'Chưa xếp'}${item.isRoomOverride ? ' (đổi phòng riêng chặng này)' : ''}\nBấm để mở sửa phân công`}
                                className={`w-full text-left p-1.5 rounded-lg border transition hover:brightness-95 cursor-pointer leading-tight ${
                                  isConflict
                                    ? 'bg-rose-100 border-rose-400 text-rose-950'
                                    : item.colorClass
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1 font-extrabold text-[10px]">
                                  <span className="truncate">
                                    {item.assignment.className}
                                    {Number(item.assignment.group) > 1 ? ` N${item.assignment.group}` : ''}
                                  </span>
                                  {item.effectiveRoom && (
                                    <span
                                      className={`px-1 py-0.2 rounded font-mono text-[9.5px] shrink-0 ${
                                        item.isRoomOverride
                                          ? 'bg-amber-500 text-white'
                                          : 'bg-white/80 text-slate-800 border border-slate-300/60'
                                      }`}
                                    >
                                      P.{item.effectiveRoom}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] font-medium truncate mt-0.5">
                                  {item.assignment.subject}
                                </div>
                                {item.isPaired && (
                                  <div className="text-[9px] text-slate-600 italic truncate mt-0.5">
                                    HĐ: {teacherMap[item.assignment.teacherId]?.shortName || item.assignment.teacherId}
                                  </div>
                                )}
                              </button>
                            ))}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer Summary */}
        <div className="px-4 sm:px-5 py-2.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-xs">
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
