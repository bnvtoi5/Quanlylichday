import React, { useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  CalendarDays,
  Download,
  Edit3,
  FilePlus2,
  FolderPlus,
  GitFork,
  Plus,
  Printer,
  Trash2,
  UserPlus,
  UserRoundPen,
} from 'lucide-react';
import {
  buildWeeks,
  computeAssignmentProgress,
  computeTeacherWorkload,
  formatAssignmentSlotDisplay,
  getRemainderInfo,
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
import TeacherScheduleGridModal from './TeacherScheduleGridModal';

export default function TeacherPlanView({
  data,
  planType, // 'co_huu' | 'hop_dong' | 'chuyen'
  selectedBatchId,
  onSelectBatch,
  onCreateBatch,
  onEditBatch,
  onDeleteBatch,
  onAddTeacher,
  onEditTeacher,
  onAddAssignmentForTeacher,
  onEditAssignment,
  onCycleStatus,
  onDeleteAssignment,
  onReplaceTeacher,
  onSplitAssignment,
  onAddDuty,
  onDeleteDuty,
  onExportBatch,
}) {
  const [search, setSearch] = useState('');
  const [scheduleGridTeacherId, setScheduleGridTeacherId] = useState(null);
  const containerRef = useRef(null);
  const tableRef = useRef(null);

  const typeBatches = useMemo(
    () => data.batches.filter((b) => b.type === planType),
    [data.batches, planType]
  );

  const activeBatch =
    typeBatches.find((b) => b.id === selectedBatchId) || typeBatches[0] || null;

  const isCoHuu = planType === 'co_huu';
  const weekCount = data.calendar.totalWeeks || 26;
  const { weeks, monthGroups } = useMemo(
    () => buildWeeks(data.calendar, weekCount),
    [data.calendar, weekCount]
  );

  const zoom = useSheetZoom(containerRef, tableRef, [
    planType,
    activeBatch?.id,
    weekCount,
    search,
  ]);

  const teacherMap = useMemo(
    () => Object.fromEntries(data.teachers.map((t) => [t.id, t])),
    [data.teachers]
  );

  const batchMap = useMemo(
    () => Object.fromEntries(data.batches.map((b) => [b.id, b])),
    [data.batches]
  );

  const teacherBlocks = useMemo(() => {
    if (!activeBatch) return [];
    const bAsgns = data.assignments.filter((a) => a.batchId === activeBatch.id);
    const bDuties = (data.duties || []).filter((d) => d.batchId === activeBatch.id);

    const orderedIds = [];
    for (const a of bAsgns) {
      if (!orderedIds.includes(a.teacherId)) orderedIds.push(a.teacherId);
    }
    for (const d of bDuties) {
      if (!orderedIds.includes(d.teacherId)) orderedIds.push(d.teacherId);
    }
    // Also include teachers whose defaultBatchId is this batch even if 0 rows yet
    for (const t of data.teachers) {
      if (t.defaultBatchId === activeBatch.id && !orderedIds.includes(t.id)) {
        orderedIds.push(t.id);
      }
    }

    const q = search.trim().toLowerCase();
    return orderedIds
      .map((tid, idx) => {
        const teacher = teacherMap[tid] || {
          id: tid,
          name: tid,
          standardHours: isCoHuu ? 216 : 0,
          convertedStandardHours: isCoHuu ? 264 : 0,
          note: '',
        };
        const asgns = bAsgns.filter((a) => a.teacherId === tid);
        const duties = bDuties.filter((d) => d.teacherId === tid);
        const stats = computeTeacherWorkload(teacher, asgns, duties);
        return { stt: idx + 1, teacher, asgns, duties, stats };
      })
      .filter((blk) => {
        if (!q) return true;
        return (
          blk.teacher.name.toLowerCase().includes(q) ||
          blk.asgns.some(
            (a) =>
              a.subject.toLowerCase().includes(q) || a.className.toLowerCase().includes(q)
          )
        );
      });
  }, [activeBatch, data.assignments, data.duties, data.teachers, teacherMap, search, isCoHuu]);

  const batchTotalHours = teacherBlocks.reduce((s, b) => s + b.stats.totalHours, 0);
  const canDeleteActiveBatch = !!activeBatch?.isSupplement;

  if (!activeBatch) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
        <p className="text-slate-600 mb-4">Chưa có đợt nộp nào cho mục này.</p>
        <button
          onClick={() => onCreateBatch(planType)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold cursor-pointer"
        >
          <FolderPlus className="w-4 h-4" /> Tạo đợt nộp đầu tiên
        </button>
      </div>
    );
  }

  return (
    <div
      className={
        zoom.isFullscreen
          ? 'fixed inset-0 z-50 bg-slate-50 p-3 flex flex-col gap-2.5 overflow-hidden'
          : 'space-y-3'
      }
    >
      {/* Batch Selector Bar (Separate Sheets per Submission!) */}
      <div className="no-print bg-white rounded-xl border border-slate-200 p-2.5 shadow-xs space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {typeBatches.map((b) => {
              const isSelected = b.id === activeBatch.id;
              const cnt = data.assignments.filter((a) => a.batchId === b.id).length;
              return (
                <button
                  key={b.id}
                  onClick={() => onSelectBatch(b.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 border cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span>{b.name}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : b.isSupplement
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {cnt} môn
                  </span>
                </button>
              );
            })}

            <button
              onClick={() => onCreateBatch(planType)}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-dashed border-indigo-300 text-indigo-700 bg-indigo-50/50 hover:bg-indigo-50 transition flex items-center gap-1 cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              Đợt bổ sung mới
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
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
              onClick={() => onAddTeacher(planType, activeBatch.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Thêm GV
            </button>
            <button
              onClick={() => onExportBatch(activeBatch)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Excel đợt này
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              In
            </button>
          </div>
        </div>

        {/* Batch info & search */}
        {!zoom.isFullscreen && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
            <div className="flex items-center gap-2 text-slate-600">
              {activeBatch.isSupplement ? (
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[10px]">
                  BẢN NỘP RIÊNG / BỔ SUNG
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-bold text-[10px]">
                  BẢN CHÍNH ĐẦU KỲ
                </span>
              )}
              <span>{activeBatch.description}</span>
              <button
                onClick={() => onEditBatch?.(activeBatch)}
                title="Đổi tên / tiêu đề / ngày ký của đợt này"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 font-semibold text-[10px] cursor-pointer"
              >
                <Edit3 className="w-3 h-3" /> Sửa đợt
              </button>
              {canDeleteActiveBatch && (
                <button
                  onClick={() => onDeleteBatch?.(activeBatch)}
                  title="Xóa đợt bổ sung này (tự hoàn tác các môn từng bị đợt này thay thế về bản gốc)"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 font-semibold text-[10px] cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" /> Xóa đợt bổ sung
                </button>
              )}
            </div>
            <div className="flex items-center gap-3">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Lọc nhanh tên GV, môn, lớp..."
                className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 w-48"
              />
              <span className="text-slate-500">
                <strong>{teacherBlocks.length}</strong> GV ·{' '}
                <strong>{batchTotalHours.toLocaleString('vi-VN')}</strong> giờ
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Official Sheet Table */}
      <div
        className={`print-container bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col ${
          zoom.isFullscreen ? 'flex-1 min-h-0' : ''
        }`}
      >
        <div className={`px-5 border-b border-slate-200 bg-white ${zoom.isFullscreen ? 'py-2' : 'pt-4 pb-2.5'}`}>
          <div className="flex items-center justify-between">
            <div className="text-[11px] font-bold text-slate-800 leading-tight">
              <div>{data.meta.schoolName}</div>
              <div>{data.meta.facultyName}</div>
            </div>
            <div className="text-center">
              <h2 className="text-base sm:text-lg font-extrabold tracking-wide text-slate-900 uppercase">
                {activeBatch.docTitle || activeBatch.name}
              </h2>
              <p className="text-xs font-bold text-slate-700">
                {data.meta.semesterLabel} — NĂM HỌC {data.meta.academicYear}
              </p>
            </div>
            <div className="w-24" />
          </div>
        </div>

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
                <th rowSpan={5} className="bg-slate-100 w-36 min-w-[140px] text-center font-bold sticky left-[28px] z-40">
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
                <th colSpan={weeks.length} className="bg-slate-200 text-center font-bold py-0.5">
                  THỜI GIAN BỐ TRÍ GIẢNG DẠY
                </th>
                {isCoHuu ? (
                  <>
                    <th colSpan={3} className="bg-slate-100 text-center font-bold py-0.5 px-1">
                      NV KHÁC QUI ĐỔI
                    </th>
                    <th rowSpan={5} className="bg-slate-100 w-12 text-center font-bold px-0.5 leading-tight">
                      TỔNG GIỜ
                    </th>
                    <th rowSpan={5} className="bg-slate-100 w-12 text-center font-bold px-0.5 leading-tight">
                      CHUẨN HK
                    </th>
                    <th rowSpan={5} className="bg-slate-100 w-12 text-center font-bold px-0.5 leading-tight">
                      QUI ĐỔI
                    </th>
                    <th colSpan={2} className="bg-slate-100 text-center font-bold py-0.5 px-0.5">
                      SO SÁNH
                    </th>
                    <th rowSpan={5} className="bg-slate-100 w-24 text-center font-bold px-1">
                      GHI CHÚ
                    </th>
                    <th rowSpan={5} className="bg-slate-100 w-14 text-center font-bold px-0.5 leading-tight">
                      TIẾN ĐỘ ĐT
                    </th>
                  </>
                ) : (
                  <>
                    <th rowSpan={5} className="bg-slate-100 w-12 text-center font-bold px-0.5 leading-tight">
                      QUI ĐỔI
                    </th>
                    <th rowSpan={5} className="bg-slate-100 w-12 text-center font-bold px-0.5 leading-tight">
                      TỔNG GIỜ
                    </th>
                    <th rowSpan={5} className="bg-slate-100 w-28 text-center font-bold px-1">
                      GHI CHÚ
                    </th>
                    <th rowSpan={5} className="bg-slate-100 w-14 text-center font-bold px-0.5">
                      GV DẠY
                    </th>
                    <th rowSpan={5} className="bg-slate-100 w-14 text-center font-bold px-0.5 leading-tight">
                      TIẾN ĐỘ ĐT
                    </th>
                  </>
                )}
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
                {isCoHuu && (
                  <>
                    <th rowSpan={4} className="bg-slate-50 w-11 text-center font-bold px-0.5 leading-tight">CN</th>
                    <th rowSpan={4} className="bg-slate-50 w-11 text-center font-bold px-0.5 leading-tight">CV/KHÁC</th>
                    <th rowSpan={4} className="bg-slate-50 w-12 text-center font-bold px-0.5 leading-tight">QUI ĐỔI</th>
                    <th rowSpan={4} className="bg-slate-50 w-11 text-center font-bold px-0.5">VƯỢT</th>
                    <th rowSpan={4} className="bg-slate-50 w-11 text-center font-bold px-0.5">%</th>
                  </>
                )}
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
              {teacherBlocks.length === 0 ? (
                <tr>
                  <td colSpan={10 + weeks.length + (isCoHuu ? 11 : 6)} className="p-10 text-center text-slate-400">
                    Đợt nộp này chưa có phân công nào. Bấm <strong>Thêm GV mới</strong> hoặc dùng nút{' '}
                    <strong>Thay GV</strong> từ Tiến độ lớp để đưa phân công vào đây.
                  </td>
                </tr>
              ) : (
                teacherBlocks.map((blk) => {
                  const totalRowsInBlock = blk.asgns.length + blk.duties.length + 1;
                  return (
                    <React.Fragment key={blk.teacher.id}>
                      {/* Teaching rows */}
                      {blk.asgns.map((a, rIdx) => {
                        const hrs =
                          ((Number(a.theoryHours) || 0) + (Number(a.practiceHours) || 0)) *
                          (Number(a.coefficient) || 1);
                        const isSuperseded = !a.activeInProgress;
                        const supBatchName = a.supersededByBatchId
                          ? batchMap[a.supersededByBatchId]?.name
                          : null;
                        const prog = computeAssignmentProgress(a, data.meta.currentWeek, data.calendar);

                        return (
                          <tr
                            key={a.id}
                            className={`hover:bg-indigo-50/30 transition-colors ${
                              isSuperseded ? 'bg-slate-50/70 text-slate-400' : ''
                            }`}
                          >
                            {rIdx === 0 && (
                              <>
                                <td
                                  rowSpan={totalRowsInBlock}
                                  className="text-center font-bold text-slate-800 bg-white sticky left-0 z-10 align-middle"
                                >
                                  {blk.stt}
                                </td>
                                <td
                                  rowSpan={totalRowsInBlock}
                                  className="px-2.5 py-2 bg-white sticky left-[28px] z-20 align-middle"
                                >
                                  <div className="font-bold text-slate-900 leading-snug">
                                    {isCoHuu ? blk.teacher.name.toUpperCase() : blk.teacher.name}
                                  </div>
                                  <div className="no-print mt-1.5 flex flex-wrap gap-1">
                                    <button
                                      onClick={() => onAddAssignmentForTeacher(blk.teacher.id, activeBatch.id)}
                                      className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-semibold inline-flex items-center gap-0.5 cursor-pointer"
                                    >
                                      <Plus className="w-2.5 h-2.5" /> Môn
                                    </button>
                                    <button
                                      onClick={() => onAddDuty(blk.teacher.id, activeBatch.id)}
                                      className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 hover:bg-slate-200 font-semibold inline-flex items-center gap-0.5 cursor-pointer"
                                    >
                                      <Briefcase className="w-2.5 h-2.5" /> NV khác
                                    </button>
                                    <button
                                      onClick={() => onEditTeacher(blk.teacher)}
                                      className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer"
                                      title="Sửa định mức giờ chuẩn / ghi chú GV"
                                    >
                                      Sửa GV
                                    </button>
                                    <button
                                      onClick={() => setScheduleGridTeacherId(blk.teacher.id)}
                                      className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold inline-flex items-center gap-0.5 cursor-pointer"
                                      title="Xem lịch chi tiết theo Thứ × Buổi × Tuần (giống bảng Phòng Đào Tạo)"
                                    >
                                      <CalendarDays className="w-2.5 h-2.5" /> Lịch
                                    </button>
                                  </div>
                                </td>
                              </>
                            )}

                            <SubjectProgressCell
                              subject={a.subject}
                              progress={prog}
                              isSuperseded={isSuperseded}
                              supersededLabel={
                                isSuperseded
                                  ? `Đã thay GV → ${supBatchName || 'Đợt bổ sung'}`
                                  : ''
                              }
                              onToggleMode={
                                !isSuperseded && onCycleStatus
                                  ? () =>
                                      onCycleStatus(
                                        a.id,
                                        a.status === 'unscheduled' ? 'auto' : 'unscheduled'
                                      )
                                  : undefined
                              }
                            />
                            <td className="text-center font-mono">{a.theoryHours || ''}</td>
                            <td className="text-center font-mono">{a.practiceHours || ''}</td>
                            <td className="text-center font-semibold text-slate-800">{a.className}</td>
                            <td className="text-center font-mono">{a.room || ''}</td>
                            <td className="text-center">{a.group}</td>
                            <td className="text-center">{a.studentCount || ''}</td>
                            <td className="text-center">{a.coefficient}</td>

                            <GanttTimelineRowCells
                              weeks={weeks}
                              segments={a.segments}
                              currentWeek={data.meta.currentWeek}
                              status={isSuperseded ? 'upcoming' : prog.state}
                              useStatusColor={!isSuperseded}
                              remainderInfo={getRemainderInfo(a, data.calendar)}
                              onClickBar={() => onEditAssignment(a)}
                            />

                            {isCoHuu ? (
                              <>
                                <td className="text-center" />
                                <td className="text-center" />
                                <td className="text-center font-bold font-mono text-slate-800">{hrs}</td>
                                <td className="text-center" />
                                <td className="text-center" />
                                <td className="text-center" />
                                <td className="text-center" />
                                <td className="text-center" />
                                <td className="px-1.5 text-[10px] text-slate-600">{a.changeNote || ''}</td>
                                <td className="text-center font-semibold text-indigo-700 whitespace-pre-line leading-tight text-[10.5px] px-1">
                                  {formatAssignmentSlotDisplay(a, Number(data.calendar?.weekNumberOffset) || 0)}
                                </td>
                              </>
                            ) : (
                              <>
                                <td className="text-center font-bold font-mono text-slate-800">{hrs}</td>
                                <td className="text-center" />
                                <td className="px-1.5 text-[10px] text-amber-800 font-medium">{a.changeNote || ''}</td>
                                <td className="text-center text-slate-600 whitespace-pre-line leading-tight text-[10.5px] px-1">
                                  {formatAssignmentSlotDisplay(a, Number(data.calendar?.weekNumberOffset) || 0)}
                                </td>
                                <td className="text-center font-semibold text-indigo-700 whitespace-pre-line leading-tight text-[10.5px] px-1">
                                  {formatAssignmentSlotDisplay(a, Number(data.calendar?.weekNumberOffset) || 0)}
                                </td>
                              </>
                            )}

                            <td className="no-print text-center whitespace-nowrap px-1">
                              <div className="inline-flex items-center gap-0.5">
                                <button
                                  onClick={() => onEditAssignment(a)}
                                  title="Sửa môn"
                                  className="p-1 rounded hover:bg-indigo-100 text-slate-600 hover:text-indigo-700 cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                {!isSuperseded && (
                                  <>
                                    <button
                                      onClick={() => onReplaceTeacher(a)}
                                      title="Thay GV & tách đợt nộp riêng"
                                      className="p-1 rounded hover:bg-amber-100 text-amber-700 cursor-pointer"
                                    >
                                      <UserRoundPen className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => onSplitAssignment?.(a)}
                                      title="Chia đôi môn (Đồng giảng 2 GV)"
                                      className="p-1 rounded hover:bg-indigo-100 text-indigo-600 cursor-pointer"
                                    >
                                      <GitFork className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                )}
                                <button
                                  onClick={() => onDeleteAssignment(a)}
                                  title="Xóa"
                                  className="p-1 rounded hover:bg-red-100 text-slate-400 hover:text-red-600 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}

                      {/* Other duty rows (Chủ nhiệm, Chức vụ, Thực tập DN, Tập sự) */}
                      {blk.duties.map((d, dIdx) => {
                        const isFirstRow = blk.asgns.length === 0 && dIdx === 0;
                        return (
                          <tr key={d.id} className="bg-amber-50/25 hover:bg-amber-50/60">
                            {isFirstRow && (
                              <>
                                <td
                                  rowSpan={totalRowsInBlock}
                                  className="text-center font-bold text-slate-800 bg-white sticky left-0 z-10 align-middle"
                                >
                                  {blk.stt}
                                </td>
                                <td
                                  rowSpan={totalRowsInBlock}
                                  className="px-2.5 py-2 bg-white sticky left-[28px] z-20 align-middle"
                                >
                                  <div className="font-bold text-slate-900">
                                    {isCoHuu ? blk.teacher.name.toUpperCase() : blk.teacher.name}
                                  </div>
                                  <div className="no-print mt-1.5 flex flex-wrap gap-1">
                                    <button
                                      onClick={() => onAddAssignmentForTeacher(blk.teacher.id, activeBatch.id)}
                                      className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-semibold inline-flex items-center gap-0.5 cursor-pointer"
                                    >
                                      <Plus className="w-2.5 h-2.5" /> Môn
                                    </button>
                                    <button
                                      onClick={() => onAddDuty(blk.teacher.id, activeBatch.id)}
                                      className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 hover:bg-slate-200 font-semibold inline-flex items-center gap-0.5 cursor-pointer"
                                    >
                                      <Briefcase className="w-2.5 h-2.5" /> NV khác
                                    </button>
                                    <button
                                      onClick={() => onEditTeacher(blk.teacher)}
                                      className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer"
                                      title="Sửa / Xóa GV"
                                    >
                                      Sửa GV
                                    </button>
                                    <button
                                      onClick={() => setScheduleGridTeacherId(blk.teacher.id)}
                                      className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold inline-flex items-center gap-0.5 cursor-pointer"
                                      title="Xem lịch chi tiết theo Thứ × Buổi × Tuần (giống bảng Phòng Đào Tạo)"
                                    >
                                      <CalendarDays className="w-2.5 h-2.5" /> Lịch
                                    </button>
                                  </div>
                                </td>
                              </>
                            )}
                            <td className="px-2 py-1.5 italic font-medium text-slate-700">{d.label}</td>
                            <td className="text-center font-mono">{d.hours || ''}</td>
                            <td />
                            <td className="text-center font-semibold text-slate-700">{d.className || ''}</td>
                            <td />
                            <td />
                            <td className="text-center">{d.studentCount || ''}</td>
                            <td className="text-center">{d.hours ? 1 : ''}</td>

                            <GanttTimelineRowCells
                              weeks={weeks}
                              currentWeek={data.meta.currentWeek}
                              customText={d.statusText || null}
                            />

                            {isCoHuu ? (
                              <>
                                <td className="text-center font-mono">
                                  {d.category === 'chu_nhiem' ? d.hours : ''}
                                </td>
                                <td className="text-center font-mono">
                                  {d.category !== 'chu_nhiem' && d.hours ? d.hours : ''}
                                </td>
                                <td className="text-center font-bold font-mono text-slate-800">{d.hours}</td>
                                <td colSpan={5} />
                                <td className="px-1.5 text-[10px] text-slate-600">{d.note || ''}</td>
                                <td />
                              </>
                            ) : (
                              <>
                                <td className="text-center font-bold font-mono text-slate-800">{d.hours}</td>
                                <td />
                                <td className="px-1.5 text-[10px] text-slate-600">{d.note || ''}</td>
                                <td colSpan={2} />
                              </>
                            )}
                            <td className="no-print text-center">
                              <button
                                onClick={() => onDeleteDuty(d.id)}
                                title="Xóa nhiệm vụ này"
                                className="p-1 rounded hover:bg-red-100 text-slate-400 hover:text-red-600 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}

                      {/* Teacher Subtotal Row */}
                      <tr className="bg-slate-100/90 font-bold text-slate-900">
                        {blk.asgns.length === 0 && blk.duties.length === 0 && (
                          <>
                            <td className="text-center bg-white sticky left-0 z-10">{blk.stt}</td>
                            <td className="px-2.5 py-2 bg-white sticky left-[28px] z-20">
                              <div>{isCoHuu ? blk.teacher.name.toUpperCase() : blk.teacher.name}</div>
                              <div className="no-print mt-1 flex gap-1">
                                <button
                                  onClick={() => onAddAssignmentForTeacher(blk.teacher.id, activeBatch.id)}
                                  className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-semibold cursor-pointer"
                                >
                                  + Môn
                                </button>
                                <button
                                  onClick={() => onAddDuty(blk.teacher.id, activeBatch.id)}
                                  className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold cursor-pointer"
                                >
                                  + NV khác
                                </button>
                                <button
                                  onClick={() => onEditTeacher(blk.teacher)}
                                  className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer"
                                  title="Sửa / Xóa GV"
                                >
                                  Sửa / Xóa
                                </button>
                              </div>
                            </td>
                          </>
                        )}
                        <td className="px-2 py-1.5 text-right tracking-wide">TỔNG CỘNG:</td>
                        <td colSpan={7} />
                        <GanttTimelineRowCells
                          weeks={weeks}
                          currentWeek={data.meta.currentWeek}
                          isTotalRow={true}
                        />
                        {isCoHuu ? (
                          <>
                            <td className="text-center font-mono text-slate-700">
                              {blk.stats.dutyBreakdown.chu_nhiem || 0}
                            </td>
                            <td className="text-center font-mono text-slate-700">
                              {Math.round((blk.stats.dutyHours - (blk.stats.dutyBreakdown.chu_nhiem || 0)) * 100) / 100}
                            </td>
                            <td className="text-center" />
                            <td className="text-center font-mono text-indigo-900 bg-indigo-50">
                              {blk.stats.totalHours}
                            </td>
                            <td className="text-center font-mono text-slate-700">{blk.stats.standardHours}</td>
                            <td className="text-center font-mono text-slate-700">
                              {blk.stats.convertedStandardHours}
                            </td>
                            <td
                              className={`text-center font-mono ${
                                blk.stats.excess > 0 ? 'text-emerald-700' : 'text-red-600'
                              }`}
                            >
                              {blk.stats.excess}
                            </td>
                            <td className="text-center font-mono text-indigo-800">{blk.stats.excessPct}%</td>
                            <td className="px-1.5 text-[10px] font-semibold text-amber-800">
                              {blk.teacher.note || ''}
                            </td>
                            <td />
                          </>
                        ) : (
                          <>
                            <td />
                            <td className="text-center font-mono text-indigo-900 bg-indigo-50">
                              {blk.stats.totalHours}
                            </td>
                            <td className="px-1.5 text-[10px] text-amber-800">{blk.teacher.note || ''}</td>
                            <td colSpan={2} />
                          </>
                        )}
                        <td className="no-print" />
                      </tr>
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {!zoom.isFullscreen && (
          <OfficialSignatures meta={data.meta} dateText={activeBatch.submittedDate} />
        )}
      </div>

      {scheduleGridTeacherId && (
        <TeacherScheduleGridModal
          data={data}
          initialTeacherId={scheduleGridTeacherId}
          onClose={() => setScheduleGridTeacherId(null)}
          onEditAssignment={onEditAssignment}
        />
      )}
    </div>
  );
}
