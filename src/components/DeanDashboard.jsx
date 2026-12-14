import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  Calendar,
  CalendarCheck,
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
  X,
} from 'lucide-react';
import {
  addDays,
  buildWeeks,
  classifyAssignmentByCutoff,
  compareByCutoff,
  computeAssignmentProgress,
  detectConflicts,
  formatFullDate,
  formatShortDate,
  getAutoAsOfDateForWeek,
  parseISODate,
  toISODate,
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
  const [cutoffDate, setCutoffDate] = useState(''); // 'YYYY-MM-DD' — sort/filter courses finishing 100% before this date (NEVER alters % labels!)
  const [cutoffMode, setCutoffMode] = useState('sort'); // 'sort' | 'only_soon' | 'only_before'
  const [useFullCurrentWeek, setUseFullCurrentWeek] = useState(false); // false = auto-cut by today's real date inside current week
  const [expandedIds, setExpandedIds] = useState(() => new Set());

  const currentWeek = data.meta.currentWeek == null ? 1 : Number(data.meta.currentWeek);
  const weekOffset = Number(data.calendar?.weekNumberOffset) || 0;
  const displayCurrentWeek = currentWeek === 0 ? 0 : currentWeek + weekOffset;
  const { weeks } = useMemo(() => buildWeeks(data.calendar), [data.calendar]);
  const weekInfo = currentWeek === 0 ? null : weeks.find((w) => w.weekNum === currentWeek) || weeks[0];

  const autoTodayISO = useMemo(
    () => getAutoAsOfDateForWeek(currentWeek, data.calendar),
    [currentWeek, data.calendar]
  );
  const effectiveAsOfISO = autoTodayISO && !useFullCurrentWeek ? autoTodayISO : null;
  const effectiveAsOfLabel = useMemo(() => {
    if (!effectiveAsOfISO) return '';
    const dt = parseISODate(effectiveAsOfISO);
    const dow = dt.getDay();
    const dayName = dow === 0 ? 'Chủ nhật' : `Thứ ${dow + 1}`;
    return `${dayName}, ${formatFullDate(dt)}`;
  }, [effectiveAsOfISO]);

  // Quick cutoff date presets (Monday of next week, +2 weeks, end of semester)
  const cutoffPresets = useMemo(() => {
    const baseStart = parseISODate(data.calendar?.startDate || '2026-09-07');
    const progWks = Number(data.calendar?.progressWeeks || data.calendar?.totalWeeks || 20);
    const nextW = Math.min(progWks + 1, Math.max(2, currentWeek + 1));
    const plus2W = Math.min(progWks + 1, Math.max(3, currentWeek + 2));
    const endW = progWks + 1;
    const mk = (label, wkNum) => {
      const dt = addDays(baseStart, (wkNum - 1) * 7);
      return { label, iso: toISODate(dt), short: formatShortDate(dt) };
    };
    const list = [mk('Đầu tuần sau', nextW), mk('+2 tuần', plus2W), mk('Cuối HK', endW)];
    const seen = new Set();
    return list.filter((p) => {
      if (seen.has(p.iso)) return false;
      seen.add(p.iso);
      return true;
    });
  }, [data.calendar, currentWeek]);

  const cutoffDateLabel = useMemo(() => {
    if (!cutoffDate) return '';
    return formatFullDate(parseISODate(cutoffDate));
  }, [cutoffDate]);

  const teacherMap = useMemo(
    () => Object.fromEntries(data.teachers.map((t) => [t.id, t])),
    [data.teachers]
  );

  // Enrich every active non-transfer assignment with automatic progress as of currentWeek
  // plus projected completion date & cutoff classification (progress % is NEVER modified!)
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
        const prog = computeAssignmentProgress(a, currentWeek, data.calendar, effectiveAsOfISO);
        const cutoff = classifyAssignmentByCutoff(a, prog, data.calendar, cutoffDate);
        return { assignment: a, teacher, prog, cutoff };
      });
  }, [data.assignments, teacherMap, currentWeek, data.calendar, effectiveAsOfISO, cutoffDate]);

  // Summary counts for the selected cutoff date
  const cutoffStats = useMemo(() => {
    if (!cutoffDate) return null;
    let soon100 = 0;
    let already100 = 0;
    let shortHours = 0;
    let afterCutoff = 0;
    for (const item of enrichedCourses) {
      if (item.cutoff.bucket === 'soon_100') soon100++;
      else if (item.cutoff.bucket === 'already_100') already100++;
      else if (item.cutoff.bucket === 'short_hours') shortHours++;
      else if (item.cutoff.bucket === 'after_cutoff') afterCutoff++;
    }
    return { soon100, already100, total100: soon100 + already100, shortHours, afterCutoff };
  }, [enrichedCourses, cutoffDate]);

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
          soon100Count: 0,
          already100BeforeCount: 0,
          shortBeforeCount: 0,
          earliestSoonIso: '9999-99-99',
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
      if (item.cutoff?.bucket === 'soon_100') {
        grp.soon100Count++;
        const iso = item.cutoff.completion?.endDateISO || '9999-99-99';
        if (iso < grp.earliestSoonIso) grp.earliestSoonIso = iso;
      } else if (item.cutoff?.bucket === 'already_100') {
        grp.already100BeforeCount++;
      } else if (item.cutoff?.bucket === 'short_hours') {
        grp.shortBeforeCount++;
      }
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

      const sortedCourses = cutoffDate
        ? [...g.courses].sort((a, b) => compareByCutoff(a.cutoff, b.cutoff))
        : g.courses;

      return {
        ...g,
        courses: sortedCourses,
        totalHours,
        taughtHours,
        remainingHours,
        percent,
        summaryState,
        hasUnscheduled: g.unscheduledCount > 0,
      };
    });

    // Sort: if cutoffDate is active, prioritize teachers with courses finishing before cutoff!
    list.sort((a, b) => {
      if (cutoffDate) {
        const aHasSoon = a.soon100Count > 0 ? 1 : 0;
        const bHasSoon = b.soon100Count > 0 ? 1 : 0;
        if (aHasSoon !== bHasSoon) return bHasSoon - aHasSoon;
        if (aHasSoon && bHasSoon) {
          if (a.earliestSoonIso !== b.earliestSoonIso) {
            return a.earliestSoonIso.localeCompare(b.earliestSoonIso);
          }
          if (b.soon100Count !== a.soon100Count) return b.soon100Count - a.soon100Count;
        }
        const aHasDone = a.already100BeforeCount > 0 ? 1 : 0;
        const bHasDone = b.already100BeforeCount > 0 ? 1 : 0;
        if (aHasDone !== bHasDone) return bHasDone - aHasDone;
      }
      if (a.teacher.type !== b.teacher.type) {
        return a.teacher.type === 'co_huu' ? -1 : 1;
      }
      if (b.percent !== a.percent) return b.percent - a.percent;
      return a.teacher.name.localeCompare(b.teacher.name, 'vi');
    });

    return list;
  }, [enrichedCourses, cutoffDate]);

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
      if (cutoffDate) {
        if (cutoffMode === 'only_soon' && tr.soon100Count === 0) return false;
        if (cutoffMode === 'only_before' && tr.soon100Count + tr.already100BeforeCount === 0) return false;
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
  }, [teacherReports, search, typeFilter, stateFilter, cutoffDate, cutoffMode]);

  // Filtered & sorted flat courses list (cutoff ONLY sorts/filters — NEVER alters real progress %!)
  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = enrichedCourses.filter((item) => {
      if (typeFilter !== 'ALL' && item.teacher.type !== typeFilter) return false;
      if (stateFilter !== 'ALL' && item.prog.state !== stateFilter) return false;
      if (cutoffDate) {
        if (cutoffMode === 'only_soon' && item.cutoff.bucket !== 'soon_100') return false;
        if (
          cutoffMode === 'only_before' &&
          item.cutoff.bucket !== 'soon_100' &&
          item.cutoff.bucket !== 'already_100'
        ) {
          return false;
        }
      }
      if (!q) return true;
      return (
        item.teacher.name.toLowerCase().includes(q) ||
        item.assignment.subject.toLowerCase().includes(q) ||
        item.assignment.className.toLowerCase().includes(q)
      );
    });

    if (cutoffDate) {
      return [...list].sort((a, b) => {
        const cmp = compareByCutoff(a.cutoff, b.cutoff);
        if (cmp !== 0) return cmp;
        return a.assignment.className.localeCompare(b.assignment.className, 'vi');
      });
    }
    return list;
  }, [enrichedCourses, search, typeFilter, stateFilter, cutoffDate, cutoffMode]);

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
                  {effectiveAsOfISO ? (
                    <>
                      Thống kê tính theo ngày thực tế:{' '}
                      <strong className="text-emerald-300">Hôm nay ({effectiveAsOfLabel})</strong> · trong Tuần{' '}
                      {displayCurrentWeek} ({formatShortDate(weekInfo.start)} – {formatShortDate(weekInfo.end)})
                      <button
                        type="button"
                        onClick={() => setUseFullCurrentWeek(true)}
                        className="ml-2 px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 text-indigo-100 border border-white/20 text-[11px] font-semibold transition cursor-pointer"
                      >
                        Xem hết Tuần {displayCurrentWeek}
                      </button>
                    </>
                  ) : (
                    <>
                      Thống kê tự động tính đến hết{' '}
                      <strong className="text-white">Tuần {displayCurrentWeek}</strong> (Thứ 2{' '}
                      {formatFullDate(weekInfo.start)} –{' '}
                      {Number(data.calendar?.weekEndOffsetDays) === 6 ? 'Chủ nhật' : 'Thứ 7'}{' '}
                      {formatFullDate(weekInfo.end)})
                      {autoTodayISO && (
                        <button
                          type="button"
                          onClick={() => setUseFullCurrentWeek(false)}
                          className="ml-2 px-2 py-0.5 rounded bg-emerald-500/25 hover:bg-emerald-500/40 text-emerald-200 border border-emerald-400/40 text-[11px] font-semibold transition cursor-pointer"
                        >
                          Về hôm nay ({formatShortDate(parseISODate(autoTodayISO))})
                        </button>
                      )}
                    </>
                  )}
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

        {/* Cutoff Date Sort Bar: Find courses reaching 100% BEFORE a target date (e.g., exam/inspection date) without altering % labels */}
        <div
          className={`px-4 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5 text-xs transition-colors ${
            cutoffDate ? 'bg-violet-50/80' : 'bg-white'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-bold text-slate-700">
              <CalendarCheck
                className={`w-4 h-4 ${cutoffDate ? 'text-violet-700' : 'text-indigo-500'}`}
              />
              Môn đạt 100% trước ngày:
            </span>
            <input
              type="date"
              value={cutoffDate}
              onChange={(e) => setCutoffDate(e.target.value)}
              className={`px-2.5 py-1 text-xs rounded-lg border font-semibold focus:outline-none focus:ring-2 focus:ring-violet-500 ${
                cutoffDate
                  ? 'border-violet-400 bg-white text-violet-950'
                  : 'border-slate-200 bg-slate-50 text-slate-700'
              }`}
              title="Chọn ngày mốc kiểm tra/thi — chỉ xếp ưu tiên (sort) môn xong trước ngày này, giữ nguyên nhãn % thực tế"
            />
            <div className="flex flex-wrap items-center gap-1">
              {cutoffPresets.map((p) => {
                const active = cutoffDate === p.iso;
                return (
                  <button
                    key={p.iso}
                    type="button"
                    onClick={() => setCutoffDate(active ? '' : p.iso)}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition cursor-pointer ${
                      active
                        ? 'bg-violet-600 text-white border-violet-600'
                        : 'bg-slate-50 hover:bg-violet-50 text-slate-600 hover:text-violet-800 border-slate-200'
                    }`}
                  >
                    {p.label} ({p.short})
                  </button>
                );
              })}
            </div>
            {cutoffDate && (
              <button
                type="button"
                onClick={() => {
                  setCutoffDate('');
                  setCutoffMode('sort');
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-slate-600 hover:text-rose-700 hover:bg-rose-50 border border-slate-200 bg-white cursor-pointer"
              >
                <X className="w-3 h-3" />
                Bỏ mốc
              </button>
            )}
          </div>

          {cutoffDate && cutoffStats ? (
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-lg border border-violet-200 bg-white overflow-hidden text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setCutoffMode('sort')}
                  className={`px-2.5 py-1 inline-flex items-center gap-1 cursor-pointer transition ${
                    cutoffMode === 'sort'
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-600 hover:bg-violet-50'
                  }`}
                  title="Giữ đủ toàn bộ danh sách, chỉ đưa môn sắp/đã 100% trước ngày mốc lên đầu"
                >
                  <ArrowUpDown className="w-3 h-3" />
                  Chỉ xếp lên đầu
                </button>
                <button
                  type="button"
                  onClick={() => setCutoffMode('only_soon')}
                  className={`px-2.5 py-1 cursor-pointer transition border-l border-violet-200 ${
                    cutoffMode === 'only_soon'
                      ? 'bg-violet-600 text-white'
                      : 'text-violet-800 hover:bg-violet-50'
                  }`}
                  title="Chỉ hiện các môn đang dạy (<100%) sẽ đạt 100% trước ngày mốc"
                >
                  Sắp 100% ({cutoffStats.soon100})
                </button>
                <button
                  type="button"
                  onClick={() => setCutoffMode('only_before')}
                  className={`px-2.5 py-1 cursor-pointer transition border-l border-violet-200 ${
                    cutoffMode === 'only_before'
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-700 hover:bg-violet-50'
                  }`}
                  title="Hiện tất cả môn sẽ hoặc đã đạt 100% trước ngày mốc"
                >
                  Đủ 100% trước {cutoffDateLabel.slice(0, 5)} ({cutoffStats.total100})
                </button>
              </div>
              {cutoffStats.shortHours > 0 && (
                <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 text-[10.5px] font-bold">
                  {cutoffStats.shortHours} môn hết lịch nhưng thiếu giờ
                </span>
              )}
              <span className="text-[10.5px] text-slate-500 italic">
                (Nhãn % giữ nguyên theo{' '}
                {effectiveAsOfISO
                  ? `ngày ${formatShortDate(parseISODate(effectiveAsOfISO))}`
                  : `Tuần ${displayCurrentWeek}`}
                )
              </span>
            </div>
          ) : (
            <span className="text-[11px] text-slate-400">
              Chọn ngày kiểm tra để đẩy môn sắp đạt 100% lên đầu mà không làm đổi nhãn %
            </span>
          )}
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
                              <div className="font-bold text-slate-900 text-[13px] flex flex-wrap items-center gap-1.5">
                                <span>{tr.teacher.name}</span>
                                {cutoffDate && tr.soon100Count > 0 && (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-violet-100 text-violet-800 border border-violet-300">
                                    {tr.soon100Count} môn sắp 100% trước {cutoffDateLabel.slice(0, 5)}
                                  </span>
                                )}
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
                                    <th className="py-2 px-3 text-center font-bold">Dự kiến xong</th>
                                    <th className="py-2 px-3 text-right font-bold">Đã dạy / Tổng</th>
                                    <th className="py-2 px-3 text-center font-bold w-36">Tiến độ</th>
                                    <th className="py-2 px-3 text-center font-bold">Chế độ</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {tr.courses.map(({ assignment: a, prog, cutoff }) => {
                                    const st = STATE_BADGE[prog.state] || STATE_BADGE.in_progress;
                                    const segRange = (a.segments || [])
                                      .map((s) => `T${s.startWeek + weekOffset}→T${s.endWeek + weekOffset}`)
                                      .join(', ');
                                    const comp = cutoff?.completion;
                                    return (
                                      <tr
                                        key={a.id}
                                        className={
                                          cutoff?.bucket === 'soon_100'
                                            ? 'bg-violet-50/50 hover:bg-violet-50'
                                            : 'hover:bg-slate-50'
                                        }
                                      >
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
                                        <td className="py-2 px-3 text-center whitespace-nowrap">
                                          {comp ? (
                                            <div className="inline-flex flex-col items-center gap-0.5">
                                              <span
                                                className={`font-mono font-semibold ${
                                                  cutoff?.bucket === 'soon_100'
                                                    ? 'text-violet-800'
                                                    : cutoff?.bucket === 'after_cutoff'
                                                    ? 'text-slate-400'
                                                    : 'text-slate-700'
                                                }`}
                                                title={`Dự kiến kết thúc ${comp.dayShort}, ${comp.endDateFull} (Tuần ${comp.displayEndWeek})`}
                                              >
                                                {comp.dayShort} {comp.endDateShort}
                                              </span>
                                              {cutoff?.bucket === 'soon_100' && (
                                                <span className="px-1.5 py-0.2 rounded bg-violet-100 text-violet-800 border border-violet-300 text-[9px] font-bold">
                                                  Sắp 100%
                                                </span>
                                              )}
                                              {cutoff?.bucket === 'short_hours' && (
                                                <span className="px-1.5 py-0.2 rounded bg-amber-100 text-amber-900 border border-amber-300 text-[9px] font-bold">
                                                  Thiếu giờ ({comp.projectedFinalPercent}%)
                                                </span>
                                              )}
                                            </div>
                                          ) : (
                                            <span className="text-slate-400">—</span>
                                          )}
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
                  <th className="py-2.5 px-3 text-center font-bold whitespace-nowrap">Dự kiến xong</th>
                  <th className="py-2.5 px-3 text-right font-bold">Đã dạy</th>
                  <th className="py-2.5 px-3 text-right font-bold">Tổng tiết</th>
                  <th className="py-2.5 px-3 text-right font-bold">Còn lại</th>
                  <th className="py-2.5 px-4 font-bold w-44">Tiến độ (%)</th>
                  <th className="py-2.5 px-3 text-center font-bold">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCourses.map(({ assignment: a, teacher, prog, cutoff }, idx) => {
                  const st = STATE_BADGE[prog.state] || STATE_BADGE.in_progress;
                  const segRange = (a.segments || [])
                    .map((s) => `T${s.startWeek + weekOffset}→T${s.endWeek + weekOffset}`)
                    .join(', ');
                  const comp = cutoff?.completion;
                  const isSoon = cutoff?.bucket === 'soon_100';
                  const isShort = cutoff?.bucket === 'short_hours';
                  const isAfter = cutoff?.bucket === 'after_cutoff';
                  return (
                    <tr
                      key={a.id}
                      className={
                        isSoon
                          ? 'bg-violet-50/50 hover:bg-violet-50/90'
                          : isShort
                          ? 'bg-amber-50/40 hover:bg-amber-50/80'
                          : 'hover:bg-slate-50'
                      }
                    >
                      <td className="py-2 px-3 text-center text-slate-500 font-bold">{idx + 1}</td>
                      <td className="py-2 px-3 font-semibold text-slate-900 whitespace-nowrap">
                        {teacher.name}
                      </td>
                      <td className="py-2 px-3 font-bold text-slate-800 whitespace-nowrap">
                        {a.className} <span className="text-[10px] text-slate-500">N{a.group}</span>
                      </td>
                      <td className="py-2 px-3 font-medium text-slate-900">{a.subject}</td>
                      <td className="py-2 px-3 text-center font-mono text-slate-600">{segRange || '—'}</td>
                      <td className="py-2 px-3 text-center whitespace-nowrap">
                        {comp ? (
                          <div className="inline-flex flex-col items-center gap-0.5">
                            <span
                              className={`font-mono text-[11px] font-bold ${
                                isSoon
                                  ? 'text-violet-800'
                                  : isShort
                                  ? 'text-amber-800'
                                  : isAfter
                                  ? 'text-slate-400'
                                  : 'text-slate-700'
                              }`}
                              title={`Dự kiến kết thúc ${comp.dayShort}, ${comp.endDateFull} (Tuần ${comp.displayEndWeek})`}
                            >
                              {comp.dayShort} {comp.endDateShort}
                            </span>
                            {isSoon && (
                              <span className="px-1.5 py-0.5 rounded bg-violet-100 text-violet-800 border border-violet-300 text-[9px] font-bold leading-none">
                                Sắp 100% trước {cutoffDateLabel.slice(0, 5)}
                              </span>
                            )}
                            {cutoff?.bucket === 'already_100' && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 text-[9px] font-semibold leading-none">
                                Trước {cutoffDateLabel.slice(0, 5)}
                              </span>
                            )}
                            {isShort && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 text-[9px] font-bold leading-none">
                                Thiếu giờ ({comp.projectedFinalPercent}%)
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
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
