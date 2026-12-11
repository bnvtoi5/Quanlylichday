import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Download,
  FileSpreadsheet,
  Layers,
  Search,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  buildWeeks,
  computeAssignmentProgress,
  detectConflicts,
  formatFullDate,
} from '../utils/calendar';

const STATE_BADGE = {
  completed: {
    label: 'Hoàn thành 100%',
    cls: 'bg-emerald-100 text-emerald-900 border border-emerald-300',
    bar: 'bg-emerald-500',
  },
  in_progress: {
    label: 'Đang giảng dạy',
    cls: 'bg-sky-100 text-sky-900 border border-sky-300',
    bar: 'bg-sky-500',
  },
  upcoming: {
    label: 'Chưa tới tuần',
    cls: 'bg-slate-100 text-slate-600 border border-slate-200',
    bar: 'bg-slate-400',
  },
  unscheduled: {
    label: 'Chưa lên lịch',
    cls: 'bg-rose-50 text-rose-800 border border-dashed border-rose-500',
    bar: 'bg-rose-400',
  },
  transfer: {
    label: 'Chuyển khoa',
    cls: 'bg-indigo-50 text-indigo-800 border border-indigo-200',
    bar: 'bg-indigo-400',
  },
};

export default function DeanDashboard({
  data,
  onChangeWeek,
  onJumpToBatch,
  onOpenAiModal,
  onExportDeanReport,
  onCycleStatus,
}) {
  const [viewMode, setViewMode] = useState('by_course'); // 'by_course' (default first!) | 'by_teacher'
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL'); // ALL | co_huu | hop_dong
  const [stateFilter, setStateFilter] = useState('ALL'); // ALL | completed | in_progress | unscheduled | upcoming
  const [expandedIds, setExpandedIds] = useState(() => new Set());

  const currentWeek = data.meta.currentWeek == null ? 1 : Number(data.meta.currentWeek);
  const weekOffset = Number(data.calendar?.weekNumberOffset) || 0;
  const displayCurrentWeek = currentWeek === 0 ? 0 : currentWeek + weekOffset;
  const { weeks } = useMemo(() => buildWeeks(data.calendar), [data.calendar]);
  const weekInfo = currentWeek === 0 ? null : weeks.find((w) => w.weekNum === currentWeek) || weeks[0];

  const teacherMap = useMemo(
    () => Object.fromEntries(data.teachers.map((t) => [t.id, t])),
    [data.teachers]
  );

  // Enrich every active non-transfer assignment with automatic progress as of currentWeek
  const enrichedCourses = useMemo(() => {
    return data.assignments
      .filter((a) => a.activeInProgress && a.status !== 'transfer')
      .map((a) => {
        const teacher = teacherMap[a.teacherId] || {
          id: a.teacherId,
          name: a.teacherId,
          shortName: a.teacherId,
          type: 'hop_dong',
        };
        const prog = computeAssignmentProgress(a, currentWeek, data.calendar);
        return { assignment: a, teacher, prog };
      });
  }, [data.assignments, teacherMap, currentWeek, data.calendar]);

  // Aggregate weekly progress per Teacher
  const teacherReports = useMemo(() => {
    const map = new Map();
    for (const item of enrichedCourses) {
      const tid = item.teacher.id;
      if (!map.has(tid)) {
        map.set(tid, {
          teacher: item.teacher,
          courses: [],
          totalHours: 0,
          taughtHours: 0,
          remainingHours: 0,
          completedCount: 0,
          inProgressCount: 0,
          unscheduledCount: 0,
          upcomingCount: 0,
          missedHours: 0,
        });
      }
      const grp = map.get(tid);
      grp.courses.push(item);
      grp.totalHours += item.prog.totalHours;
      grp.taughtHours += item.prog.taughtHours;
      grp.remainingHours += item.prog.remainingHours;
      if (item.prog.state === 'completed') grp.completedCount++;
      else if (item.prog.state === 'in_progress') grp.inProgressCount++;
      else if (item.prog.state === 'unscheduled') grp.unscheduledCount++;
      else grp.upcomingCount++;
      grp.missedHours += item.prog.disruptions?.totalMissedHours || 0;
    }

    const list = [...map.values()].map((g) => {
      const totalHours = Math.round(g.totalHours * 10) / 10;
      const taughtHours = Math.round(g.taughtHours * 10) / 10;
      const remainingHours = Math.max(0, Math.round((totalHours - taughtHours) * 10) / 10);
      const percent = totalHours > 0 ? Math.min(100, Math.round((taughtHours / totalHours) * 100)) : 0;

      let summaryState = 'upcoming';
      if (g.courses.length > 0 && g.completedCount === g.courses.length) {
        summaryState = 'completed';
      } else if (g.unscheduledCount > 0 && taughtHours === 0) {
        summaryState = 'unscheduled';
      } else if (taughtHours > 0) {
        summaryState = 'in_progress';
      }

      return {
        ...g,
        totalHours,
        taughtHours,
        remainingHours,
        percent,
        summaryState,
        hasUnscheduled: g.unscheduledCount > 0,
      };
    });

    // Sort: Cơ hữu first, then by % descending, then name
    list.sort((a, b) => {
      if (a.teacher.type !== b.teacher.type) {
        return a.teacher.type === 'co_huu' ? -1 : 1;
      }
      if (b.percent !== a.percent) return b.percent - a.percent;
      return a.teacher.name.localeCompare(b.teacher.name, 'vi');
    });

    return list;
  }, [enrichedCourses]);

  // Overall Faculty KPIs
  const facultyStats = useMemo(() => {
    const totalHours = Math.round(enrichedCourses.reduce((s, c) => s + c.prog.totalHours, 0) * 10) / 10;
    const taughtHours = Math.round(enrichedCourses.reduce((s, c) => s + c.prog.taughtHours, 0) * 10) / 10;
    const remainingHours = Math.max(0, Math.round((totalHours - taughtHours) * 10) / 10);
    const percent = totalHours > 0 ? Math.min(100, Math.round((taughtHours / totalHours) * 100)) : 0;

    const completedCourses = enrichedCourses.filter((c) => c.prog.state === 'completed').length;
    const inProgressCourses = enrichedCourses.filter((c) => c.prog.state === 'in_progress').length;
    const unscheduledCourses = enrichedCourses.filter((c) => c.prog.state === 'unscheduled').length;
    const upcomingCourses = enrichedCourses.filter((c) => c.prog.state === 'upcoming').length;
    const completedTeachers = teacherReports.filter((t) => t.summaryState === 'completed').length;

    return {
      totalHours,
      taughtHours,
      remainingHours,
      percent,
      totalCourses: enrichedCourses.length,
      completedCourses,
      inProgressCourses,
      unscheduledCourses,
      upcomingCourses,
      totalTeachers: teacherReports.length,
      completedTeachers,
    };
  }, [enrichedCourses, teacherReports]);

  // Filtered teacher list
  const filteredTeachers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teacherReports.filter((tr) => {
      if (typeFilter !== 'ALL' && tr.teacher.type !== typeFilter) return false;
      if (stateFilter === 'unscheduled' && !tr.hasUnscheduled) return false;
      if (stateFilter !== 'ALL' && stateFilter !== 'unscheduled' && tr.summaryState !== stateFilter) {
        return false;
      }
      if (!q) return true;
      return (
        tr.teacher.name.toLowerCase().includes(q) ||
        tr.courses.some(
          (c) =>
            c.assignment.subject.toLowerCase().includes(q) ||
            c.assignment.className.toLowerCase().includes(q)
        )
      );
    });
  }, [teacherReports, search, typeFilter, stateFilter]);

  // Filtered flat courses list
  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedCourses.filter((item) => {
      if (typeFilter !== 'ALL' && item.teacher.type !== typeFilter) return false;
      if (stateFilter !== 'ALL' && item.prog.state !== stateFilter) return false;
      if (!q) return true;
      return (
        item.teacher.name.toLowerCase().includes(q) ||
        item.assignment.subject.toLowerCase().includes(q) ||
        item.assignment.className.toLowerCase().includes(q)
      );
    });
  }, [enrichedCourses, search, typeFilter, stateFilter]);

  const conflicts = useMemo(
    () => detectConflicts(data.assignments, data.teachers),
    [data.assignments, data.teachers]
  );

  // School day-offs & individual teacher absences in the selected report week
  const weekDayOffs = useMemo(
    () => (data.calendar.dayOffs || []).filter((d) => Number(d.week) === currentWeek),
    [data.calendar.dayOffs, currentWeek]
  );

  const weekAbsences = useMemo(() => {
    const list = [];
    for (const item of enrichedCourses) {
      for (const ab of item.assignment.absences || []) {
        if (Number(ab.week) === currentWeek) {
          list.push({
            ...ab,
            assignment: item.assignment,
            teacherName: item.teacher.name,
          });
        }
      }
    }
    return list;
  }, [enrichedCourses, currentWeek]);

  const toggleExpand = (tid) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(tid)) next.delete(tid);
      else next.add(tid);
      return next;
    });
  };

  const expandAll = () => setExpandedIds(new Set(filteredTeachers.map((t) => t.teacher.id)));
  const collapseAll = () => setExpandedIds(new Set());

  return (
    <div className="space-y-5">
      {/* Top Executive Report Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-5 shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-300 mb-1">
              <Calendar className="w-3.5 h-3.5" />
              Báo cáo tiến độ giảng dạy hàng tuần · Trưởng khoa & Hiệu trưởng
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
              {data.meta.semesterLabel} · Năm học {data.meta.academicYear}
            </h2>
            <p className="text-slate-300 text-xs sm:text-sm mt-1">
              {currentWeek === 0 ? (
                <>
                  <strong className="text-amber-300">Học kỳ chưa bắt đầu (Tuần 0 · 0%)</strong> — dự kiến khai giảng Tuần {1 + weekOffset} từ Thứ 2{' '}
                  {weeks[0] ? formatFullDate(weeks[0].start) : ''}. Bấm nút <strong>›</strong> để mô phỏng tiến độ từng tuần.
                </>
              ) : weekInfo ? (
                <>
                  Thống kê tự động tính đến hết <strong className="text-white">Tuần {displayCurrentWeek}</strong> (Thứ 2{' '}
                  {formatFullDate(weekInfo.start)} – Thứ 7 {formatFullDate(weekInfo.end)})
                  {weekInfo.holiday && (
                    <span className="ml-2 px-2 py-0.5 rounded bg-orange-500/25 text-orange-200 border border-orange-400/40 text-xs font-semibold">
                      {weekInfo.holiday.label}
                    </span>
                  )}
                </>
              ) : null}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Interactive Week Stepper */}
            <div className="flex items-center bg-white/10 backdrop-blur border border-white/15 rounded-xl p-1">
              <button
                onClick={() => onChangeWeek(Math.max(0, currentWeek - 1))}
                className="p-2 rounded-lg hover:bg-white/15 transition cursor-pointer"
                title="Tuần trước (về Tuần 0 = Chưa bắt đầu HK)"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="px-3 text-center min-w-[116px]">
                <div className="text-[10px] uppercase tracking-wider text-indigo-200">Mốc báo cáo</div>
                <div className="text-base font-bold">
                  {currentWeek === 0
                    ? 'Chưa bắt đầu'
                    : `Tuần ${displayCurrentWeek} / ${(data.calendar.progressWeeks || data.calendar.totalWeeks) + weekOffset}`}
                </div>
              </div>
              <button
                onClick={() =>
                  onChangeWeek(Math.min(data.calendar.totalWeeks || 26, currentWeek + 1))
                }
                className="p-2 rounded-lg hover:bg-white/15 transition cursor-pointer"
                title="Tuần sau"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={onExportDeanReport}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-extrabold shadow-sm transition cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Tải Excel Báo cáo Tuần {displayCurrentWeek}
            </button>

            <button
              onClick={onOpenAiModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-semibold transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              AI Update
            </button>
          </div>
        </div>
      </div>

      {/* Alert Strip if current week has single-day holidays or teacher absences */}
      {(weekDayOffs.length > 0 || weekAbsences.length > 0) && (
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-3.5 space-y-2 text-xs">
          <div className="font-bold text-orange-950 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-orange-600" />
            Biến động nghỉ lễ / nghỉ dạy trong Tuần {displayCurrentWeek}
          </div>
          <div className="flex flex-wrap gap-2">
            {weekDayOffs.map((d) => (
              <span
                key={d.id}
                className="px-2.5 py-1 rounded-lg bg-white border border-orange-300 text-orange-950 font-semibold"
              >
                📅 Nghỉ lễ chung: {d.label} — Thứ {d.day} (
                {d.session === 'SC' ? 'Cả ngày' : d.session === 'S' ? 'Sáng' : 'Chiều'})
              </span>
            ))}
            {weekAbsences.map((ab) => (
              <span
                key={ab.id}
                className={`px-2.5 py-1 rounded-lg border font-semibold ${
                  ab.madeUp
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    : 'bg-rose-50 border-rose-300 text-rose-900'
                }`}
              >
                👤 {ab.teacherName} ({ab.assignment.className} — {ab.assignment.subject}): Nghỉ{' '}
                {ab.slot} (-{ab.hours}G)
                {ab.madeUp ? ` · Đã bù (${ab.makeupNote || 'OK'})` : ' · Chưa bù'}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Tổng tiến độ toàn khoa</span>
            <span className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-indigo-700">{facultyStats.percent}%</span>
            <span className="text-xs font-mono font-semibold text-slate-600">
              {facultyStats.taughtHours.toLocaleString('vi-VN')} / {facultyStats.totalHours.toLocaleString('vi-VN')} tiết
            </span>
          </div>
          <div className="mt-2 h-2 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              style={{ width: `${facultyStats.percent}%` }}
              className="h-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-all duration-300"
            />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-emerald-200/80 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-700 uppercase">Hoàn thành 100%</span>
            <span className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-emerald-700">{facultyStats.completedCourses}</span>
            <span className="text-xs font-medium text-slate-500">
              / {facultyStats.totalCourses} môn
            </span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            <strong className="text-emerald-700">{facultyStats.completedTeachers}</strong> / {facultyStats.totalTeachers} GV đã dạy xong hết
          </div>
        </div>

        <div className="bg-white rounded-xl border border-sky-200/80 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-sky-700 uppercase">Đang giảng dạy (1–99%)</span>
            <span className="w-8 h-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-sky-700">{facultyStats.inProgressCourses}</span>
            <span className="text-xs font-medium text-slate-500">môn đang chạy</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Còn lại <strong>{facultyStats.remainingHours.toLocaleString('vi-VN')}</strong> tiết chưa dạy toàn khoa
          </div>
        </div>

        <div className="bg-white rounded-xl border border-rose-200/80 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-700 uppercase">Chưa lên lịch / Chưa dạy</span>
            <span className="w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-rose-600">{facultyStats.unscheduledCourses}</span>
            <span className="text-xs font-semibold text-rose-700 bg-rose-50 border border-dashed border-rose-400 px-1.5 py-0.5 rounded">
              Chưa lên lịch
            </span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            + {facultyStats.upcomingCourses} môn chưa tới tuần bắt đầu (0%)
          </div>
        </div>
      </div>

      {/* MAIN REPORT TABLE: Teacher Progress & Course Breakdown */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Report Toolbar */}
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg border border-slate-200 overflow-hidden bg-white text-xs font-bold">
              <button
                onClick={() => setViewMode('by_course')}
                className={`px-3 py-1.5 cursor-pointer transition ${
                  viewMode === 'by_course'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                Chi tiết từng Môn ({filteredCourses.length})
              </button>
              <button
                onClick={() => setViewMode('by_teacher')}
                className={`px-3 py-1.5 cursor-pointer transition ${
                  viewMode === 'by_teacher'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                Tổng hợp theo Giáo viên ({filteredTeachers.length})
              </button>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm tên GV, môn, lớp..."
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 w-48"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white font-medium text-slate-700"
            >
              <option value="ALL">Tất cả loại GV</option>
              <option value="co_huu">GV Cơ hữu</option>
              <option value="hop_dong">GV Hợp đồng</option>
            </select>

            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white font-medium text-slate-700"
            >
              <option value="ALL">Mọi trạng thái</option>
              <option value="completed">✅ Hoàn thành 100%</option>
              <option value="in_progress">🔵 Đang giảng dạy</option>
              <option value="unscheduled">🟥 Có môn chưa lên lịch</option>
              <option value="upcoming">⚪ Chưa tới tuần (0%)</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            {viewMode === 'by_teacher' && (
              <>
                <button
                  onClick={expandAll}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Mở hết chi tiết
                </button>
                <button
                  onClick={collapseAll}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Thu gọn
                </button>
              </>
            )}
            <button
              onClick={onExportDeanReport}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Xuất Excel báo cáo
            </button>
          </div>
        </div>

        {/* View 1: Grouped by Teacher (Expandable) */}
        {viewMode === 'by_teacher' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-3 w-10 text-center font-bold">STT</th>
                  <th className="py-3 px-3 font-bold">Giáo viên</th>
                  <th className="py-3 px-3 text-center font-bold">Loại</th>
                  <th className="py-3 px-3 text-center font-bold">Môn xong / Tổng</th>
                  <th className="py-3 px-3 text-right font-bold">Đã dạy</th>
                  <th className="py-3 px-3 text-right font-bold">Tổng tiết</th>
                  <th className="py-3 px-3 text-right font-bold">Còn lại</th>
                  <th className="py-3 px-4 font-bold w-56">Tiến độ (%)</th>
                  <th className="py-3 px-3 text-center font-bold">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTeachers.map((tr, idx) => {
                  const isOpen = expandedIds.has(tr.teacher.id);
                  const badge = STATE_BADGE[tr.summaryState] || STATE_BADGE.in_progress;

                  return (
                    <React.Fragment key={tr.teacher.id}>
                      <tr
                        onClick={() => toggleExpand(tr.teacher.id)}
                        className={`cursor-pointer transition-colors ${
                          tr.summaryState === 'completed'
                            ? 'bg-emerald-50/40 hover:bg-emerald-50/80'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-3 px-3 text-center font-bold text-slate-500">{idx + 1}</td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2">
                            {isOpen ? (
                              <ChevronUp className="w-4 h-4 text-indigo-600 shrink-0" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                            )}
                            <div>
                              <div className="font-bold text-slate-900 text-[13px]">
                                {tr.teacher.name}
                              </div>
                              {tr.hasUnscheduled && (
                                <div className="text-[10.5px] text-rose-700 font-semibold">
                                  Có {tr.unscheduledCount} môn chưa lên lịch
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              tr.teacher.type === 'co_huu'
                                ? 'bg-indigo-100 text-indigo-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {tr.teacher.type === 'co_huu' ? 'Cơ hữu' : 'Hợp đồng'}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center font-mono font-bold text-slate-700">
                          <span className="text-emerald-700">{tr.completedCount}</span> / {tr.courses.length}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-extrabold text-sky-800">
                          {tr.taughtHours}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-slate-800">
                          {tr.totalHours}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-500">
                          {tr.remainingHours}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/70">
                              <div
                                style={{ width: `${tr.percent}%` }}
                                className={`h-full transition-all duration-300 ${badge.bar}`}
                              />
                            </div>
                            <span className="font-mono font-extrabold text-slate-800 w-10 text-right">
                              {tr.percent}%
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          <span className={`inline-block px-2 py-0.5 rounded-md text-[10.5px] font-bold ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </td>
                      </tr>

                      {/* Expanded Per-Course Details for this Teacher */}
                      {isOpen && (
                        <tr className="bg-slate-50/90">
                          <td colSpan={9} className="p-0">
                            <div className="px-6 py-3 border-y border-slate-200/80">
                              <table className="w-full text-[11px] bg-white rounded-xl border border-slate-200 overflow-hidden">
                                <thead className="bg-slate-100/80 text-slate-600">
                                  <tr>
                                    <th className="py-2 px-3 text-left font-bold">Lớp / Nhóm</th>
                                    <th className="py-2 px-3 text-left font-bold">Môn học / Mô đun</th>
                                    <th className="py-2 px-3 text-center font-bold">Phòng · Buổi</th>
                                    <th className="py-2 px-3 text-center font-bold">Khung tuần</th>
                                    <th className="py-2 px-3 text-right font-bold">Đã dạy / Tổng</th>
                                    <th className="py-2 px-3 text-center font-bold w-36">Tiến độ</th>
                                    <th className="py-2 px-3 text-center font-bold">Chế độ</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {tr.courses.map(({ assignment: a, prog }) => {
                                    const st = STATE_BADGE[prog.state] || STATE_BADGE.in_progress;
                                    const segRange = (a.segments || [])
                                      .map((s) => `T${s.startWeek}→T${s.endWeek}`)
                                      .join(', ');
                                    return (
                                      <tr key={a.id} className="hover:bg-slate-50">
                                        <td className="py-2 px-3 font-bold text-slate-800 whitespace-nowrap">
                                          {a.className}{' '}
                                          <span className="text-[10px] font-semibold text-slate-500">
                                            N{a.group}
                                          </span>
                                        </td>
                                        <td className="py-2 px-3 font-medium text-slate-900">
                                          {a.subject}
                                          {a.isTeacherChanged && (
                                            <span className="ml-1.5 text-[9.5px] font-bold text-red-600 bg-red-50 border border-red-200 px-1 rounded">
                                              Đổi GV
                                            </span>
                                          )}
                                        </td>
                                        <td className="py-2 px-3 text-center font-mono text-slate-600">
                                          P.{a.room || '—'} ·{' '}
                                          <strong className="text-indigo-700">{a.scheduleSlot || '—'}</strong>
                                        </td>
                                        <td className="py-2 px-3 text-center font-mono text-slate-600">
                                          {segRange || '—'}
                                        </td>
                                        <td className="py-2 px-3 text-right font-mono font-bold text-slate-800 whitespace-nowrap">
                                          <span className="text-sky-700">{prog.taughtHours}</span> / {prog.totalHours}G
                                        </td>
                                        <td className="py-2 px-3">
                                          <div className="flex items-center gap-1.5">
                                            <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                                              <div
                                                style={{ width: `${prog.percent}%` }}
                                                className={`h-full ${st.bar}`}
                                              />
                                            </div>
                                            <span className="font-mono font-bold w-8 text-right">
                                              {prog.percent}%
                                            </span>
                                          </div>
                                        </td>
                                        <td className="py-2 px-3 text-center">
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              onCycleStatus?.(
                                                a.id,
                                                a.status === 'unscheduled' ? 'auto' : 'unscheduled'
                                              );
                                            }}
                                            title="Bấm để chuyển Tự động ↔ Chưa lên lịch"
                                            className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${st.cls}`}
                                          >
                                            {st.label}
                                          </button>
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
              {/* Grand total footer */}
              <tfoot className="bg-slate-100 font-extrabold text-slate-900 border-t-2 border-slate-300">
                <tr>
                  <td colSpan={4} className="py-3 px-4 text-right uppercase tracking-wide">
                    Tổng cộng ({filteredTeachers.length} GV):
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-sky-800">
                    {Math.round(filteredTeachers.reduce((s, t) => s + t.taughtHours, 0) * 10) / 10}
                  </td>
                  <td className="py-3 px-3 text-right font-mono">
                    {Math.round(filteredTeachers.reduce((s, t) => s + t.totalHours, 0) * 10) / 10}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-slate-600">
                    {Math.round(filteredTeachers.reduce((s, t) => s + t.remainingHours, 0) * 10) / 10}
                  </td>
                  <td colSpan={2} className="py-3 px-4 font-mono text-indigo-800">
                    Đạt {facultyStats.percent}% kế hoạch toàn khoa
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        ) : (
          /* View 2: Flat Course-by-Course Progress Table */
          <div className="overflow-x-auto max-h-[65vh]">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100 text-slate-700 sticky top-0 border-b border-slate-200 z-10">
                <tr>
                  <th className="py-2.5 px-3 text-center font-bold w-10">STT</th>
                  <th className="py-2.5 px-3 font-bold">Giáo viên</th>
                  <th className="py-2.5 px-3 font-bold">Lớp / Nhóm</th>
                  <th className="py-2.5 px-3 font-bold">Môn học / Mô đun</th>
                  <th className="py-2.5 px-3 text-center font-bold">Khung tuần</th>
                  <th className="py-2.5 px-3 text-right font-bold">Đã dạy</th>
                  <th className="py-2.5 px-3 text-right font-bold">Tổng tiết</th>
                  <th className="py-2.5 px-3 text-right font-bold">Còn lại</th>
                  <th className="py-2.5 px-4 font-bold w-44">Tiến độ (%)</th>
                  <th className="py-2.5 px-3 text-center font-bold">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCourses.map(({ assignment: a, teacher, prog }, idx) => {
                  const st = STATE_BADGE[prog.state] || STATE_BADGE.in_progress;
                  const segRange = (a.segments || [])
                    .map((s) => `T${s.startWeek}→T${s.endWeek}`)
                    .join(', ');
                  return (
                    <tr key={a.id} className="hover:bg-slate-50">
                      <td className="py-2 px-3 text-center text-slate-500 font-bold">{idx + 1}</td>
                      <td className="py-2 px-3 font-semibold text-slate-900 whitespace-nowrap">
                        {teacher.name}
                      </td>
                      <td className="py-2 px-3 font-bold text-slate-800 whitespace-nowrap">
                        {a.className} <span className="text-[10px] text-slate-500">N{a.group}</span>
                      </td>
                      <td className="py-2 px-3 font-medium text-slate-900">{a.subject}</td>
                      <td className="py-2 px-3 text-center font-mono text-slate-600">{segRange || '—'}</td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-sky-800">
                        {prog.taughtHours}
                      </td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-slate-800">
                        {prog.totalHours}
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-slate-500">
                        {prog.remainingHours}
                      </td>
                      <td className="py-2 px-4">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div style={{ width: `${prog.percent}%` }} className={`h-full ${st.bar}`} />
                          </div>
                          <span className="font-mono font-bold w-9 text-right">{prog.percent}%</span>
                        </div>
                      </td>
                      <td className="py-2 px-3 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            onCycleStatus?.(a.id, a.status === 'unscheduled' ? 'auto' : 'unscheduled')
                          }
                          title="Bấm để chuyển Tự động ↔ Chưa lên lịch"
                          className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${st.cls}`}
                        >
                          {st.label}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Compact Bottom Strip: Batches & Conflict Checker */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center gap-2 mb-2.5">
            <Layers className="w-4 h-4 text-indigo-600" />
            <h3 className="font-bold text-sm text-slate-900">
              Các đợt nộp Phòng Đào tạo ({data.batches.length})
            </h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {data.batches.map((b) => {
              const cnt = data.assignments.filter((a) => a.batchId === b.id).length;
              return (
                <button
                  key={b.id}
                  onClick={() => onJumpToBatch(b)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50 text-xs font-semibold text-slate-800 flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{b.name}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      b.isSupplement ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {cnt} môn
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <AlertTriangle
                className={`w-4 h-4 ${conflicts.length > 0 ? 'text-amber-600' : 'text-emerald-600'}`}
              />
              <h3 className="font-bold text-sm text-slate-900">
                Kiểm tra trùng phòng & trùng buổi GV ({conflicts.length})
              </h3>
            </div>
          </div>
          {conflicts.length === 0 ? (
            <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
              <UserCheck className="w-4 h-4 shrink-0" />
              Không phát hiện trùng phòng học hoặc trùng buổi giảng dạy nào.
            </div>
          ) : (
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1 text-[11px]">
              {conflicts.map((c) => (
                <div key={c.id} className="p-2 rounded-lg bg-amber-50 border border-amber-200">
                  <span className="font-bold text-amber-950">
                    {c.kind === 'room' ? '🏫' : '👤'} {c.resource} ({c.weeks} · {c.slots.join(', ')}):
                  </span>{' '}
                  {c.a.className} ({c.a.subject}) ↔ {c.b.className} ({c.b.subject})
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
