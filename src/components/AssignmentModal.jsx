import React, { useMemo, useState } from 'react';
import { AlertTriangle, Calculator, CalendarOff, Info, Plus, Trash2, X } from 'lucide-react';
import {
  buildSegmentLabel,
  detectConflicts,
  getCourseDisruptions,
  getDefaultRoomsFromData,
  getHoursFromSlot,
  getRemainderInfo,
  getRequiredRoomType,
  getRoomForSegment,
  getSlotForSegment,
  parseScheduleSlots,
  smartAutoSplitSegments,
} from '../utils/calendar';

export default function AssignmentModal({
  data,
  editingAssignment, // null if adding new
  defaults = {},
  onClose,
  onSave,
}) {
  const isNew = !editingAssignment;

  const [form, setForm] = useState(() => {
    if (editingAssignment) {
      const segs = editingAssignment.segments?.length
        ? editingAssignment.segments.map((s, idx) => ({
            ...s,
            slot: s.slot || getSlotForSegment(editingAssignment, idx),
          }))
        : [{ startWeek: 1, endWeek: 9, weeks: 9, hoursPerWeek: 8, label: '9T x 8G = 72G', slot: editingAssignment.scheduleSlot || '' }];
      return { ...editingAssignment, segments: segs, absences: (editingAssignment.absences || []).map((a) => ({ ...a })) };
    }
    const defaultTeacherId = defaults.teacherId || data.teachers[0]?.id || '';
    const defaultTeacher = data.teachers.find((t) => t.id === defaultTeacherId);
    const defaultBatchId =
      defaults.batchId || defaultTeacher?.defaultBatchId || data.batches[0]?.id || '';
    return {
      id: `asgn-${Date.now()}`,
      className: defaults.className || data.classes[0] || '',
      group: 1,
      studentCount: 25,
      coefficient: 1,
      subject: '',
      theoryHours: 30,
      practiceHours: 45,
      room: '3.6',
      teacherId: defaultTeacherId,
      originalTeacherShort: defaultTeacher?.shortName || '',
      scheduleSlot: 'S2,3',
      teacherAvailableSlot: '',
      segments: [{ startWeek: 1, endWeek: 9, weeks: 9, hoursPerWeek: 8, label: '9T x 8G = 72G', slot: 'S2,3' }],
      absences: [],
      status: 'teaching',
      isTeacherChanged: false,
      changeNote: '',
      batchId: defaultBatchId,
      activeInProgress: true,
      supersededByBatchId: null,
    };
  });

  const syncCombinedSlot = (segs) => {
    const slots = segs.map((s) => (s.slot || '').trim()).filter(Boolean);
    if (slots.length === 0) return '';
    // Deduplicate only if all segments share identical slot
    const unique = [...new Set(slots)];
    return unique.length === 1 ? unique[0] : slots.join(';');
  };

  const updateField = (k, v) => {
    setForm((prev) => {
      const next = { ...prev, [k]: v };
      if (k === 'scheduleSlot') {
        const parts = v.split(';').map((s) => s.trim()).filter(Boolean);
        next.segments = prev.segments.map((seg, idx) => {
          const partSlot = parts.length > 1 ? parts[idx] || seg.slot : parts[0] || '';
          const derivedHpw = getHoursFromSlot(partSlot);
          const nextHpw = derivedHpw > 0 ? derivedHpw : seg.hoursPerWeek;
          return {
            ...seg,
            slot: partSlot,
            hoursPerWeek: nextHpw,
            label: buildSegmentLabel(seg.weeks, nextHpw),
          };
        });
      }
      return next;
    });
  };

  const updateSegment = (idx, key, rawVal) => {
    setForm((prev) => {
      const segs = prev.segments.map((s, i) => {
        if (i !== idx) return s;
        if (key === 'slot') {
          const derivedHpw = getHoursFromSlot(rawVal);
          const nextHpw = derivedHpw > 0 ? derivedHpw : s.hoursPerWeek;
          return {
            ...s,
            slot: rawVal,
            hoursPerWeek: nextHpw,
            label: buildSegmentLabel(s.weeks, nextHpw),
          };
        }
        if (key === 'room') {
          const trimmed = String(rawVal || '').trim();
          const next = { ...s };
          if (trimmed) next.room = trimmed;
          else delete next.room;
          return next;
        }
        const next = { ...s, [key]: key === 'label' ? rawVal : Number(rawVal) || 0 };
        if (key === 'startWeek' || key === 'weeks') {
          const sw = Math.max(1, Number(next.startWeek) || 1);
          const wks = Math.max(1, Number(next.weeks) || 1);
          next.endWeek = sw + wks - 1;
          next.label = buildSegmentLabel(wks, next.hoursPerWeek);
        } else if (key === 'endWeek') {
          const sw = Math.max(1, Number(next.startWeek) || 1);
          const ew = Math.max(sw, Number(next.endWeek) || sw);
          next.weeks = ew - sw + 1;
          next.label = buildSegmentLabel(next.weeks, next.hoursPerWeek);
        } else if (key === 'hoursPerWeek') {
          next.label = buildSegmentLabel(next.weeks, next.hoursPerWeek);
        }
        return next;
      });
      const combinedSlot = key === 'slot' ? syncCombinedSlot(segs) : prev.scheduleSlot;
      return { ...prev, segments: segs, scheduleSlot: combinedSlot };
    });
  };

  const addSegment = () => {
    const last = form.segments[form.segments.length - 1];
    const nextStart = last ? (last.endWeek || 1) + 1 : 1;
    const defaultSlot = last?.slot || form.scheduleSlot?.split(';')[0] || 'SC7';
    const defaultHpw = getHoursFromSlot(defaultSlot) || 8;
    setForm((prev) => {
      const nextSegs = [
        ...prev.segments,
        {
          startWeek: nextStart,
          endWeek: nextStart + 3,
          weeks: 4,
          hoursPerWeek: defaultHpw,
          label: buildSegmentLabel(4, defaultHpw),
          slot: defaultSlot,
        },
      ];
      return {
        ...prev,
        segments: nextSegs,
        scheduleSlot: syncCombinedSlot(nextSegs) || prev.scheduleSlot,
      };
    });
  };

  const removeSegment = (idx) => {
    setForm((prev) => {
      const nextSegs = prev.segments.filter((_, i) => i !== idx);
      return {
        ...prev,
        segments: nextSegs,
        scheduleSlot: syncCombinedSlot(nextSegs) || prev.scheduleSlot,
      };
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.subject.trim()) return;
    onSave({
      ...form,
      theoryHours: Number(form.theoryHours) || 0,
      practiceHours: Number(form.practiceHours) || 0,
      group: Number(form.group) || 1,
      studentCount: Number(form.studentCount) || 0,
      coefficient: Number(form.coefficient) || 1,
    });
  };

  const catalogRooms = useMemo(() => getDefaultRoomsFromData(data), [data]);
  const inferredRoomType = getRequiredRoomType(form);

  // Pre-compute active bookings of all OTHER assignments (excluding self & co-teaching siblings)
  const otherActiveBookings = useMemo(() => {
    const selfSubj = (form.subject || '').trim().toLowerCase();
    const list = [];
    for (const a of data.assignments || []) {
      if (!a.activeInProgress || a.status === 'transfer') continue;
      if (a.id === form.id) continue;
      if (
        a.className === form.className &&
        Number(a.group) === Number(form.group) &&
        (a.subject || '').trim().toLowerCase() === selfSubj
      ) {
        continue;
      }
      const segs = (a.segments || []).filter((s) => !s.isTransfer);
      segs.forEach((seg, idx) => {
        const rm = getRoomForSegment(a, idx);
        if (!rm || rm.toUpperCase() === 'VH') return;
        const slots = parseScheduleSlots(getSlotForSegment(a, idx));
        if (slots.size === 0) return;
        list.push({
          roomLower: rm.toLowerCase(),
          startWeek: Number(seg.startWeek) || 1,
          endWeek: Number(seg.endWeek) || 1,
          slots,
          className: a.className,
          group: a.group,
          subject: a.subject,
        });
      });
    }
    return list;
  }, [data.assignments, form.id, form.className, form.group, form.subject]);

  // Evaluate every catalog room's availability against a given array of { startWeek, endWeek, slot } segments
  const evaluateRoomsForSegments = (targetSegs) => {
    const parsedTargets = (targetSegs || [])
      .filter((s) => !s.isTransfer)
      .map((s) => ({
        startWeek: Number(s.startWeek) || 1,
        endWeek: Number(s.endWeek) || Number(s.startWeek) || 1,
        slots: parseScheduleSlots(s.slot || form.scheduleSlot || ''),
      }))
      .filter((t) => t.slots.size > 0);

    const hasSchedule = parsedTargets.length > 0;

    return catalogRooms.map((r) => {
      const rLower = (r.name || '').trim().toLowerCase();
      const matchesType = r.type === inferredRoomType || r.type === 'BOTH';
      if (!hasSchedule) {
        return { ...r, isFree: true, matchesType, conflictSummary: '' };
      }

      const hits = [];
      for (const b of otherActiveBookings) {
        if (b.roomLower !== rLower) continue;
        for (const t of parsedTargets) {
          const sw = Math.max(t.startWeek, b.startWeek);
          const ew = Math.min(t.endWeek, b.endWeek);
          if (sw > ew) continue;
          let overlapSlot = null;
          for (const sl of t.slots) {
            if (b.slots.has(sl)) {
              overlapSlot = sl;
              break;
            }
          }
          if (overlapSlot) {
            const wStr = sw === ew ? `T${sw}` : `T${sw}-${ew}`;
            hits.push(`${b.className} ${wStr}`);
            break;
          }
        }
      }

      const uniqueHits = [...new Set(hits)];
      return {
        ...r,
        isFree: uniqueHits.length === 0,
        matchesType,
        conflictSummary: uniqueHits.slice(0, 2).join(', ') + (uniqueHits.length > 2 ? '…' : ''),
      };
    });
  };

  // Main room availability checks all segments that inherit the main room (or all segments if none inherit)
  const mainRoomOptions = useMemo(() => {
    const inheriting = (form.segments || []).filter((s) => !s.isTransfer && !(s.room && s.room.trim()));
    return evaluateRoomsForSegments(inheriting.length > 0 ? inheriting : form.segments);
  }, [catalogRooms, otherActiveBookings, form.segments, form.scheduleSlot, inferredRoomType]);

  const totalHrs = (Number(form.theoryHours) || 0) + (Number(form.practiceHours) || 0);
  const plannedHrs = (form.segments || []).reduce(
    (s, seg) => s + (Number(seg.weeks) || 0) * (Number(seg.hoursPerWeek) || 0),
    0
  );
  const maxEndWeek = Math.max(0, ...(form.segments || []).map((s) => Number(s.endWeek) || 0));
  const exceedsSemester = maxEndWeek > (data.calendar.totalWeeks || 26);
  const remainderInfo = getRemainderInfo(form, data.calendar);
  const disruptions = getCourseDisruptions(form, data.calendar);

  const addAbsence = () => {
    const defaultW = form.segments?.[0]?.startWeek || data.meta.currentWeek || 1;
    setForm((prev) => ({
      ...prev,
      absences: [
        ...(prev.absences || []),
        {
          id: `abs-${Date.now()}`,
          week: defaultW,
          slot: 'S2',
          hours: 4,
          reason: '',
          madeUp: false,
          makeupNote: '',
        },
      ],
    }));
  };

  const updateAbsence = (idx, key, val) => {
    setForm((prev) => ({
      ...prev,
      absences: (prev.absences || []).map((ab, i) => {
        if (i !== idx) return ab;
        if (key === 'slot') {
          const hrs = getHoursFromSlot(val) || ab.hours || 4;
          return { ...ab, slot: val, hours: hrs };
        }
        return {
          ...ab,
          [key]:
            key === 'week' || key === 'hours'
              ? Number(val) || 0
              : val,
        };
      }),
    }));
  };

  const removeAbsence = (idx) => {
    setForm((prev) => ({
      ...prev,
      absences: (prev.absences || []).filter((_, i) => i !== idx),
    }));
  };

  // Live conflict check for the assignment currently being edited
  const liveConflicts = useMemo(() => {
    if (!form.activeInProgress) return [];
    const candidate = {
      ...form,
      theoryHours: Number(form.theoryHours) || 0,
      practiceHours: Number(form.practiceHours) || 0,
    };
    const merged = [
      ...data.assignments.filter((a) => a.id !== candidate.id),
      candidate,
    ];
    return detectConflicts(merged, data.teachers).filter(
      (c) => c.a.id === candidate.id || c.b.id === candidate.id
    );
  }, [form, data.assignments, data.teachers]);

  const runSmartSplit = () => {
    if (totalHrs <= 0) return;
    setForm((prev) => {
      const smartSegs = smartAutoSplitSegments(
        totalHrs,
        prev.segments,
        prev.scheduleSlot,
        data.calendar
      );
      return {
        ...prev,
        segments: smartSegs,
        scheduleSlot: syncCombinedSlot(smartSegs) || prev.scheduleSlot,
      };
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-lg text-slate-900">
              {isNew ? 'Thêm phân công giảng dạy mới' : 'Chỉnh sửa phân công giảng dạy'}
            </h3>
            <p className="text-xs text-slate-500">
              Cập nhật tại đây sẽ tự động đồng bộ Tiến độ lớp & Kế hoạch GV
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 text-xs">
          {/* Row 1: Subject & Class */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Tên môn học / Mô đun *</label>
              <input
                required
                value={form.subject}
                onChange={(e) => updateField('subject', e.target.value)}
                placeholder="VD: Lập trình Web, Cơ sở dữ liệu..."
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Lớp *</label>
              <input
                list="class-list-options"
                required
                value={form.className}
                onChange={(e) => updateField('className', e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <datalist id="class-list-options">
                {data.classes.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
          </div>

          {/* Row 2: Teacher & Batch */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Giáo viên giảng dạy *</label>
              <select
                value={form.teacherId}
                onChange={(e) => {
                  const t = data.teachers.find((x) => x.id === e.target.value);
                  updateField('teacherId', e.target.value);
                  if (t) {
                    updateField('originalTeacherShort', t.shortName);
                    if (isNew && t.defaultBatchId) updateField('batchId', t.defaultBatchId);
                  }
                }}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                {data.teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.type === 'co_huu' ? 'Cơ hữu' : t.type === 'hop_dong' ? 'Hợp đồng' : 'Khoa khác'})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Thuộc đợt nộp Phòng Đào tạo</label>
              <select
                value={form.batchId}
                onChange={(e) => updateField('batchId', e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                {data.batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 3: Hours, Room, Group, Student Count, Coef */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Giờ LT</label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={form.theoryHours}
                onChange={(e) => updateField('theoryHours', e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Giờ TH</label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={form.practiceHours}
                onChange={(e) => updateField('practiceHours', e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1 flex items-center justify-between">
                <span>Phòng</span>
                <button
                  type="button"
                  onClick={() => updateField('roomType', inferredRoomType === 'TH' ? 'LT' : 'TH')}
                  title="Loại phòng cần xếp (TH = Thực hành, LT = Lý thuyết). Bấm để đổi."
                  className={`px-1.5 py-0.2 rounded text-[9.5px] font-extrabold cursor-pointer ${
                    inferredRoomType === 'TH'
                      ? 'bg-sky-100 text-sky-800 border border-sky-300'
                      : 'bg-amber-100 text-amber-800 border border-amber-300'
                  }`}
                >
                  {inferredRoomType}
                </button>
              </label>
              <select
                value={form.room || ''}
                onChange={(e) => updateField('room', e.target.value)}
                className="w-full px-2 py-2 border border-slate-200 rounded-lg font-mono bg-white text-xs cursor-pointer"
                title="Chọn phòng học — hệ thống tự kiểm tra phòng đang trống theo đúng tuần & buổi của môn"
              >
                <option value="">— Chưa xếp —</option>
                {form.room &&
                  !mainRoomOptions.some(
                    (r) => r.name.toLowerCase() === String(form.room).trim().toLowerCase()
                  ) && <option value={form.room}>{form.room} (hiện tại)</option>}

                {mainRoomOptions.some((r) => r.isFree && r.matchesType) && (
                  <optgroup label={`✓ Đang trống (phòng ${inferredRoomType})`}>
                    {mainRoomOptions
                      .filter((r) => r.isFree && r.matchesType)
                      .map((r) => (
                        <option key={r.id || r.name} value={r.name}>
                          {r.name} ({r.type} · đang trống)
                        </option>
                      ))}
                  </optgroup>
                )}

                {mainRoomOptions.some((r) => r.isFree && !r.matchesType) && (
                  <optgroup label="Đang trống (khác loại TH/LT)">
                    {mainRoomOptions
                      .filter((r) => r.isFree && !r.matchesType)
                      .map((r) => (
                        <option key={r.id || r.name} value={r.name}>
                          {r.name} ({r.type} · đang trống)
                        </option>
                      ))}
                  </optgroup>
                )}

                {mainRoomOptions.some((r) => !r.isFree) && (
                  <optgroup label="⛔ Đang bận khung giờ này">
                    {mainRoomOptions
                      .filter((r) => !r.isFree)
                      .map((r) => (
                        <option key={r.id || r.name} value={r.name}>
                          {r.name} ({r.type} · bận: {r.conflictSummary})
                        </option>
                      ))}
                  </optgroup>
                )}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nhóm</label>
              <input
                type="number"
                min="1"
                value={form.group}
                onChange={(e) => updateField('group', e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Sỉ số</label>
              <input
                type="number"
                min="0"
                value={form.studentCount}
                onChange={(e) => updateField('studentCount', e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Hệ số</label>
              <input
                type="number"
                min="0.1"
                step="0.1"
                value={form.coefficient}
                onChange={(e) => updateField('coefficient', e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-lg font-mono"
              />
            </div>
          </div>

          {/* Row 4: Status & Slots */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Chế độ tiến độ môn</label>
              <select
                value={form.status === 'unscheduled' ? 'unscheduled' : form.status === 'transfer' ? 'transfer' : 'auto'}
                onChange={(e) => updateField('status', e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white font-medium"
              >
                <option value="auto">🔄 Tự động (Loading % theo Tuần hiện tại)</option>
                <option value="unscheduled">🟥 Chưa lên lịch (Viền nét đứt — chưa dạy)</option>
                <option value="transfer">🏫 Chuyển khoa khác</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Buổi dạy (Tiến độ ĐT)</label>
              <input
                value={form.scheduleSlot}
                onChange={(e) => updateField('scheduleSlot', e.target.value)}
                placeholder="VD: SC2,3,4 hoặc S5,6"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Lịch rảnh GV (cột GV Dạy bảng HĐ)
              </label>
              <input
                value={form.teacherAvailableSlot || ''}
                onChange={(e) => updateField('teacherAvailableSlot', e.target.value)}
                placeholder="VD: S2,3,4 hoặc C5,6"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
              />
            </div>
          </div>

          {/* Row 5: Gantt Segments */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-bold text-slate-800">
                  Thời gian bố trí giảng dạy (Môn: {totalHrs}G · Đã xếp: {plannedHrs}G)
                </span>
                <p className="text-[11px] text-slate-500">
                  Mỗi chặng có thể dùng buổi dạy khác nhau (VD: Chặng 1 <code className="bg-slate-200 px-1 rounded">C7</code> 4G/t → Chặng 2 <code className="bg-slate-200 px-1 rounded">SC7</code> 8G/t). Nút <strong>Tự chia tuần</strong> tự làm tròn chuẩn buổi, nhảy qua nghỉ Tết & tính nốt chặng cuối!
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={runSmartSplit}
                  title="Tự suy giờ từ buổi học, làm tròn chuẩn buổi (>=4t làm tròn lên), tự tách tránh kỳ nghỉ Tết và chia nốt phần còn lại vào chặng cuối"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold shadow-2xs cursor-pointer"
                >
                  <Calculator className="w-3.5 h-3.5" />
                  {form.segments.length > 1 ? 'Tự tính chặng cuối & tránh Tết' : 'Tự chia tuần thông minh'}
                </button>
                <button
                  type="button"
                  onClick={addSegment}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50 font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Thêm chặng
                </button>
              </div>
            </div>

            {form.segments.map((seg, idx) => {
              const segRoomOptions = evaluateRoomsForSegments([seg]);
              const mainRmStatus = form.room
                ? segRoomOptions.find(
                    (r) => r.name.toLowerCase() === String(form.room).trim().toLowerCase()
                  )
                : null;
              return (
              <div
                key={idx}
                className="grid grid-cols-12 gap-1.5 items-end bg-white p-2.5 rounded-lg border border-slate-200"
              >
                <div className="col-span-2">
                  <label className="block text-[10px] font-semibold text-indigo-700 mb-0.5">
                    Buổi chặng {idx + 1}
                  </label>
                  <input
                    value={seg.slot || ''}
                    onChange={(e) => updateSegment(idx, 'slot', e.target.value)}
                    placeholder="C7 / SC7"
                    className="w-full px-2 py-1.5 border border-indigo-200 bg-indigo-50/40 rounded font-mono text-center font-semibold text-indigo-900"
                  />
                </div>
                <div className="col-span-2">
                  <label
                    className="block text-[10px] font-semibold text-amber-700 mb-0.5 truncate"
                    title="Đổi phòng riêng cho chặng này (tự kiểm tra phòng đang trống theo đúng tuần & buổi của chặng)"
                  >
                    Phòng chặng
                  </label>
                  <select
                    value={seg.room || ''}
                    onChange={(e) => updateSegment(idx, 'room', e.target.value)}
                    className={`w-full px-1 py-1.5 border rounded font-mono text-[11px] cursor-pointer ${
                      seg.room
                        ? 'border-amber-300 bg-amber-50/60 text-amber-900 font-semibold'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    <option value="">
                      {form.room
                        ? `=${form.room}${mainRmStatus ? (mainRmStatus.isFree ? ' (trống)' : ' (bận!)') : ''}`
                        : 'Theo chính'}
                    </option>
                    {seg.room &&
                      !segRoomOptions.some(
                        (r) => r.name.toLowerCase() === String(seg.room).trim().toLowerCase()
                      ) && <option value={seg.room}>{seg.room}</option>}
                    {segRoomOptions.some((r) => r.isFree && r.matchesType) && (
                      <optgroup label={`✓ Đang trống (${inferredRoomType})`}>
                        {segRoomOptions
                          .filter((r) => r.isFree && r.matchesType)
                          .map((r) => (
                            <option key={r.id || r.name} value={r.name}>
                              {r.name} ({r.type} · đang trống)
                            </option>
                          ))}
                      </optgroup>
                    )}
                    {segRoomOptions.some((r) => r.isFree && !r.matchesType) && (
                      <optgroup label="Đang trống (khác loại)">
                        {segRoomOptions
                          .filter((r) => r.isFree && !r.matchesType)
                          .map((r) => (
                            <option key={r.id || r.name} value={r.name}>
                              {r.name} ({r.type} · đang trống)
                            </option>
                          ))}
                      </optgroup>
                    )}
                    {segRoomOptions.some((r) => !r.isFree) && (
                      <optgroup label="⛔ Đang bận chặng này">
                        {segRoomOptions
                          .filter((r) => !r.isFree)
                          .map((r) => (
                            <option key={r.id || r.name} value={r.name}>
                              {r.name} (bận: {r.conflictSummary})
                            </option>
                          ))}
                      </optgroup>
                    )}
                  </select>
                </div>
                <div className="col-span-1">
                  <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Từ T</label>
                  <input
                    type="number"
                    min="1"
                    max={data.calendar.totalWeeks || 35}
                    value={seg.startWeek}
                    onChange={(e) => updateSegment(idx, 'startWeek', e.target.value)}
                    className="w-full px-1 py-1.5 border border-slate-200 rounded font-mono text-center"
                  />
                </div>
                <div className="col-span-1">
                  <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Số T</label>
                  <input
                    type="number"
                    min="1"
                    value={seg.weeks}
                    onChange={(e) => updateSegment(idx, 'weeks', e.target.value)}
                    className="w-full px-1 py-1.5 border border-slate-200 rounded font-mono text-center"
                  />
                </div>
                <div className="col-span-1">
                  <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Đến T</label>
                  <input
                    type="number"
                    min="1"
                    value={seg.endWeek}
                    onChange={(e) => updateSegment(idx, 'endWeek', e.target.value)}
                    className="w-full px-1 py-1.5 border border-slate-200 rounded font-mono text-center"
                  />
                </div>
                <div className="col-span-1">
                  <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">G/T</label>
                  <input
                    type="number"
                    min="0"
                    value={seg.hoursPerWeek}
                    onChange={(e) => updateSegment(idx, 'hoursPerWeek', e.target.value)}
                    className="w-full px-1 py-1.5 border border-slate-200 rounded font-mono text-center"
                  />
                </div>
                <div className="col-span-3">
                  <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Nhãn hiển thị</label>
                  <input
                    value={seg.label}
                    onChange={(e) => updateSegment(idx, 'label', e.target.value)}
                    className="w-full px-2 py-1.5 border border-slate-200 rounded font-mono"
                  />
                </div>
                <div className="col-span-1 text-right">
                  {form.segments.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeSegment(idx)}
                      className="p-1.5 rounded text-red-500 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
              );
            })}

            {/* Live remainder explanation banner */}
            {remainderInfo.kind === 'merge_last' && (
              <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-start gap-2 text-[11px]">
                <Info className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong>Lẻ 1 tiết ({remainderInfo.totalHours}G vs {remainderInfo.plannedHours}G):</strong>{' '}
                  Gộp luôn +1 tiết vào buổi cuối thành <strong>5 tiết</strong> — kết thúc gọn trong{' '}
                  <strong>Tuần {remainderInfo.finalWeek}</strong> (không kéo sang tuần sau).
                </div>
              </div>
            )}
            {remainderInfo.kind === 'next_week' && (
              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-950 flex items-start gap-2 text-[11px]">
                <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <strong>Lẻ {remainderInfo.remainder} tiết ({remainderInfo.totalHours}G vs {remainderInfo.plannedHours}G):</strong>{' '}
                  Thanh chính giữ <strong>{remainderInfo.plannedHours}G</strong> để nộp ĐT không bị hiểu lầm dư giờ; trên web hiện thêm ô nét đứt{' '}
                  <strong className="px-1 rounded bg-amber-100 border border-dashed border-amber-500">+{remainderInfo.remainder}</strong> ở{' '}
                  <strong>Tuần {remainderInfo.spilloverWeek}</strong> để nhớ lịch dạy nốt.
                </div>
              </div>
            )}
            {remainderInfo.kind === 'underplanned' && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-800 flex items-start gap-2 text-[11px]">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div>{remainderInfo.tooltip}</div>
              </div>
            )}

            {/* Overflow beyond semester weeks warning */}
            {exceedsSemester && (
              <div className="p-2.5 rounded-lg bg-orange-50 border border-orange-300 text-orange-950 flex items-start gap-2 text-[11px]">
                <AlertTriangle className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                <div>
                  <strong>Cảnh báo vượt khung học kỳ:</strong> Lịch kéo tới <strong>Tuần {maxEndWeek}</strong>, vượt quá cấu hình hiện tại ({data.calendar.totalWeeks} tuần). Bạn có thể tăng số tuần ở mục <strong>Cấu hình HK</strong> hoặc tăng số buổi/tuần.
                </div>
              </div>
            )}

            {/* Live Room / Teacher conflict warning */}
            {liveConflicts.length > 0 && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-900 space-y-1 text-[11px]">
                <div className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                  Phát hiện {liveConflicts.length} xung đột lịch (tính theo từng chặng):
                </div>
                {liveConflicts.slice(0, 3).map((c) => {
                  const other = c.a.id === form.id ? c.b : c.a;
                  return (
                    <div key={c.id} className="pl-5">
                      • <strong>{c.kind === 'room' ? 'Trùng phòng' : 'Trùng lịch GV'} ({c.resource})</strong> tại{' '}
                      <span className="font-mono font-bold">{c.weeks} · {c.slots.join(', ')}</span> với{' '}
                      <strong>{other.className} N{other.group} — {other.subject}</strong>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Row 5.5: School Day-offs hit + Per-course Teacher Absences / Make-ups */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <CalendarOff className="w-4 h-4 text-rose-600" />
                <div>
                  <span className="font-bold text-slate-800">
                    Nghỉ lễ & Báo nghỉ riêng / Dạy bù của môn này
                  </span>
                  <p className="text-[11px] text-slate-500">
                    Báo GV nghỉ 1 buổi Sáng/Chiều cụ thể; nếu chưa bù sẽ tự cộng dồn tiết nhắc dạy nốt ở tuần kế tiếp
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={addAbsence}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-rose-200 text-rose-700 hover:bg-rose-50 font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Báo nghỉ buổi
              </button>
            </div>

            {disruptions.holidayHits.length > 0 && (
              <div className="p-2 rounded-lg bg-orange-50 border border-orange-200 text-orange-950 text-[11px] space-y-0.5">
                <div className="font-bold">
                  Tự động trúng {disruptions.holidayHits.length} ngày lễ chung của trường (-{disruptions.holidayLostHours}G):
                </div>
                {disruptions.holidayHits.map((h, i) => (
                  <div key={i}>
                    • Tuần {h.week} ({h.slots.join(', ')}): <strong>{h.label}</strong> (-{h.hours}G)
                  </div>
                ))}
              </div>
            )}

            {(form.absences || []).length === 0 ? (
              <div className="text-[11px] text-slate-400 italic">
                Chưa có buổi nghỉ riêng nào của GV cho môn này.
              </div>
            ) : (
              (form.absences || []).map((ab, idx) => (
                <div
                  key={ab.id || idx}
                  className="bg-white p-2.5 rounded-lg border border-slate-200 space-y-2"
                >
                  <div className="grid grid-cols-12 gap-1.5 items-end">
                    <div className="col-span-2">
                      <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Tuần</label>
                      <input
                        type="number"
                        min="1"
                        max={data.calendar.totalWeeks || 35}
                        value={ab.week}
                        onChange={(e) => updateAbsence(idx, 'week', e.target.value)}
                        className="w-full px-1.5 py-1 border border-slate-200 rounded font-mono text-center"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Buổi nghỉ</label>
                      <select
                        value={ab.slot}
                        onChange={(e) => updateAbsence(idx, 'slot', e.target.value)}
                        className="w-full px-1 py-1 border border-slate-200 rounded bg-white font-mono"
                      >
                        {['S2', 'C2', 'SC2', 'S3', 'C3', 'SC3', 'S4', 'C4', 'SC4', 'S5', 'C5', 'SC5', 'S6', 'C6', 'SC6', 'S7', 'C7', 'SC7'].map(
                          (sl) => (
                            <option key={sl} value={sl}>
                              {sl}
                            </option>
                          )
                        )}
                      </select>
                    </div>
                    <div className="col-span-2">
                      <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Số tiết</label>
                      <input
                        type="number"
                        min="1"
                        max="12"
                        value={ab.hours}
                        onChange={(e) => updateAbsence(idx, 'hours', e.target.value)}
                        className="w-full px-1.5 py-1 border border-slate-200 rounded font-mono text-center"
                      />
                    </div>
                    <div className="col-span-5">
                      <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Lý do nghỉ</label>
                      <input
                        value={ab.reason || ''}
                        onChange={(e) => updateAbsence(idx, 'reason', e.target.value)}
                        placeholder="VD: GV bận họp / ốm..."
                        className="w-full px-2 py-1 border border-slate-200 rounded"
                      />
                    </div>
                    <div className="col-span-1 text-right">
                      <button
                        type="button"
                        onClick={() => removeAbsence(idx)}
                        className="p-1 rounded text-red-500 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 pt-1 border-t border-slate-100">
                    <label className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={!!ab.madeUp}
                        onChange={(e) => updateAbsence(idx, 'madeUp', e.target.checked)}
                        className="rounded text-emerald-600"
                      />
                      Đã xếp dạy bù
                    </label>
                    <input
                      value={ab.makeupNote || ''}
                      onChange={(e) => updateAbsence(idx, 'makeupNote', e.target.value)}
                      placeholder="Ghi chú lịch bù (VD: Bù T9 · C5)..."
                      className="flex-1 px-2 py-1 border border-slate-200 rounded text-[11px]"
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Row 6: Note & Highlight */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Ghi chú (VD: Thay thầy/cô...)</label>
              <input
                value={form.changeNote || ''}
                onChange={(e) => updateField('changeNote', e.target.value)}
                placeholder="Ghi chú in trên bảng KHGV"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <label className="inline-flex items-center gap-2 pt-4 font-semibold text-red-700 cursor-pointer">
              <input
                type="checkbox"
                checked={!!form.isTeacherChanged}
                onChange={(e) => updateField('isTeacherChanged', e.target.checked)}
                className="rounded text-red-600"
              />
              Tô chữ đỏ tên GV trên Tiến độ lớp (đánh dấu đổi GV)
            </label>
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-xs cursor-pointer"
            >
              Lưu thay đổi
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
