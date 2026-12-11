import React, { useMemo, useState } from 'react';
import { Calendar, Plus, Trash2, X } from 'lucide-react';
import { buildWeeks, dateToWeekAndDay, formatFullDate } from '../utils/calendar';

export default function SemesterConfigModal({ data, onClose, onSave }) {
  const [meta, setMeta] = useState(() => ({
    ...data.meta,
    signatories: { ...data.meta.signatories },
  }));
  const [calendar, setCalendar] = useState(() => ({
    ...data.calendar,
    holidays: (data.calendar.holidays || []).map((h) => ({ ...h })),
    dayOffs: (data.calendar.dayOffs || []).map((d) => ({ ...d })),
  }));
  const [classesText, setClassesText] = useState((data.classes || []).join(', '));
  const [quickDate, setQuickDate] = useState('');

  const preview = useMemo(() => buildWeeks(calendar, Math.min(calendar.totalWeeks || 26, 30)), [calendar]);

  const applyPreset = (kind) => {
    if (kind === 'hk1') {
      setMeta((m) => ({ ...m, semester: 'HK1', semesterLabel: 'HỌC KỲ I', currentWeek: 1 }));
      setCalendar((c) => ({
        ...c,
        startDate: '2026-09-07',
        totalWeeks: 26,
        progressWeeks: 23,
        holidays: [
          { id: 'tet-2027', label: 'TẾT ÂM LỊCH 2027', startWeek: 21, endWeek: 23, color: '#FFCC99' },
        ],
      }));
    } else if (kind === 'hk2') {
      setMeta((m) => ({ ...m, semester: 'HK2', semesterLabel: 'HỌC KỲ II', currentWeek: 1 }));
      setCalendar((c) => ({
        ...c,
        startDate: '2027-02-22',
        totalWeeks: 22,
        progressWeeks: 20,
        holidays: [],
      }));
    }
  };

  const addHoliday = () => {
    setCalendar((c) => ({
      ...c,
      holidays: [
        ...(c.holidays || []),
        { id: `hol-${Date.now()}`, label: 'NGHỈ LỄ', startWeek: 10, endWeek: 10, color: '#FFCC99' },
      ],
    }));
  };

  const updateHoliday = (idx, key, val) => {
    setCalendar((c) => ({
      ...c,
      holidays: c.holidays.map((h, i) =>
        i === idx ? { ...h, [key]: key === 'label' || key === 'color' ? val : Number(val) || 1 } : h
      ),
    }));
  };

  const removeHoliday = (idx) => {
    setCalendar((c) => ({ ...c, holidays: c.holidays.filter((_, i) => i !== idx) }));
  };

  const addDayOff = (isoDate = '') => {
    const computed = isoDate ? dateToWeekAndDay(isoDate, calendar) : { week: meta.currentWeek || 1, day: 6 };
    setCalendar((c) => ({
      ...c,
      dayOffs: [
        ...(c.dayOffs || []),
        {
          id: `dayoff-${Date.now()}`,
          label: isoDate ? `Nghỉ lễ (${isoDate})` : 'Nghỉ lễ chung',
          week: computed.week,
          day: computed.day,
          session: 'SC',
        },
      ],
    }));
    setQuickDate('');
  };

  const updateDayOff = (idx, key, val) => {
    setCalendar((c) => ({
      ...c,
      dayOffs: (c.dayOffs || []).map((d, i) =>
        i === idx
          ? { ...d, [key]: key === 'label' || key === 'session' ? val : Number(val) || 1 }
          : d
      ),
    }));
  };

  const removeDayOff = (idx) => {
    setCalendar((c) => ({
      ...c,
      dayOffs: (c.dayOffs || []).filter((_, i) => i !== idx),
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const classes = classesText
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    onSave({
      meta: {
        ...meta,
        currentWeek: Number(meta.currentWeek) || 1,
      },
      calendar: {
        ...calendar,
        totalWeeks: Math.max(10, Math.min(35, Number(calendar.totalWeeks) || 26)),
        progressWeeks: Math.max(10, Math.min(35, Number(calendar.progressWeeks) || 23)),
      },
      classes: classes.length ? classes : data.classes,
    });
  };

  const firstW = preview.weeks[0];
  const lastW = preview.weeks[preview.weeks.length - 1];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-bold text-base text-slate-900">
                Cấu hình Học kỳ, Lịch tuần & Ban ký duyệt
              </h3>
              <p className="text-xs text-slate-500">
                Tự do chỉnh ngày Thứ 2 bắt đầu (HK I đầu tháng 9 hoặc HK II sau Tết) — bảng tự sinh lại toàn bộ tuần/tháng
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-5 text-xs">
          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-indigo-50/70 border border-indigo-200">
            <span className="font-bold text-indigo-900 mr-1">Mẫu nhanh:</span>
            <button
              type="button"
              onClick={() => applyPreset('hk1')}
              className="px-3 py-1.5 rounded-lg bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-100 font-semibold cursor-pointer"
            >
              HK I (Đầu tháng 9 + Nghỉ Tết)
            </button>
            <button
              type="button"
              onClick={() => applyPreset('hk2')}
              className="px-3 py-1.5 rounded-lg bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-100 font-semibold cursor-pointer"
            >
              HK II (Sau Tết, tự do chỉnh ngày)
            </button>
          </div>

          {/* Semester Info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Học kỳ</label>
              <select
                value={meta.semester}
                onChange={(e) => {
                  const s = e.target.value;
                  setMeta({
                    ...meta,
                    semester: s,
                    semesterLabel: s === 'HK1' ? 'HỌC KỲ I' : s === 'HK2' ? 'HỌC KỲ II' : 'HỌC KỲ HÈ',
                  });
                }}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white font-semibold"
              >
                <option value="HK1">HỌC KỲ I</option>
                <option value="HK2">HỌC KỲ II</option>
                <option value="HKH">HỌC KỲ HÈ</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Năm học</label>
              <input
                value={meta.academicYear}
                onChange={(e) => setMeta({ ...meta, academicYear: e.target.value })}
                placeholder="2026 - 2027"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tuần báo cáo hiện tại</label>
              <input
                type="number"
                min="1"
                max={calendar.totalWeeks || 30}
                value={meta.currentWeek}
                onChange={(e) => setMeta({ ...meta, currentWeek: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
              />
            </div>
          </div>

          {/* Calendar start date & weeks */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-800 mb-1">Ngày Thứ 2 bắt đầu Tuần 1 *</label>
                <input
                  type="date"
                  required
                  value={calendar.startDate}
                  onChange={(e) => setCalendar({ ...calendar, startDate: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Số tuần bảng KHGV</label>
                <input
                  type="number"
                  min="10"
                  max="35"
                  value={calendar.totalWeeks}
                  onChange={(e) => setCalendar({ ...calendar, totalWeeks: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Số tuần bảng Tiến độ lớp</label>
                <input
                  type="number"
                  min="10"
                  max="35"
                  value={calendar.progressWeeks}
                  onChange={(e) => setCalendar({ ...calendar, progressWeeks: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white font-mono"
                />
              </div>
            </div>

            {firstW && lastW && (
              <div className="text-[11px] text-indigo-800 bg-white border border-indigo-200 rounded-lg px-3 py-2">
                <strong>Xem trước lịch tự sinh:</strong> Tuần {firstW.displayWeek ?? firstW.weekNum} ({formatFullDate(firstW.start)} –{' '}
                {formatFullDate(firstW.end)}) → Tuần {lastW.displayWeek ?? lastW.weekNum} ({formatFullDate(lastW.start)} –{' '}
                {formatFullDate(lastW.end)}) · Gồm {preview.monthGroups.map((m) => `T${m.label}`).join(', ')}
              </div>
            )}

            {/* Holidays */}
            <div className="pt-2 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">Dải tuần nghỉ (Tết Âm lịch / Nghỉ lễ)</span>
                <button
                  type="button"
                  onClick={addHoliday}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Thêm kỳ nghỉ
                </button>
              </div>
              {(calendar.holidays || []).length === 0 ? (
                <div className="text-slate-400 italic">Không có tuần nghỉ đặc biệt (phù hợp HK II).</div>
              ) : (
                calendar.holidays.map((h, idx) => (
                  <div key={h.id || idx} className="grid grid-cols-12 gap-2 items-center bg-white p-2 rounded-lg border border-slate-200">
                    <input
                      value={h.label}
                      onChange={(e) => updateHoliday(idx, 'label', e.target.value)}
                      placeholder="TẾT ÂM LỊCH 2027"
                      className="col-span-6 px-2.5 py-1.5 border border-slate-200 rounded font-semibold"
                    />
                    <div className="col-span-2 flex items-center gap-1">
                      <span className="text-slate-500">T</span>
                      <input
                        type="number"
                        min="1"
                        value={h.startWeek}
                        onChange={(e) => updateHoliday(idx, 'startWeek', e.target.value)}
                        className="w-full px-1.5 py-1.5 border border-slate-200 rounded font-mono text-center"
                      />
                    </div>
                    <div className="col-span-3 flex items-center gap-1">
                      <span className="text-slate-500 whitespace-nowrap shrink-0">→ T</span>
                      <input
                        type="number"
                        min="1"
                        value={h.endWeek}
                        onChange={(e) => updateHoliday(idx, 'endWeek', e.target.value)}
                        className="w-full px-1.5 py-1.5 border border-slate-200 rounded font-mono text-center"
                      />
                    </div>
                    <div className="col-span-1 text-right">
                      <button
                        type="button"
                        onClick={() => removeHoliday(idx)}
                        className="p-1.5 rounded text-red-500 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Single-day / Half-day school-wide holidays */}
            <div className="pt-3 border-t border-slate-200 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-800">
                    Ngày lễ nghỉ lẻ chung (VD: 20/11, 01/01, 30/4 — toàn trường)
                  </span>
                  <p className="text-[11px] text-slate-500">
                    Web tự lọc các môn dạy trúng (Tuần, Thứ, Sáng/Chiều) để tính số tiết bị nghỉ lễ & nhắc dạy nốt
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="date"
                    value={quickDate}
                    onChange={(e) => {
                      setQuickDate(e.target.value);
                      if (e.target.value) addDayOff(e.target.value);
                    }}
                    title="Chọn nhanh theo ngày dương lịch → tự quy ra Tuần & Thứ"
                    className="px-2 py-1 border border-slate-200 rounded-lg bg-white font-mono text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={() => addDayOff('')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Thêm ngày lễ
                  </button>
                </div>
              </div>

              {(calendar.dayOffs || []).length === 0 ? (
                <div className="text-slate-400 italic">
                  Chưa khai báo ngày lễ nghỉ lẻ nào (bạn có thể chọn ngày ở ô lịch để tự tính Tuần & Thứ).
                </div>
              ) : (
                (calendar.dayOffs || []).map((d, idx) => (
                  <div
                    key={d.id || idx}
                    className="grid grid-cols-12 gap-1.5 items-center bg-white p-2 rounded-lg border border-slate-200"
                  >
                    <input
                      value={d.label}
                      onChange={(e) => updateDayOff(idx, 'label', e.target.value)}
                      placeholder="VD: Tết Dương lịch 01/01"
                      className="col-span-4 px-2 py-1.5 border border-slate-200 rounded font-medium"
                    />
                    <div className="col-span-2 flex items-center gap-1">
                      <span className="text-slate-500">T</span>
                      <input
                        type="number"
                        min="1"
                        max={calendar.totalWeeks || 35}
                        value={d.week}
                        onChange={(e) => updateDayOff(idx, 'week', e.target.value)}
                        className="w-full px-1.5 py-1.5 border border-slate-200 rounded font-mono text-center"
                      />
                    </div>
                    <select
                      value={d.day}
                      onChange={(e) => updateDayOff(idx, 'day', e.target.value)}
                      className="col-span-2 px-1.5 py-1.5 border border-slate-200 rounded bg-white font-medium"
                    >
                      {[2, 3, 4, 5, 6, 7].map((dayNum) => (
                        <option key={dayNum} value={dayNum}>
                          Thứ {dayNum}
                        </option>
                      ))}
                    </select>
                    <select
                      value={d.session}
                      onChange={(e) => updateDayOff(idx, 'session', e.target.value)}
                      className="col-span-3 px-1.5 py-1.5 border border-slate-200 rounded bg-white font-medium"
                    >
                      <option value="SC">Cả ngày (S+C)</option>
                      <option value="S">Chỉ Sáng (S)</option>
                      <option value="C">Chỉ Chiều (C)</option>
                    </select>
                    <div className="col-span-1 text-right">
                      <button
                        type="button"
                        onClick={() => removeDayOff(idx)}
                        className="p-1.5 rounded text-red-500 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Class order */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Thứ tự danh sách lớp (cách nhau bởi dấu phẩy)
            </label>
            <textarea
              rows={2}
              value={classesText}
              onChange={(e) => setClassesText(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
            />
          </div>

          {/* School & Signatories */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tên trường</label>
              <input
                value={meta.schoolName}
                onChange={(e) => setMeta({ ...meta, schoolName: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tên khoa</label>
              <input
                value={meta.facultyName}
                onChange={(e) => setMeta({ ...meta, facultyName: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Hiệu trưởng</label>
              <input
                value={meta.signatories.principalName}
                onChange={(e) =>
                  setMeta({
                    ...meta,
                    signatories: { ...meta.signatories, principalName: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Phòng Đào tạo & ĐBCL</label>
              <input
                value={meta.signatories.academicName}
                onChange={(e) =>
                  setMeta({
                    ...meta,
                    signatories: { ...meta.signatories, academicName: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Trưởng khoa</label>
              <input
                value={meta.signatories.deanName}
                onChange={(e) =>
                  setMeta({
                    ...meta,
                    signatories: { ...meta.signatories, deanName: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 font-semibold cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold cursor-pointer"
            >
              Lưu cấu hình học kỳ
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
