import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  CalendarCheck,
  Download,
  Edit3,
  Filter,
  GitFork,
  Plus,
  Printer,
  Search,
  Trash2,
  UserRoundPen,
  X,
} from 'lucide-react';
import {
  addDays,
  buildWeeks,
  classifyAssignmentByCutoff,
  compareByCutoff,
  computeAssignmentProgress,
  formatAssignmentSlotDisplay,
  formatFullDate,
  formatShortDate,
  getAutoAsOfDateForWeek,
  getRealTeacherShortName,
  getRemainderInfo,
  parseISODate,
  toISODate,
} from '../utils/calendar';
import {
  GanttHeaderDateRow,
  GanttHeaderMonthRow,
  GanttHeaderWeekRow,
  GanttTimelineRowCells,
} from './GanttTimelineCells';
import SubjectProgressCell from './SubjectProgressCell';
import OfficialSignatures from './OfficialSignatures';
import { SheetZoomControls, useSheetZoom } from './SheetZoomBar';

export default function TienDoLopView({
  data,
  initialClassFilter = 'ALL',
  onCycleStatus,
  onEditAssignment,
  onAddAssignment,
  onReplaceTeacher,
  onSplitAssignment,
  onDeleteAssignment,
  onExportExcel,
}) {
  const [classFilter, setClassFilter] = useState(initialClassFilter);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [onlyChanged, setOnlyChanged] = useState(false);
  const [showRemainderHints, setShowRemainderHints] = useState(true);
  const [search, setSearch] = useState('');
  const [cutoffDate, setCutoffDate] = useState(''); // 'YYYY-MM-DD' — sort/filter courses finishing 100% before date (NEVER alters % label!)
  const [cutoffMode, setCutoffMode] = useState('sort'); // 'sort' | 'only_soon' | 'only_before'

  const containerRef = useRef(null);
  const tableRef = useRef(null);

  React.useEffect(() => {
    setClassFilter(initialClassFilter);
  }, [initialClassFilter]);

  const currentWeek = data.meta.currentWeek == null ? 1 : Number(data.meta.currentWeek);
  const weekOffset = Number(data.calendar?.weekNumberOffset) || 0;
  const displayCurrentWeek = currentWeek === 0 ? 0 : currentWeek + weekOffset;
  const autoTodayISO = useMemo(
    () => getAutoAsOfDateForWeek(currentWeek, data.calendar),
    [currentWeek, data.calendar]
  );

  const cutoffPresets = useMemo(() => {
    const baseStart = parseISODate(data.calendar?.startDate || '2026-09-07');
    const progWks = Number(data.calendar?.progressWeeks || data.calendar?.totalWeeks || 20);
    const nextW = Math.min(progWks + 1, Math.max(2, currentWeek + 1));
    const plus2W = Math.min(progWks + 1, Math.max(3, currentWeek + 2));
    const mk = (label, wkNum) => {
      const dt = addDays(baseStart, (wkNum - 1) * 7);
      return { label, iso: toISODate(dt), short: formatShortDate(dt) };
    };
    const list = [mk('Tuần sau', nextW), mk('+2 tuần', plus2W)];
    const seen = new Set();
    return list.filter((p) => {
      if (seen.has(p.iso)) return false;
      seen.add(p.iso);
      return true;
    });
  }, [data.calendar, currentWeek]);

  const cutoffDateLabel = useMemo(
    () => (cutoffDate ? formatFullDate(parseISODate(cutoffDate)) : ''),
    [cutoffDate]
  );

  const weekCount = data.calendar.progressWeeks || data.calendar.totalWeeks || 23;
  const { weeks, monthGroups } = useMemo(
    () => buildWeeks(data.calendar, weekCount),
    [data.calendar, weekCount]
  );

  const zoom = useSheetZoom(containerRef, tableRef, [
    weekCount,
    classFilter,
    statusFilter,
    onlyChanged,
    search,
    cutoffDate,
    cutoffMode,
  ]);

  const teacherMap = useMemo(
    () => Object.fromEntries(data.teachers.map((t) => [t.id, t])),
    [data.teachers]
  );

  const cutoffStats = useMemo(() => {
    if (!cutoffDate) return null;
    let soon100 = 0;
    let already100 = 0;
    let shortHours = 0;
    for (const a of data.assignments) {
      if (!a.activeInProgress || a.status === 'transfer') continue;
      const prog = computeAssignmentProgress(a, currentWeek, data.calendar);
      const info = classifyAssignmentByCutoff(a, prog, data.calendar, cutoffDate);
      if (info.bucket === 'soon_100') soon100++;
      else if (info.bucket === 'already_100') already100++;
      else if (info.bucket === 'short_hours') shortHours++;
    }
    return { soon100, already100, total100: soon100 + already100, shortHours };
  }, [data.assignments, currentWeek, data.calendar, cutoffDate]);

  const groupedByClass = useMemo(() => {
    const q = search.trim().toLowerCase();
    const active = data.assignments.filter((a) => a.activeInProgress);

    const groups = data.classes
      .filter((cls) => classFilter === 'ALL' || cls === classFilter)
      .map((cls, idx) => {
        const enrichedRows = active
          .filter((a) => a.className === cls)
          .map((a) => {
            const prog = computeAssignmentProgress(a, currentWeek, data.calendar);
            const cutoff = classifyAssignmentByCutoff(a, prog, data.calendar, cutoffDate);
            return { a, prog, cutoff };
          })
          .filter(({ a, prog, cutoff }) => {
            if (statusFilter !== 'ALL' && prog.state !== statusFilter) return false;
            if (onlyChanged && !a.isTeacherChanged) return false;
            if (cutoffDate) {
              if (cutoffMode === 'only_soon' && cutoff.bucket !== 'soon_100') return false;
              if (
                cutoffMode === 'only_before' &&
                cutoff.bucket !== 'soon_100' &&
                cutoff.bucket !== 'already_100'
              ) {
                return false;
              }
            }
            if (q) {
              const tname = (teacherMap[a.teacherId]?.name || '').toLowerCase();
              return (
                a.subject.toLowerCase().includes(q) ||
                tname.includes(q) ||
                cls.toLowerCase().includes(q) ||
                (a.room || '').toLowerCase().includes(q) ||
                (a.scheduleSlot || '').toLowerCase().includes(q)
              );
            }
            return true;
          });

        if (cutoffDate) {
          enrichedRows.sort((x, y) => compareByCutoff(x.cutoff, y.cutoff));
        }

        const totalHours = enrichedRows.reduce(
          (sum, r) => sum + (Number(r.a.theoryHours) || 0) + (Number(r.a.practiceHours) || 0),
          0
        );
        const bestRank = enrichedRows.length
          ? Math.min(...enrichedRows.map((r) => r.cutoff.sortRank))
          : 99;
        const earliestSoonIso = enrichedRows
          .filter((r) => r.cutoff.bucket === 'soon_100')
          .map((r) => r.cutoff.completion?.endDateISO || '9999-99-99')
          .sort()[0] || '9999-99-99';

        return { cls, stt: idx + 1, rows: enrichedRows, totalHours, bestRank, earliestSoonIso };
      })
      .filter((g) => g.rows.length > 0);

    if (cutoffDate) {
      groups.sort((a, b) => {
        if (a.bestRank !== b.bestRank) return a.bestRank - b.bestRank;
        if (a.earliestSoonIso !== b.earliestSoonIso) {
          return a.earliestSoonIso.localeCompare(b.earliestSoonIso);
        }
        return a.stt - b.stt;
      });
    }

    return groups;
  }, [
    data.assignments,
    data.classes,
    data.calendar,
    currentWeek,
    classFilter,
    statusFilter,
    onlyChanged,
    search,
    teacherMap,
    cutoffDate,
    cutoffMode,
  ]);

  const grandTotalHours = groupedByClass.reduce((s, g) => s + g.totalHours, 0);
  const grandTotalRows = groupedByClass.reduce((s, g) => s + g.rows.length, 0);

  return (
    <div
      className={
        zoom.isFullscreen
          ? 'fixed inset-0 z-50 bg-slate-50 p-3 flex flex-col gap-2.5 overflow-hidden'
          : 'space-y-3'
      }
    >
      {/* Toolbar */}
      <div className="no-print bg-white rounded-xl border border-slate-200 p-2.5 shadow-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm lớp, môn, GV, phòng..."
              className="pl-8 pr-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 w-44"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-white font-medium text-slate-700"
            >
              <option value="ALL">Tất cả lớp ({data.classes.length})</option>
              {data.classes.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-white font-medium text-slate-700"
            >
              <option value="ALL">Mọi trạng thái</option>
              <option value="completed">✅ Hoàn thành 100%</option>
              <option value="in_progress">🔵 Đang dạy (Loading)</option>
              <option value="upcoming">⚪ Chưa tới tuần (0%)</option>
              <option value="unscheduled">🟥 Chưa lên lịch (Nét đứt)</option>
              <option value="transfer">🏫 Chuyển khoa</option>
            </select>
          </div>

          <label className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyChanged}
              onChange={(e) => setOnlyChanged(e.target.checked)}
              className="rounded text-red-600"
            />
            Đổi GV
          </label>

          <label
            className="inline-flex items-center gap-1 text-xs font-medium text-amber-900 bg-amber-50/70 border border-amber-200 rounded-lg px-2 py-1.5 cursor-pointer select-none"
            title="Hiển thị ô nét đứt +2/+3 ở tuần kế tiếp và nhãn 5t cho môn lẻ 1 tiết gộp buổi cuối"
          >
            <input
              type="checkbox"
              checked={showRemainderHints}
              onChange={(e) => setShowRemainderHints(e.target.checked)}
              className="rounded text-amber-600"
            />
            Tiết lẻ
          </label>

          {/* Cutoff Date Sort Control (NEVER alters real % labels!) */}
          <div
            className={`inline-flex flex-wrap items-center gap-1.5 px-2 py-1 rounded-lg border text-xs ${
              cutoffDate
                ? 'bg-violet-50 border-violet-300 text-violet-950'
                : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            <CalendarCheck className={`w-3.5 h-3.5 ${cutoffDate ? 'text-violet-700' : 'text-indigo-500'}`} />
            <span className="font-semibold whitespace-nowrap">Xong trước:</span>
            <input
              type="date"
              value={cutoffDate}
              onChange={(e) => setCutoffDate(e.target.value)}
              className="text-xs bg-white border border-slate-200 rounded px-1.5 py-0.5 font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-violet-500"
              title="Chọn ngày kiểm tra — chỉ sort môn đạt 100% trước ngày này lên đầu, không đổi nhãn %"
            />
            {!cutoffDate &&
              cutoffPresets.map((p) => (
                <button
                  key={p.iso}
                  type="button"
                  onClick={() => setCutoffDate(p.iso)}
                  className="px-1.5 py-0.5 rounded bg-white hover:bg-violet-100 text-[10.5px] font-semibold text-slate-600 hover:text-violet-800 border border-slate-200 cursor-pointer"
                >
                  {p.short}
                </button>
              ))}
            {cutoffDate && cutoffStats && (
              <>
                <select
                  value={cutoffMode}
                  onChange={(e) => setCutoffMode(e.target.value)}
                  className="text-[11px] font-bold bg-white border border-violet-300 rounded px-1.5 py-0.5 text-violet-900"
                >
                  <option value="sort">Xếp lên đầu (Sort)</option>
                  <option value="only_soon">Chỉ sắp 100% ({cutoffStats.soon100})</option>
                  <option value="only_before">Đủ 100% trước mốc ({cutoffStats.total100})</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    setCutoffDate('');
                    setCutoffMode('sort');
                  }}
                  title="Bỏ mốc ngày"
                  className="p-0.5 rounded hover:bg-rose-100 text-slate-500 hover:text-rose-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SheetZoomControls
            fitMode={zoom.fitMode}
            effectiveZoom={zoom.effectiveZoom}
            isFullscreen={zoom.isFullscreen}
            onToggleFit={zoom.toggleFit}
            onZoomIn={zoom.zoomIn}
            onZoomOut={zoom.zoomOut}
            onSetZoom={zoom.setExactZoom}
            onToggleFullscreen={() => zoom.setIsFullscreen((v) => !v)}
          />

          <button
            onClick={() => onAddAssignment(classFilter !== 'ALL' ? classFilter : data.classes[0])}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Thêm môn
          </button>
          <button
            onClick={onExportExcel}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Excel
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold transition cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            In
          </button>
        </div>
      </div>

      {/* Cutoff Date Active Ribbon */}
      {cutoffDate && cutoffStats && (
        <div className="no-print bg-violet-50 border border-violet-200 rounded-xl px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2 text-violet-950">
          <div className="flex flex-wrap items-center gap-2">
            <ArrowUpDown className="w-3.5 h-3.5 text-violet-700 shrink-0" />
            <span>
              Đang {cutoffMode === 'sort' ? 'xếp ưu tiên' : 'lọc'} các môn kết thúc <strong>100% trước ngày {cutoffDateLabel}</strong>:
            </span>
            <span className="px-2 py-0.5 rounded bg-violet-200/80 text-violet-950 font-bold">
              {cutoffStats.soon100} môn sắp 100%
            </span>
            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 font-semibold border border-emerald-200">
              {cutoffStats.already100} môn đã 100%
            </span>
            {cutoffStats.shortHours > 0 && (
              <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-semibold border border-amber-300">
                {cutoffStats.shortHours} môn thiếu giờ
              </span>
            )}
          </div>
          <span className="text-[11px] text-violet-700 italic">
            Nhãn % tiến độ giữ nguyên thực tế theo{' '}
            {autoTodayISO
              ? `ngày ${formatFullDate(parseISODate(autoTodayISO))} (Tuần ${displayCurrentWeek})`
              : `Tuần ${displayCurrentWeek}`}
          </span>
        </div>
      )}

      {/* Legend Bar */}
      {!zoom.isFullscreen && (
        <div className="no-print flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-slate-500 font-medium">
              {autoTodayISO
                ? `Tự động theo ngày ${formatFullDate(parseISODate(autoTodayISO))} · Tuần ${displayCurrentWeek} (bấm ô môn để chuyển Tự động ↔ Chưa lên lịch):`
                : `Tự động theo Tuần ${displayCurrentWeek} (bấm ô môn để chuyển Tự động ↔ Chưa lên lịch):`}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-4 h-3 rounded bg-emerald-200 border-l-2 border-emerald-600 inline-block" />
              Hoàn thành 100%
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-5 h-3 rounded bg-white border border-slate-300 overflow-hidden inline-flex">
                <span className="w-3 bg-sky-300 h-full" />
              </span>
              Đang dạy (Loading %)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-4 h-3 rounded bg-slate-100 border border-slate-300 inline-block" />
              Chưa tới tuần (0%)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-4 h-3 rounded bg-rose-50 border-[1.5px] border-dashed border-rose-500 inline-block" />
              Chưa lên lịch
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-3.5 h-3 rounded bg-orange-200 border border-orange-400 inline-block" />
              Nghỉ Tết
            </span>
            <span className="inline-flex items-center gap-1 text-red-600 font-bold">Chữ đỏ = GV mới thay</span>
            <span className="inline-flex items-center gap-1">
              <span className="px-1 py-0.5 rounded border border-dashed border-amber-500 bg-amber-50 text-amber-900 text-[10px] font-bold">
                +3
              </span>
              Dạy nốt tuần kế
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="px-1 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold">5t</span>
              Lẻ 1t gộp buổi cuối
            </span>
          </div>
          <div className="text-slate-500 font-medium">
            <strong>{grandTotalRows}</strong> môn/nhóm · <strong>{grandTotalHours.toLocaleString('vi-VN')}</strong> giờ
          </div>
        </div>
      )}

      {/* Official Sheet Container */}
      <div
        className={`print-container bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col ${
          zoom.isFullscreen ? 'flex-1 min-h-0' : ''
        }`}
      >
        {/* Official Title Header */}
        <div className={`px-5 border-b border-slate-200 bg-white ${zoom.isFullscreen ? 'py-2' : 'pt-4 pb-2.5'}`}>
          <div className="flex items-center justify-between">
            <div className="text-[11px] font-bold text-slate-800 leading-tight">
              <div>{data.meta.schoolName}</div>
              <div>{data.meta.facultyName}</div>
            </div>
            <div className="text-center">
              <h2 className="text-base sm:text-lg font-extrabold tracking-wide text-slate-900">TIẾN ĐỘ LỚP</h2>
              <p className="text-xs font-bold text-slate-700">
                {data.meta.semesterLabel} — NĂM HỌC {data.meta.academicYear}
              </p>
            </div>
            <div className="no-print text-[11px] text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-1 rounded-full font-semibold">
              Tuần {data.meta.currentWeek}
            </div>
          </div>
        </div>

        {/* Scrollable Gantt Table */}
        <div
          ref={containerRef}
          className={`gantt-scroll overflow-auto relative ${
            zoom.isFullscreen ? 'flex-1' : 'max-h-[75vh]'
          }`}
        >
          <table
            ref={tableRef}
            style={{ zoom: zoom.effectiveZoom }}
            className="official-table text-[10.5px] w-max min-w-full"
          >
            <thead className="sticky top-0 z-30 shadow-xs">
              <tr>
                <th rowSpan={5} className="bg-slate-100 w-7 min-w-[28px] text-center font-bold sticky left-0 z-40">
                  STT
                </th>
                <th rowSpan={5} className="bg-slate-100 w-36 min-w-[136px] text-center font-bold sticky left-[28px] z-40">
                  HỌ VÀ TÊN GIÁO VIÊN
                </th>
                <th rowSpan={5} className="bg-slate-100 w-40 min-w-[156px] text-center font-bold">
                  MÔN HỌC / MÔ ĐUN
                </th>
                <th colSpan={2} className="bg-slate-100 text-center font-bold py-0.5">
                  SỐ GIỜ
                </th>
                <th colSpan={5} className="bg-slate-100 text-center font-bold py-0.5">
                  THÁNG
                </th>
                <th colSpan={weeks.length} className="bg-slate-200 text-center font-bold py-0.5 tracking-wide">
                  THỜI GIAN BỐ TRÍ GIẢNG DẠY
                </th>
                <th rowSpan={5} className="bg-slate-100 w-10 text-center font-bold px-0.5 leading-tight">
                  GIỜ MÔN
                </th>
                <th rowSpan={5} className="bg-slate-100 w-11 text-center font-bold px-0.5 leading-tight">
                  TỔNG LỚP
                </th>
                <th rowSpan={5} className="bg-slate-100 w-14 text-center font-bold px-0.5">
                  GV DẠY
                </th>
                <th rowSpan={5} className="bg-slate-100 w-14 text-center font-bold px-0.5 leading-tight">
                  TIẾN ĐỘ ĐT
                </th>
                <th rowSpan={5} className="no-print bg-slate-100 w-16 text-center font-bold px-0.5">
                  THAO TÁC
                </th>
              </tr>

              <tr>
                <th rowSpan={4} className="bg-slate-50 w-7 text-center font-bold">LT</th>
                <th rowSpan={4} className="bg-slate-50 w-7 text-center font-bold">TH</th>
                <th colSpan={5} className="bg-slate-50 text-center font-bold text-[9.5px] py-0.5">
                  TUẦN
                </th>
                <GanttHeaderMonthRow monthGroups={monthGroups} />
              </tr>

              <tr>
                <th rowSpan={3} className="bg-slate-50 w-16 text-center font-bold">LỚP</th>
                <th rowSpan={3} className="bg-slate-50 w-9 text-center font-bold">PHÒNG</th>
                <th rowSpan={3} className="bg-slate-50 w-7 text-center font-bold">NH</th>
                <th rowSpan={3} className="bg-slate-50 w-7 text-center font-bold">SS</th>
                <th rowSpan={3} className="bg-slate-50 w-7 text-center font-bold">HS</th>
                <GanttHeaderWeekRow weeks={weeks} currentWeek={data.meta.currentWeek} />
              </tr>

              <tr>
                <GanttHeaderDateRow weeks={weeks} which="start" currentWeek={data.meta.currentWeek} />
              </tr>

              <tr>
                <GanttHeaderDateRow weeks={weeks} which="end" currentWeek={data.meta.currentWeek} />
              </tr>
            </thead>

            <tbody>
              {groupedByClass.map((grp) => (
                <React.Fragment key={grp.cls}>
                  {grp.rows.map(({ a, prog, cutoff }, idx) => {
                    const teacher = teacherMap[a.teacherId];
                    const hrs = (Number(a.theoryHours) || 0) + (Number(a.practiceHours) || 0);
                    const comp = cutoff?.completion;
                    const isSoon = cutoff?.bucket === 'soon_100';
                    const isShort = cutoff?.bucket === 'short_hours';

                    return (
                      <tr
                        key={a.id}
                        className={`transition-colors group ${
                          isSoon
                            ? 'bg-violet-50/45 hover:bg-violet-50/85'
                            : isShort
                            ? 'bg-amber-50/40 hover:bg-amber-50/80'
                            : 'hover:bg-indigo-50/30'
                        }`}
                      >
                        {idx === 0 && (
                          <td
                            rowSpan={grp.rows.length + 1}
                            className="text-center font-bold text-slate-800 bg-white sticky left-0 z-20 align-middle"
                          >
                            {grp.stt}
                          </td>
                        )}

                        <td
                          className={`px-1.5 py-1 sticky left-[28px] z-20 bg-white group-hover:bg-indigo-50 whitespace-nowrap ${
                            a.isTeacherChanged ? 'text-red-600 font-bold' : 'text-slate-900 font-medium'
                          }`}
                          title={a.changeNote || ''}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate max-w-[126px]">
                              {teacher ? teacher.name : a.teacherId}
                            </span>
                            {a.isTeacherChanged && (
                              <span
                                className="shrink-0 w-1.5 h-1.5 rounded-full bg-red-500"
                                title={a.changeNote || 'Đã thay đổi giáo viên'}
                              />
                            )}
                          </div>
                        </td>

                        {/* Auto-loading / Dashed Unscheduled Subject Cell — 1 click toggles mode */}
                        <SubjectProgressCell
                          subject={a.subject}
                          progress={prog}
                          onToggleMode={() =>
                            onCycleStatus(a.id, a.status === 'unscheduled' ? 'auto' : 'unscheduled')
                          }
                        />

                        <td className="text-center text-slate-700 font-mono">{a.theoryHours || ''}</td>
                        <td className="text-center text-slate-700 font-mono">{a.practiceHours || ''}</td>

                        {idx === 0 && (
                          <td
                            rowSpan={grp.rows.length}
                            className="text-center font-extrabold text-slate-900 bg-slate-50/70 align-middle px-1 whitespace-nowrap"
                          >
                            {grp.cls}
                          </td>
                        )}

                        <td className="text-center font-mono font-semibold text-slate-700">{a.room || ''}</td>
                        <td className="text-center text-slate-700">{a.group}</td>
                        <td className="text-center text-slate-700">{a.studentCount || ''}</td>
                        <td className="text-center text-slate-600">{a.coefficient}</td>

                        <GanttTimelineRowCells
                          weeks={weeks}
                          segments={a.segments}
                          currentWeek={data.meta.currentWeek}
                          status={prog.state}
                          useStatusColor={true}
                          remainderInfo={getRemainderInfo(a, data.calendar)}
                          showRemainderHints={showRemainderHints}
                          onClickBar={() => onEditAssignment(a)}
                        />

                        <td className="text-center font-bold text-slate-800 font-mono">{hrs}</td>
                        {idx === 0 && (
                          <td
                            rowSpan={grp.rows.length}
                            className="text-center text-slate-400 bg-white"
                          />
                        )}
                        <td className="text-center text-slate-700 font-medium whitespace-nowrap px-0.5">
                          {getRealTeacherShortName(a, teacherMap)}
                        </td>
                        <td className="text-center font-semibold text-indigo-700 whitespace-pre-line leading-tight text-[10.5px] px-1">
                          <div>
                            {formatAssignmentSlotDisplay(a, Number(data.calendar?.weekNumberOffset) || 0)}
                          </div>
                          {cutoffDate && comp && (
                            <div
                              className={`mt-0.5 text-[9.5px] font-bold rounded px-1 inline-block ${
                                isSoon
                                  ? 'bg-violet-100 text-violet-800 border border-violet-300'
                                  : isShort
                                  ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                  : cutoff?.bucket === 'already_100'
                                  ? 'bg-slate-100 text-slate-600'
                                  : 'text-slate-400 font-normal'
                              }`}
                              title={`Dự kiến xong ${comp.dayShort}, ${comp.endDateFull} (Tuần ${comp.displayEndWeek})`}
                            >
                              {isSoon
                                ? `Sắp 100%: ${comp.dayShort} ${comp.endDateShort}`
                                : isShort
                                ? `Thiếu giờ (${comp.projectedFinalPercent}%)`
                                : `Xong ${comp.dayShort} ${comp.endDateShort}`}
                            </div>
                          )}
                        </td>
                        <td className="no-print text-center px-0.5 whitespace-nowrap">
                          <div className="inline-flex items-center gap-0.5">
                            <button
                              onClick={() => onEditAssignment(a)}
                              title="Chỉnh sửa môn / lịch"
                              className="p-0.5 rounded hover:bg-indigo-100 text-slate-600 hover:text-indigo-700 cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => onReplaceTeacher(a)}
                              title="Thay GV & tạo đợt nộp riêng cho Phòng ĐT"
                              className="p-0.5 rounded hover:bg-amber-100 text-amber-700 cursor-pointer"
                            >
                              <UserRoundPen className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => onSplitAssignment?.(a)}
                              title="Chia đôi môn (Đồng giảng 2 GV, VD 30% / 70%)"
                              className="p-0.5 rounded hover:bg-indigo-100 text-indigo-600 cursor-pointer"
                            >
                              <GitFork className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => onDeleteAssignment(a)}
                              title="Xóa dòng này"
                              className="p-0.5 rounded hover:bg-red-100 text-slate-400 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {/* Class Subtotal Row */}
                  <tr className="bg-slate-100 font-bold text-slate-900">
                    <td className="sticky left-[28px] z-20 bg-slate-100 px-1.5 py-1" />
                    <td className="px-1.5 py-1 text-right tracking-wide">TỔNG ({grp.cls}):</td>
                    <td colSpan={2} className="text-center font-mono text-indigo-800">
                      {grp.totalHours}
                    </td>
                    <td colSpan={5} className="text-center text-[9.5px] text-slate-500">
                      {grp.rows.length} môn/nhóm
                    </td>
                    <GanttTimelineRowCells
                      weeks={weeks}
                      currentWeek={data.meta.currentWeek}
                      isTotalRow={true}
                    />
                    <td className="text-center font-mono text-indigo-900">{grp.totalHours}</td>
                    <td className="text-center font-mono text-indigo-900 bg-indigo-50">{grp.totalHours}</td>
                    <td colSpan={2} />
                    <td className="no-print" />
                  </tr>
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>

        {/* Official Signatures */}
        {!zoom.isFullscreen && <OfficialSignatures meta={data.meta} />}
      </div>
    </div>
  );
}
