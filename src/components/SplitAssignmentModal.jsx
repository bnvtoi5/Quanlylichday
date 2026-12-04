import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, GitFork, GitMerge, Plus, Trash2, X } from 'lucide-react';
import {
  buildMultiHandoffSegments,
  expandSegmentAvoidingHolidays,
  getHoursFromSlot,
  smartWeekCount,
} from '../utils/calendar';

/**
 * Distribute combined LT & TH across N teachers proportionally to their assigned hours,
 * guaranteeing sum(LT_i) === totalLT and sum(TH_i) === totalTH for official Excel sheets.
 */
function distributeLtThMulti(totalLT, totalTH, hoursList) {
  let remLT = Number(totalLT) || 0;
  let remTH = Number(totalTH) || 0;
  return hoursList.map((rawH, idx) => {
    const h = Math.max(0, Number(rawH) || 0);
    if (idx === hoursList.length - 1) {
      return {
        lt: Math.round(remLT * 100) / 100,
        th: Math.round(remTH * 100) / 100,
      };
    }
    const takeLT = Math.min(remLT, h);
    const takeTH = Math.min(remTH, Math.round((h - takeLT) * 100) / 100);
    remLT = Math.round((remLT - takeLT) * 100) / 100;
    remTH = Math.round((remTH - takeTH) * 100) / 100;
    return {
      lt: Math.round(takeLT * 100) / 100,
      th: Math.round(takeTH * 100) / 100,
    };
  });
}

function getMainBatchForTeacher(teacher, batches, fallbackBatchId) {
  if (!teacher) return fallbackBatchId;
  const mainForType = batches.find((b) => b.type === teacher.type && !b.isSupplement);
  if (mainForType) return mainForType.id;
  const anyForType = batches.find((b) => b.type === teacher.type);
  return anyForType?.id || fallbackBatchId;
}

/**
 * Unified Co-Teaching Manager:
 * - Auto-detects all active co-teachers currently sharing (className, group, subject)
 * - Supports 2, 3, 4... teachers seamlessly with mid-week handoff (or parallel slots)
 * - Allows 1-click "Hủy đồng giảng (Gộp về 1 GV)" to merge back cleanly!
 */
export default function SplitAssignmentModal({ data, assignment, onClose, onConfirm }) {
  // Find ALL active sibling rows belonging to the exact same (className, group, subject)
  const siblingRows = useMemo(() => {
    const normSubj = assignment.subject.trim().toLowerCase();
    return data.assignments.filter(
      (a) =>
        a.activeInProgress &&
        a.className === assignment.className &&
        Number(a.group) === Number(assignment.group) &&
        a.subject.trim().toLowerCase() === normSubj
    );
  }, [data.assignments, assignment]);

  const isAlreadyCoTeaching = siblingRows.length > 1;
  const baseTemplate = siblingRows[0] || assignment;

  const totalLT = useMemo(
    () => siblingRows.reduce((s, r) => s + (Number(r.theoryHours) || 0), 0),
    [siblingRows]
  );
  const totalTH = useMemo(
    () => siblingRows.reduce((s, r) => s + (Number(r.practiceHours) || 0), 0),
    [siblingRows]
  );
  const totalHours = Math.round((totalLT + totalTH) * 100) / 100;

  const origStartWeek = useMemo(() => {
    const starts = siblingRows
      .flatMap((r) => (r.segments || []).map((s) => Number(s.startWeek) || 1))
      .filter((n) => n > 0);
    return starts.length ? Math.min(...starts) : 1;
  }, [siblingRows]);

  const defaultSlot = (baseTemplate.scheduleSlot || '').split(';')[0]?.trim() || 'S2,3';
  const defaultHpw =
    baseTemplate.segments?.[0]?.hoursPerWeek || getHoursFromSlot(defaultSlot) || 8;

  const [startWeek, setStartWeek] = useState(origStartWeek);
  const [layoutMode, setLayoutMode] = useState('sequential'); // 'sequential' | 'parallel'

  // Initialize entries: if already 2+ co-teachers load them all; if 1 teacher start with 2 rows (50/50)
  const [entries, setEntries] = useState(() => {
    if (siblingRows.length > 1) {
      return siblingRows.map((r) => ({
        existingId: r.id,
        teacherId: r.teacherId,
        hours: (Number(r.theoryHours) || 0) + (Number(r.practiceHours) || 0),
        slot: (r.scheduleSlot || '').split(';')[0]?.trim() || defaultSlot,
        batchId: r.batchId,
      }));
    }
    const otherT = data.teachers.find((t) => t.id !== assignment.teacherId) || data.teachers[0];
    const hA = Math.round(totalHours / 2);
    const hB = Math.round((totalHours - hA) * 100) / 100;
    return [
      {
        existingId: assignment.id,
        teacherId: assignment.teacherId,
        hours: hA,
        slot: defaultSlot,
        batchId: assignment.batchId,
      },
      {
        existingId: null,
        teacherId: otherT?.id || assignment.teacherId,
        hours: hB,
        slot: defaultSlot,
        batchId: null,
      },
    ];
  });

  const teacherMap = useMemo(
    () => Object.fromEntries(data.teachers.map((t) => [t.id, t])),
    [data.teachers]
  );

  const sumAssigned = useMemo(
    () => Math.round(entries.reduce((s, e) => s + (Number(e.hours) || 0), 0) * 100) / 100,
    [entries]
  );
  const diffHours = Math.round((totalHours - sumAssigned) * 100) / 100;
  const isSumExact = Math.abs(diffHours) < 0.01 && entries.every((e) => Number(e.hours) > 0);

  const updateEntry = (idx, key, val) => {
    setEntries((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        if (key === 'hours') {
          return { ...item, hours: Math.max(0, Number(val) || 0) };
        }
        return { ...item, [key]: val };
      })
    );
  };

  const addCoTeacher = () => {
    const usedIds = new Set(entries.map((e) => e.teacherId));
    const nextT = data.teachers.find((t) => !usedIds.has(t.id)) || data.teachers[0];
    // Take small default slice from last entry if possible so sum stays exact
    setEntries((prev) => {
      const copy = prev.map((e) => ({ ...e }));
      const last = copy[copy.length - 1];
      let give = 0;
      if (diffHours > 0) {
        give = diffHours;
      } else if (last && last.hours > 4) {
        give = Math.round((last.hours / 2) * 2) / 2;
        last.hours = Math.round((last.hours - give) * 100) / 100;
      }
      copy.push({
        existingId: null,
        teacherId: nextT?.id || baseTemplate.teacherId,
        hours: give,
        slot: last?.slot || defaultSlot,
        batchId: null,
      });
      return copy;
    });
  };

  const removeCoTeacher = (idx) => {
    if (entries.length <= 2) return;
    setEntries((prev) => {
      const removedHours = Number(prev[idx].hours) || 0;
      const next = prev.filter((_, i) => i !== idx);
      // Refund removed hours to first teacher so total stays balanced
      next[0] = {
        ...next[0],
        hours: Math.round(((Number(next[0].hours) || 0) + removedHours) * 100) / 100,
      };
      return next;
    });
  };

  const balanceLastTeacher = () => {
    if (!entries.length) return;
    setEntries((prev) => {
      const copy = prev.map((e) => ({ ...e }));
      const othersSum = copy
        .slice(0, -1)
        .reduce((s, e) => s + (Number(e.hours) || 0), 0);
      const rem = Math.max(0, Math.round((totalHours - othersSum) * 100) / 100);
      copy[copy.length - 1].hours = rem;
      return copy;
    });
  };

  // Compute live Gantt preview for all N entries
  const preview = useMemo(() => {
    if (layoutMode === 'sequential') {
      return buildMultiHandoffSegments(entries, startWeek, defaultHpw, data.calendar);
    } else {
      const segmentsList = entries.map((e) => {
        const hpw = getHoursFromSlot(e.slot) || 4;
        const wks = e.hours > 0 ? smartWeekCount(e.hours, hpw) : 1;
        return expandSegmentAvoidingHolidays(startWeek, wks, hpw, data.calendar, e.slot);
      });
      return { segmentsList, handoffs: [] };
    }
  }, [entries, startWeek, defaultHpw, layoutMode, data.calendar]);

  // Cancel co-teaching & merge all hours back into 1 single teacher!
  const handleCancelCoTeaching = (keepTeacherId) => {
    const keepTeacher = teacherMap[keepTeacherId];
    const keepSlot =
      entries.find((e) => e.teacherId === keepTeacherId)?.slot || defaultSlot;
    const hpw = getHoursFromSlot(keepSlot) || defaultHpw;
    const wks = smartWeekCount(totalHours, hpw);
    const mergedSegs = expandSegmentAvoidingHolidays(startWeek, wks, hpw, data.calendar, keepSlot);
    const batchId = getMainBatchForTeacher(keepTeacher, data.batches, baseTemplate.batchId);

    const mergedRow = {
      ...baseTemplate,
      teacherId: keepTeacherId,
      originalTeacherShort: keepTeacher?.shortName || baseTemplate.originalTeacherShort,
      batchId,
      theoryHours: totalLT,
      practiceHours: totalTH,
      scheduleSlot: keepSlot,
      segments: mergedSegs,
      changeNote: '',
      isTeacherChanged: false,
      activeInProgress: true,
      supersededByBatchId: null,
    };

    onConfirm(
      siblingRows.map((r) => r.id),
      [mergedRow],
      `Đã hủy đồng giảng — gộp toàn bộ ${totalHours} giờ về ${keepTeacher?.name || '1 GV'}!`
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isSumExact) return;

    const ltThParts = distributeLtThMulti(
      totalLT,
      totalTH,
      entries.map((x) => x.hours)
    );

    const nextRows = entries.map((entry, idx) => {
      const t = teacherMap[entry.teacherId];
      const existing = entry.existingId
        ? siblingRows.find((r) => r.id === entry.existingId)
        : null;
      const batchId =
        existing?.batchId && existing.teacherId === entry.teacherId
          ? existing.batchId
          : getMainBatchForTeacher(t, data.batches, baseTemplate.batchId);

      return {
        ...(existing || baseTemplate),
        id: existing ? existing.id : `asgn-split-${Date.now()}-${idx}`,
        teacherId: entry.teacherId,
        originalTeacherShort: t?.shortName || baseTemplate.originalTeacherShort,
        batchId,
        theoryHours: ltThParts[idx].lt,
        practiceHours: ltThParts[idx].th,
        scheduleSlot: entry.slot,
        segments: preview.segmentsList[idx] || [],
        absences: existing ? existing.absences || [] : [],
        activeInProgress: true,
        supersededByBatchId: null,
        changeNote: existing ? existing.changeNote || '' : '',
      };
    });

    onConfirm(
      siblingRows.map((r) => r.id),
      nextRows,
      `Đã lưu đồng giảng ${entries.length} GV (tổng ${totalHours} giờ)!`
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-indigo-50 border-b border-indigo-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
              <GitFork className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-bold text-base text-slate-900">
                {isAlreadyCoTeaching
                  ? `Quản lý Đồng giảng (${siblingRows.length} GV đang cùng dạy)`
                  : 'Chia môn Đồng giảng (2, 3, 4+ GV)'}
              </h3>
              <p className="text-xs text-indigo-900">
                Gom trọn tất cả GV cùng dạy môn này — tự nối đuôi chuyển giao giữa tuần hoặc hủy đồng giảng gộp về 1 GV
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-indigo-100 text-indigo-900 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 text-xs">
          {/* Course Summary + Cancel Co-teaching Banner */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-bold text-sm text-slate-900">
                {baseTemplate.subject} — {baseTemplate.className} (Nhóm {baseTemplate.group})
              </div>
              <div className="text-slate-500 mt-0.5">
                Phòng {baseTemplate.room || '—'} · Tổng giờ cả môn:{' '}
                <strong className="text-slate-900">{totalHours} giờ</strong>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-[11px] font-semibold text-slate-600">Bắt đầu Tuần:</label>
              <input
                type="number"
                min="1"
                max={data.calendar.totalWeeks || 35}
                value={startWeek}
                onChange={(e) => setStartWeek(Math.max(1, Number(e.target.value) || 1))}
                className="w-16 px-2 py-1 border border-slate-200 rounded-lg bg-white font-mono font-bold text-center"
              />
            </div>
          </div>

          {/* 1-click Cancel Co-teaching section (only shown when currently 2+ teachers) */}
          {isAlreadyCoTeaching && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2">
              <div className="text-amber-950">
                <div className="font-bold flex items-center gap-1.5">
                  <GitMerge className="w-4 h-4 text-amber-700" />
                  Muốn hủy đồng giảng & gộp toàn bộ {totalHours}G về 1 GV duy nhất?
                </div>
                <div className="text-[11px] text-amber-800">
                  Bấm chọn GV sẽ nhận trọn môn (các dòng tách thừa sẽ tự gộp gọn lại):
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {siblingRows.map((r) => {
                  const t = teacherMap[r.teacherId];
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        if (
                          window.confirm(
                            `Hủy đồng giảng và gộp toàn bộ ${totalHours} giờ môn "${baseTemplate.subject}" về một mình "${t?.name}"?`
                          )
                        ) {
                          handleCancelCoTeaching(r.teacherId);
                        }
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-amber-100 border border-amber-300 text-amber-950 font-bold text-[11px] cursor-pointer"
                    >
                      Gộp về {t?.shortName || t?.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Co-teachers list (2, 3, 4... GV) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800">
                Danh sách GV đồng giảng ({entries.length} người — tự ghi vào Bản chính theo loại GV)
              </span>
              <button
                type="button"
                onClick={addCoTeacher}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Thêm GV thứ {entries.length + 1}
              </button>
            </div>

            <div className="space-y-2">
              {entries.map((entry, idx) => {
                const pct = totalHours > 0 ? Math.round(((Number(entry.hours) || 0) / totalHours) * 1000) / 10 : 0;
                const tObj = teacherMap[entry.teacherId];
                const bObj = data.batches.find(
                  (b) => b.id === getMainBatchForTeacher(tObj, data.batches, baseTemplate.batchId)
                );
                return (
                  <div
                    key={idx}
                    className="grid grid-cols-12 gap-2 items-center bg-slate-50 p-2.5 rounded-xl border border-slate-200"
                  >
                    <div className="col-span-1 text-center font-extrabold text-indigo-700">
                      #{idx + 1}
                    </div>
                    <div className="col-span-5">
                      <select
                        value={entry.teacherId}
                        onChange={(e) => updateEntry(idx, 'teacherId', e.target.value)}
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white font-medium"
                      >
                        {data.teachers.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name} ({t.type === 'co_huu' ? 'Cơ hữu' : t.type === 'hop_dong' ? 'HĐ' : 'Khác'})
                          </option>
                        ))}
                      </select>
                      <div className="text-[10px] text-slate-400 mt-0.5 truncate">
                        → {bObj?.name || 'Bản chính'}
                      </div>
                    </div>
                    <div className="col-span-3">
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min="0.5"
                          max={totalHours}
                          step="0.5"
                          value={entry.hours}
                          onChange={(e) => updateEntry(idx, 'hours', e.target.value)}
                          className="w-full px-2 py-1.5 border border-indigo-200 rounded-lg bg-white font-mono font-bold text-center"
                        />
                        <span className="text-slate-500 font-semibold shrink-0">G</span>
                      </div>
                      <div className="text-[10px] text-indigo-600 font-mono text-center mt-0.5">
                        {pct}%
                      </div>
                    </div>
                    <div className="col-span-2">
                      <input
                        value={entry.slot}
                        onChange={(e) => updateEntry(idx, 'slot', e.target.value)}
                        placeholder="S2,3"
                        title="Buổi dạy riêng của GV này"
                        className="w-full px-2 py-1.5 border border-slate-200 rounded-lg bg-white font-mono text-center font-semibold text-indigo-800"
                      />
                      <div className="text-[10px] text-slate-400 text-center mt-0.5">
                        {getHoursFromSlot(entry.slot) || defaultHpw}G/tuần
                      </div>
                    </div>
                    <div className="col-span-1 text-right">
                      {entries.length > 2 && (
                        <button
                          type="button"
                          onClick={() => removeCoTeacher(idx)}
                          title="Bỏ GV này (trả giờ về GV #1)"
                          className="p-1.5 rounded text-red-500 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Sum Validator Bar */}
            <div
              className={`p-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold ${
                isSumExact
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              <div className="flex items-center gap-1.5">
                {isSumExact ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-600" />
                )}
                <span>
                  Tổng đã chia: <strong className="font-mono">{sumAssigned}</strong> /{' '}
                  <strong className="font-mono">{totalHours}</strong> giờ
                  {!isSumExact && diffHours !== 0 && (
                    <> ({diffHours > 0 ? `còn thiếu ${diffHours}G` : `đang dư ${Math.abs(diffHours)}G`})</>
                  )}
                </span>
              </div>
              {!isSumExact && (
                <button
                  type="button"
                  onClick={balanceLastTeacher}
                  className="px-2.5 py-1 rounded-lg bg-white border border-red-300 text-red-700 hover:bg-red-100 font-bold cursor-pointer"
                >
                  Tự bù phần lệch vào GV #{entries.length}
                </button>
              )}
            </div>
          </div>

          {/* Layout mode */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setLayoutMode('sequential')}
              className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                layoutMode === 'sequential'
                  ? 'bg-indigo-50 border-indigo-400 text-indigo-950 font-bold'
                  : 'bg-white border-slate-200 text-slate-600'
              }`}
            >
              <div>Nối tiếp chuyển giao (Khuyên dùng)</div>
              <div className="text-[10px] font-normal opacity-80">
                Nối đuôi sát giữa tuần chuyển giao cho cả {entries.length} GV, không dư buổi
              </div>
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode('parallel')}
              className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                layoutMode === 'parallel'
                  ? 'bg-indigo-50 border-indigo-400 text-indigo-950 font-bold'
                  : 'bg-white border-slate-200 text-slate-600'
              }`}
            >
              <div>Song song (Xen kẽ buổi)</div>
              <div className="text-[10px] font-normal opacity-80">
                Cùng khung tuần, mỗi GV dạy riêng thứ/buổi khác nhau
              </div>
            </button>
          </div>

          {/* Live Gantt Chain Preview */}
          <div className="p-3 rounded-xl bg-slate-900 text-slate-100 space-y-1.5 text-[11px]">
            <div className="text-slate-400 font-semibold uppercase text-[10px]">
              Xem trước {entries.length} thanh Gantt sau khi lưu:
            </div>
            {entries.map((entry, idx) => {
              const t = teacherMap[entry.teacherId];
              const segs = preview.segmentsList[idx] || [];
              return (
                <div key={idx} className="flex items-center justify-between gap-2">
                  <span className="font-bold text-indigo-200 truncate">
                    #{idx + 1} {t?.name} ({entry.hours}G · {entry.slot})
                  </span>
                  <span className="font-mono bg-indigo-500/30 border border-indigo-400/50 px-2 py-0.5 rounded whitespace-nowrap">
                    {segs.map((s) => s.label).join(' + ') || '—'}
                  </span>
                </div>
              );
            })}
            {preview.handoffs?.length > 0 && (
              <div className="pt-1 border-t border-slate-700 text-amber-300 text-[10.5px] space-y-0.5">
                {preview.handoffs.map((h, i) => (
                  <div key={i}>
                    ↔ Chuyển giao trong <strong>Tuần {h.week}</strong>: GV #{h.fromIdx + 1} nốt{' '}
                    <strong>{h.prevHours}G</strong> → GV #{h.toIdx + 1} tiếp <strong>{h.nextHours}G</strong>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-slate-100 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 font-semibold cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="submit"
              disabled={!isSumExact}
              className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-bold shadow-xs cursor-pointer"
            >
              Lưu phân chia đồng giảng ({entries.length} GV)
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
