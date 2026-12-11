import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Building2,
  CalendarRange,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  GraduationCap,
  LayoutDashboard,
  RotateCcw,
  Settings,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import hk1InitialData from './data/initialData.json';
import hk2InitialData from './data/hk2Data.json';
import DeanDashboard from './components/DeanDashboard';
import TienDoLopView from './components/TienDoLopView';
import TeacherPlanView from './components/TeacherPlanView';
import AssignmentModal from './components/AssignmentModal';
import ReplaceTeacherModal from './components/ReplaceTeacherModal';
import SplitAssignmentModal from './components/SplitAssignmentModal';
import SemesterConfigModal from './components/SemesterConfigModal';
import RoomManagerModal from './components/RoomManagerModal';
import AiUpdateModal from './components/AiUpdateModal';
import { BatchModal, DutyModal, TeacherModal } from './components/DutyAndTeacherModals';
import {
  exportDeanReportExcel,
  exportFullWorkbook,
  exportSingleBatch,
  exportTienDoLopOnly,
} from './utils/excelExport';
import { getReplacementChain } from './utils/calendar';

const LEGACY_STORAGE_KEY = 'khgv_khoa_cntt_v1';
const STORAGE_KEY_MAP = {
  HK1: 'khgv_khoa_cntt_v4_hk1',
  HK2: 'khgv_khoa_cntt_v12_hk2',
};
const ACTIVE_SEM_KEY = 'khgv_khoa_cntt_v2_active_sem';
const SEMESTER_DEFAULTS = {
  HK1: hk1InitialData,
  HK2: hk2InitialData,
};

function clearLegacyStorageOnce() {
  try {
    if (localStorage.getItem(LEGACY_STORAGE_KEY)) {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

function loadActiveSemester() {
  clearLegacyStorageOnce();
  try {
    const saved = localStorage.getItem(ACTIVE_SEM_KEY);
    if (saved === 'HK1' || saved === 'HK2') return saved;
  } catch {
    // ignore
  }
  return 'HK1';
}

function loadSemesterData(semKey) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_MAP[semKey]);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.meta && parsed.assignments && parsed.batches) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted storage
  }
  return SEMESTER_DEFAULTS[semKey] || hk1InitialData;
}

export default function App() {
  const [activeSemester, setActiveSemester] = useState(loadActiveSemester);
  const [data, setData] = useState(() => loadSemesterData(loadActiveSemester()));
  const [activeTab, setActiveTab] = useState('dashboard'); // dashboard | tiendo | co_huu | hop_dong | chuyen
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [classJumpFilter, setClassJumpFilter] = useState('ALL');
  const [toast, setToast] = useState(null);

  // Modals
  const [editingAssignment, setEditingAssignment] = useState(null); // { mode: 'new'|'edit', item, defaults }
  const [replacingAssignment, setReplacingAssignment] = useState(null);
  const [splittingAssignment, setSplittingAssignment] = useState(null);
  const [teacherModal, setTeacherModal] = useState(null); // { teacher, defaultType, defaultBatchId }
  const [dutyModal, setDutyModal] = useState(null); // { teacher, batchId }
  const [batchModal, setBatchModal] = useState(null); // { mode: 'new'|'edit', type, batch }
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);

  // Auto-save current semester to its own isolated localStorage key
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_MAP[activeSemester], JSON.stringify(data));
      localStorage.setItem(ACTIVE_SEM_KEY, activeSemester);
    } catch {
      // ignore quota error
    }
  }, [data, activeSemester]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const handleSwitchSemester = (nextSem) => {
    if (nextSem === activeSemester) return;
    // Save current before switching
    try {
      localStorage.setItem(STORAGE_KEY_MAP[activeSemester], JSON.stringify(data));
      localStorage.setItem(ACTIVE_SEM_KEY, nextSem);
    } catch {
      // ignore
    }
    setActiveSemester(nextSem);
    setData(loadSemesterData(nextSem));
    setSelectedBatchId('');
    setClassJumpFilter('ALL');
    showToast(
      nextSem === 'HK1'
        ? 'Đã chuyển sang Học kỳ I (2026 - 2027) — bản chuẩn mới nhất.'
        : 'Đã chuyển sang Học kỳ II (2026 - 2027) — đã xếp phòng chuẩn 0 xung đột.'
    );
  };

  const handleResetCurrentSemester = () => {
    const label = activeSemester === 'HK1' ? 'Học kỳ I (2026 - 2027)' : 'Học kỳ II (2026 - 2027)';
    if (!window.confirm(`Khôi phục toàn bộ dữ liệu ${label} về bản chuẩn gốc (xóa các chỉnh sửa tạm trong trình duyệt)?`)) {
      return;
    }
    try {
      localStorage.removeItem(STORAGE_KEY_MAP[activeSemester]);
    } catch {
      // ignore
    }
    setData(SEMESTER_DEFAULTS[activeSemester]);
    setSelectedBatchId('');
    setClassJumpFilter('ALL');
    showToast(`Đã khôi phục ${label} về bản chuẩn sạch sẽ.`);
  };

  // --- CRUD Handlers ---
  const handleChangeWeek = (weekNum) => {
    setData((prev) => ({
      ...prev,
      meta: { ...prev.meta, currentWeek: weekNum },
    }));
  };

  const handleCycleStatus = (asgnId, nextStatus) => {
    setData((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) =>
        a.id === asgnId ? { ...a, status: nextStatus } : a
      ),
    }));
  };

  const handleSaveAssignment = (saved) => {
    setData((prev) => {
      const exists = prev.assignments.some((a) => a.id === saved.id);
      const nextAssignments = exists
        ? prev.assignments.map((a) => (a.id === saved.id ? saved : a))
        : [...prev.assignments, saved];
      const nextClasses = prev.classes.includes(saved.className)
        ? prev.classes
        : [...prev.classes, saved.className];
      return { ...prev, assignments: nextAssignments, classes: nextClasses };
    });
    setEditingAssignment(null);
    showToast('Đã lưu phân công giảng dạy & đồng bộ các bảng.');
  };

  const handleDeleteAssignment = (asgn) => {
    const chain = getReplacementChain(asgn, data.assignments);
    const posInChain = chain.findIndex((x) => x.id === asgn.id);
    const newerNode = posInChain >= 0 && posInChain < chain.length - 1 ? chain[posInChain + 1] : null;
    const prevNode = posInChain > 0 ? chain[posInChain - 1] : null;

    // Protect middle/archived links that already have a newer replacement on top!
    if (newerNode) {
      const newerBatch = data.batches.find((b) => b.id === newerNode.batchId)?.name || 'đợt sau';
      const newerTeacher = data.teachers.find((t) => t.id === newerNode.teacherId)?.name || newerNode.teacherId;
      window.alert(
        `Không thể xóa dòng này vì đã có người dạy thay đè lên (${newerTeacher} ở "${newerBatch}").\n\nĐể hoàn tác đúng thứ tự mà không làm lệch Tiến độ lớp, hãy xóa dòng thay thế mới nhất trước!`
      );
      return;
    }

    const prevTeacherName = prevNode
      ? data.teachers.find((t) => t.id === prevNode.teacherId)?.name || prevNode.teacherId
      : null;

    const msg = prevNode
      ? `Xóa dòng thay thế "${asgn.subject}" (${asgn.className} N${asgn.group})?\nHệ thống sẽ tự động khôi phục lại dòng ngay trước đó (${prevTeacherName}) trên Tiến độ lớp.`
      : `Xóa môn "${asgn.subject}" (${asgn.className} N${asgn.group})?`;
    if (!window.confirm(msg)) return;

    setData((prev) => ({
      ...prev,
      assignments: prev.assignments
        .filter((a) => a.id !== asgn.id)
        .map((a) =>
          prevNode && a.id === prevNode.id
            ? {
                ...a,
                activeInProgress: true,
                supersededByBatchId: null,
                supersededByAssignmentId: null,
              }
            : a
        ),
    }));
    showToast(
      prevNode
        ? `Đã xóa dòng thay thế & khôi phục ${prevTeacherName} trên Tiến độ lớp.`
        : 'Đã xóa dòng phân công.'
    );
  };

  const handleConfirmReplaceTeacher = ({
    oldAssignment,
    teacherMode,
    newTeacherId,
    newTeacherName,
    newTeacherShortName,
    newTeacherType,
    batchMode,
    targetBatchId,
    newBatchName,
    changeNote,
  }) => {
    setData((prev) => {
      let nextTeachers = [...prev.teachers];
      let nextBatches = [...prev.batches];

      // 1. Resolve or create target supplement batch
      let finalBatchId = targetBatchId;
      let resolvedTeacherType = newTeacherType;
      if (teacherMode === 'existing') {
        const existingT = prev.teachers.find((t) => t.id === newTeacherId);
        resolvedTeacherType = existingT?.type || 'hop_dong';
      }

      if (batchMode === 'new' || !finalBatchId) {
        finalBatchId = `batch-bs-${Date.now()}`;
        const docTitle =
          resolvedTeacherType === 'co_huu'
            ? 'KẾ HOẠCH GIÁO VIÊN BỔ SUNG'
            : 'KẾ HOẠCH GIÁO VIÊN THỈNH GIẢNG';
        nextBatches.push({
          id: finalBatchId,
          type: resolvedTeacherType === 'chuyen' ? 'chuyen' : resolvedTeacherType,
          name: newBatchName || 'Đợt bổ sung thay GV',
          docTitle,
          submittedDate: `${prev.meta.location}, ngày ... tháng ... năm ...`,
          isSupplement: true,
          description: `Tách riêng khi thay GV: ${changeNote || oldAssignment.subject}`,
        });
      }

      // 2. Resolve or create new teacher
      let finalTeacherId = newTeacherId;
      let shortName = '';
      if (teacherMode === 'new') {
        finalTeacherId =
          newTeacherName
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/đ/g, 'd')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '') +
          '-' +
          String(Date.now()).slice(-3);
        shortName = newTeacherShortName || newTeacherName.split(' ').pop();
        nextTeachers.push({
          id: finalTeacherId,
          name: newTeacherName,
          shortName,
          type: newTeacherType,
          defaultBatchId: finalBatchId,
          standardHours: newTeacherType === 'co_huu' ? 216 : 0,
          convertedStandardHours: newTeacherType === 'co_huu' ? 264 : 0,
          note: '',
        });
      } else {
        shortName = prev.teachers.find((t) => t.id === finalTeacherId)?.shortName || '';
      }

      // 3. Create 1-to-1 linked replacement ID (supports infinite chains A -> B -> C -> D cleanly!)
      const newAsgnId = `asgn-rep-${Date.now()}`;

      // Mark ONLY the replaced assignment inactive & link forward pointer
      const updatedAssignments = prev.assignments.map((a) =>
        a.id === oldAssignment.id
          ? {
              ...a,
              activeInProgress: false,
              supersededByBatchId: finalBatchId,
              supersededByAssignmentId: newAsgnId,
            }
          : a
      );

      // 4. Create new replacement assignment in the supplement batch with back pointer
      const replacementAsgn = {
        ...oldAssignment,
        id: newAsgnId,
        teacherId: finalTeacherId,
        originalTeacherShort: shortName,
        batchId: finalBatchId,
        activeInProgress: true,
        supersededByBatchId: null,
        supersededByAssignmentId: null,
        replacesAssignmentId: oldAssignment.id,
        isTeacherChanged: true,
        changeNote: changeNote || `Thay GV cũ`,
      };

      return {
        ...prev,
        teachers: nextTeachers,
        batches: nextBatches,
        assignments: [...updatedAssignments, replacementAsgn],
      };
    });

    setReplacingAssignment(null);
    showToast('Đã đổi GV, cập nhật Tiến độ lớp & tách riêng đợt nộp bổ sung!');
  };

  const handleConfirmSplitAssignment = (replacedIds, nextRows, toastMsg) => {
    setData((prev) => {
      const idSet = new Set(replacedIds);
      const firstIdx = prev.assignments.findIndex((a) => idSet.has(a.id));
      const filtered = prev.assignments.filter((a) => !idSet.has(a.id));
      if (firstIdx === -1) {
        return { ...prev, assignments: [...filtered, ...nextRows] };
      }
      // Keep all co-teaching rows grouped neatly adjacent at the original position
      const insertAt = Math.min(firstIdx, filtered.length);
      const next = [...filtered];
      next.splice(insertAt, 0, ...nextRows);
      return { ...prev, assignments: next };
    });
    setSplittingAssignment(null);
    showToast(toastMsg || 'Đã cập nhật đồng giảng & đồng bộ tất cả các bảng!');
  };

  const handleSaveTeacher = (teacher) => {
    setData((prev) => {
      const exists = prev.teachers.some((t) => t.id === teacher.id);
      return {
        ...prev,
        teachers: exists
          ? prev.teachers.map((t) => (t.id === teacher.id ? teacher : t))
          : [...prev.teachers, teacher],
      };
    });
    setTeacherModal(null);
    showToast(`Đã lưu giáo viên ${teacher.name}.`);
  };

  const handleDeleteTeacher = (teacherId) => {
    setData((prev) => ({
      ...prev,
      teachers: prev.teachers.filter((t) => t.id !== teacherId),
    }));
    setTeacherModal(null);
    showToast('Đã xóa giáo viên rỗng khỏi danh sách.');
  };

  const handleReplaceAndDeleteTeacher = (oldTeacherId, targetTeacherId) => {
    setData((prev) => {
      const target = prev.teachers.find((t) => t.id === targetTeacherId);
      return {
        ...prev,
        assignments: prev.assignments.map((a) =>
          a.teacherId === oldTeacherId
            ? {
                ...a,
                teacherId: targetTeacherId,
                originalTeacherShort: target?.shortName || a.originalTeacherShort,
              }
            : a
        ),
        duties: (prev.duties || []).map((d) =>
          d.teacherId === oldTeacherId ? { ...d, teacherId: targetTeacherId } : d
        ),
        teachers: prev.teachers.filter((t) => t.id !== oldTeacherId),
      };
    });
    setTeacherModal(null);
    showToast('Đã chuyển toàn bộ môn sang GV thay thế và xóa GV tạo nhầm!');
  };

  const handleBulkReplaceToSupplement = (oldTeacherId, targetTeacherId, newBatchName) => {
    setData((prev) => {
      const oldT = prev.teachers.find((t) => t.id === oldTeacherId);
      const targetT = prev.teachers.find((t) => t.id === targetTeacherId);
      const batchType = targetT?.type === 'co_huu' ? 'co_huu' : targetT?.type === 'chuyen' ? 'chuyen' : 'hop_dong';
      const newBatchId = `batch-bs-${Date.now()}`;
      const newBatch = {
        id: newBatchId,
        type: batchType,
        name: newBatchName || `Đợt thay thế (${oldT?.name || 'GV cũ'})`,
        docTitle:
          batchType === 'co_huu'
            ? 'KẾ HOẠCH GIÁO VIÊN BỔ SUNG'
            : 'KẾ HOẠCH GIÁO VIÊN THỈNH GIẢNG',
        submittedDate: `${prev.meta.location}, ngày ... tháng ... năm ...`,
        isSupplement: true,
        description: `Thay toàn bộ môn của ${oldT?.name || 'GV cũ'} sang ${targetT?.name || 'GV mới'}.`,
      };

      const toReplace = prev.assignments.filter(
        (a) => a.teacherId === oldTeacherId && a.activeInProgress
      );
      const updatedOld = prev.assignments.map((a) =>
        a.teacherId === oldTeacherId && a.activeInProgress
          ? { ...a, activeInProgress: false, supersededByBatchId: newBatchId }
          : a
      );
      const createdNew = toReplace.map((a, idx) => ({
        ...a,
        id: `asgn-bulk-${Date.now()}-${idx}`,
        teacherId: targetTeacherId,
        batchId: newBatchId,
        activeInProgress: true,
        supersededByBatchId: null,
        isTeacherChanged: true,
        changeNote: `Thay ${oldT?.name || 'GV cũ'}`,
      }));

      return {
        ...prev,
        batches: [...prev.batches, newBatch],
        assignments: [...updatedOld, ...createdNew],
      };
    });
    setTeacherModal(null);
    showToast('Đã tách đợt thay thế riêng và giữ nguyên hồ sơ GV cũ ở bản gốc!');
  };

  const handleDeleteBatch = (batch) => {
    const inBatchAsgns = data.assignments.filter((a) => a.batchId === batch.id);
    const inBatchDuties = (data.duties || []).filter((d) => d.batchId === batch.id);

    // Block deleting a middle supplement batch if a newer batch already superseded rows inside it!
    const dependentNewerBatches = [
      ...new Set(
        inBatchAsgns
          .filter((a) => !a.activeInProgress && a.supersededByBatchId)
          .map((a) => data.batches.find((b) => b.id === a.supersededByBatchId)?.name || a.supersededByBatchId)
      ),
    ];
    if (dependentNewerBatches.length > 0) {
      window.alert(
        `Không thể xóa "${batch.name}" vì đã có đợt thay thế mới hơn đè lên: ${dependentNewerBatches.join(', ')}.\n\nHãy xóa đợt mới nhất trước để đảm bảo chuỗi lịch sử và Tiến độ lớp không bị lỗi!`
      );
      return;
    }

    // Find exact direct predecessors to restore (by replacesAssignmentId or legacy supersededByBatchId)
    const restoreIds = new Set();
    for (const a of inBatchAsgns) {
      if (a.replacesAssignmentId) {
        restoreIds.add(a.replacesAssignmentId);
      }
    }
    for (const a of data.assignments) {
      if (!a.activeInProgress && !a.supersededByAssignmentId && a.supersededByBatchId === batch.id) {
        restoreIds.add(a.id);
      }
    }

    const details = [];
    if (inBatchAsgns.length) details.push(`• Xóa ${inBatchAsgns.length} dòng phân công trong đợt này`);
    if (inBatchDuties.length) details.push(`• Xóa ${inBatchDuties.length} dòng nhiệm vụ khác trong đợt này`);
    if (restoreIds.size) {
      details.push(
        `• Tự động khôi phục ${restoreIds.size} dòng GV ngay trước đó trở lại Tiến độ lớp`
      );
    }

    const confirmText =
      details.length > 0
        ? `Xóa đợt bổ sung "${batch.name}"?\n\n${details.join('\n')}`
        : `Xóa đợt nộp bổ sung "${batch.name}"?`;

    if (!window.confirm(confirmText)) return;

    setData((prev) => {
      const remainingBatches = prev.batches.filter((b) => b.id !== batch.id);
      const fallbackBatchId =
        remainingBatches.find((b) => b.type === batch.type)?.id || remainingBatches[0]?.id || '';
      return {
        ...prev,
        batches: remainingBatches,
        assignments: prev.assignments
          .filter((a) => a.batchId !== batch.id)
          .map((a) =>
            restoreIds.has(a.id)
              ? {
                  ...a,
                  activeInProgress: true,
                  supersededByBatchId: null,
                  supersededByAssignmentId: null,
                }
              : a
          ),
        duties: (prev.duties || []).filter((d) => d.batchId !== batch.id),
        teachers: prev.teachers.map((t) =>
          t.defaultBatchId === batch.id ? { ...t, defaultBatchId: fallbackBatchId } : t
        ),
      };
    });
    setSelectedBatchId('');
    showToast(
      restoreIds.size > 0
        ? `Đã xóa "${batch.name}" & tự khôi phục ${restoreIds.size} môn về GV trước đó!`
        : `Đã xóa đợt bổ sung "${batch.name}".`
    );
  };

  const handleSaveBatch = (batch) => {
    setData((prev) => {
      const exists = prev.batches.some((b) => b.id === batch.id);
      return {
        ...prev,
        batches: exists
          ? prev.batches.map((b) => (b.id === batch.id ? batch : b))
          : [...prev.batches, batch],
      };
    });
    setSelectedBatchId(batch.id);
    setBatchModal(null);
    showToast(`Đã lưu đợt nộp: ${batch.name}`);
  };

  const handleSaveDuty = (duty) => {
    setData((prev) => ({
      ...prev,
      duties: [...(prev.duties || []), duty],
    }));
    setDutyModal(null);
    showToast('Đã thêm nhiệm vụ quy đổi giờ.');
  };

  const handleDeleteDuty = (dutyId) => {
    setData((prev) => ({
      ...prev,
      duties: (prev.duties || []).filter((d) => d.id !== dutyId),
    }));
    showToast('Đã xóa nhiệm vụ khác.');
  };

  const handleSaveConfig = ({ meta, calendar, classes }) => {
    setData((prev) => ({ ...prev, meta, calendar, classes }));
    setShowConfigModal(false);
    showToast('Đã cập nhật cấu hình học kỳ & lịch tuần.');
  };

  const handleSaveRooms = (rooms, courseTypeOverrides = {}) => {
    setData((prev) => ({
      ...prev,
      rooms,
      assignments: prev.assignments.map((a) =>
        courseTypeOverrides[a.id] ? { ...a, roomType: courseTypeOverrides[a.id] } : a
      ),
    }));
    showToast(`Đã lưu danh mục ${rooms.length} phòng học.`);
  };

  const handleApplyRoomAssignment = (rooms, nextAssignments, result) => {
    setData((prev) => ({
      ...prev,
      rooms,
      assignments: nextAssignments,
    }));
    showToast(
      result.failedCount > 0
        ? `Đã xếp tự động ${result.assignedCount} môn (còn ${result.failedCount} môn hết phòng trống).`
        : `Đã xếp phòng tự động thành công cho ${result.assignedCount} môn — không trùng lịch!`
    );
  };

  const handleExportFull = async () => {
    showToast('Đang tạo file Excel trọn bộ các sheet...');
    await exportFullWorkbook(data);
    showToast('Đã xuất file Excel trọn bộ thành công!');
  };

  const handleExportBatch = async (batch) => {
    showToast(`Đang xuất Excel riêng cho "${batch.name}"...`);
    await exportSingleBatch(data, batch);
    showToast(`Đã xuất file Excel "${batch.name}"!`);
  };

  const handleExportTienDo = async () => {
    showToast('Đang xuất Excel sheet Tiến độ lớp...');
    await exportTienDoLopOnly(data);
    showToast('Đã xuất Excel Tiến độ lớp!');
  };

  const handleExportDeanReport = async () => {
    try {
      showToast(`Đang xuất Excel Báo cáo Trưởng khoa (Tuần ${data.meta.currentWeek})...`);
      await exportDeanReportExcel(data);
      showToast(`Đã tải về Excel Báo cáo tiến độ Tuần ${data.meta.currentWeek}!`);
    } catch (err) {
      console.error('Export Dean Report error:', err);
      showToast(`Lỗi xuất Excel: ${err?.message || 'Không xác định'}`);
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Báo cáo Trưởng khoa', icon: LayoutDashboard },
    { id: 'tiendo', label: 'Tiến độ lớp', icon: CalendarRange },
    { id: 'co_huu', label: 'KH GV Cơ hữu', icon: UserCheck },
    { id: 'hop_dong', label: 'KH GV Hợp đồng', icon: Users },
    { id: 'chuyen', label: 'Chuyển khoa', icon: ArrowLeftRight },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top App Bar */}
      <header className="no-print sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 shadow-2xs">
        <div className="max-w-[1600px] mx-auto px-3 sm:px-5 h-16 flex items-center justify-between gap-2.5">
          {/* Left: Compact Brand + Prominent HK1 / HK2 Switcher (never clipped!) */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="flex items-center gap-2.5">
              <div
                className={`w-9 h-9 rounded-xl text-white flex items-center justify-center shadow-xs shrink-0 transition-colors ${
                  activeSemester === 'HK2' ? 'bg-emerald-600' : 'bg-indigo-600'
                }`}
              >
                <GraduationCap className="w-5 h-5" />
              </div>
              <div className="leading-tight">
                <div className="font-extrabold text-sm text-slate-900 whitespace-nowrap">
                  KHGV CNTT
                </div>
                <div className="text-[11px] text-slate-500 font-medium whitespace-nowrap">
                  {data.meta.academicYear} ·{' '}
                  <span className={activeSemester === 'HK2' ? 'text-emerald-700 font-semibold' : 'text-indigo-700 font-semibold'}>
                    {Number(data.meta.currentWeek) === 0
                      ? 'Chưa bắt đầu'
                      : `Tuần ${Number(data.meta.currentWeek) + (Number(data.calendar?.weekNumberOffset) || 0)}`}
                  </span>
                </div>
              </div>
            </div>

            <div className="h-7 w-px bg-slate-200 hidden sm:block" />

            {/* Prominent, Tactile HK1 / HK2 Switcher */}
            <div
              role="group"
              aria-label="Chuyển học kỳ"
              className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/90 shadow-2xs shrink-0"
            >
              {[
                { key: 'HK1', label: 'Học kỳ 1', short: 'HK1' },
                { key: 'HK2', label: 'Học kỳ 2', short: 'HK2' },
              ].map((sem) => {
                const isActive = activeSemester === sem.key;
                return (
                  <button
                    key={sem.key}
                    type="button"
                    onClick={() => handleSwitchSemester(sem.key)}
                    title={`Chuyển sang dữ liệu ${sem.label} (${data.meta.academicYear})`}
                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                      isActive
                        ? sem.key === 'HK1'
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-emerald-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isActive ? 'bg-white' : sem.key === 'HK1' ? 'bg-indigo-400' : 'bg-emerald-400'
                      }`}
                    />
                    <span className="hidden sm:inline">{sem.label}</span>
                    <span className="sm:hidden">{sem.short}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Center: Primary Nav Tabs (Desktop) */}
          <nav className="hidden xl:flex items-center gap-0.5 bg-slate-100/90 p-1 rounded-xl border border-slate-200/60 shrink-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    if (item.id === 'tiendo') setClassJumpFilter('ALL');
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
                    active
                      ? activeSemester === 'HK2'
                        ? 'bg-white text-emerald-700 shadow-2xs'
                        : 'bg-white text-indigo-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right: Clean Action Buttons */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => setShowAiModal(true)}
              title="Nhập / xuất JSON chuẩn hoặc cập nhật lịch bằng AI"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:brightness-110 text-white text-xs font-bold shadow-xs transition cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">AI / JSON</span>
            </button>

            <button
              onClick={handleExportFull}
              title="Xuất trọn bộ file Excel (.xlsx) chuẩn mẫu HK1 gồm Tiến độ lớp và tất cả đợt nộp"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">Xuất Excel</span>
            </button>

            <button
              onClick={() => setShowRoomModal(true)}
              title="Quản lý 10 phòng chuẩn TH/LT & tự động xếp phòng không trùng lịch"
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold transition cursor-pointer whitespace-nowrap"
            >
              <Building2 className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden 2xl:inline">Xếp phòng</span>
            </button>

            <button
              onClick={() => setShowConfigModal(true)}
              title="Cấu hình Học kỳ, ngày Thứ 2 bắt đầu, tuần nghỉ/TVH & Ban ký duyệt"
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold transition cursor-pointer whitespace-nowrap"
            >
              <Settings className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden 2xl:inline">Cấu hình</span>
            </button>

            <button
              onClick={handleResetCurrentSemester}
              title={`Khôi phục ${activeSemester} về bản chuẩn gốc (xóa chỉnh sửa tạm)`}
              className="inline-flex items-center justify-center p-2 rounded-xl bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Mobile/Tablet Nav Strip */}
        <div className="xl:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-1.5 overflow-x-auto bg-slate-50">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.id === 'tiendo') setClassJumpFilter('ALL');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'bg-white text-slate-600 border border-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content — full-width for Gantt sheets so Excel Fit-to-Screen uses 100% monitor width */}
      <main
        className={`flex-1 w-full mx-auto px-3 sm:px-5 py-4 ${
          activeTab === 'dashboard' ? 'max-w-[1600px]' : 'max-w-full'
        }`}
      >
        {activeTab === 'dashboard' && (
          <DeanDashboard
            data={data}
            onChangeWeek={handleChangeWeek}
            onJumpToBatch={(batch) => {
              setSelectedBatchId(batch.id);
              setActiveTab(batch.type);
            }}
            onOpenAiModal={() => setShowAiModal(true)}
            onExportDeanReport={handleExportDeanReport}
            onCycleStatus={handleCycleStatus}
          />
        )}

        {activeTab === 'tiendo' && (
          <TienDoLopView
            data={data}
            initialClassFilter={classJumpFilter}
            onCycleStatus={handleCycleStatus}
            onEditAssignment={(a) => setEditingAssignment({ item: a, defaults: {} })}
            onAddAssignment={(cls) => setEditingAssignment({ item: null, defaults: { className: cls } })}
            onReplaceTeacher={(a) => setReplacingAssignment(a)}
            onSplitAssignment={(a) => setSplittingAssignment(a)}
            onDeleteAssignment={handleDeleteAssignment}
            onExportExcel={handleExportTienDo}
          />
        )}

        {(activeTab === 'co_huu' || activeTab === 'hop_dong' || activeTab === 'chuyen') && (
          <TeacherPlanView
            data={data}
            planType={activeTab}
            selectedBatchId={selectedBatchId}
            onSelectBatch={setSelectedBatchId}
            onCreateBatch={(t) => setBatchModal({ type: t, batch: null })}
            onEditBatch={(b) => setBatchModal({ type: b.type, batch: b })}
            onDeleteBatch={handleDeleteBatch}
            onAddTeacher={(type, bId) =>
              setTeacherModal({ teacher: null, defaultType: type, defaultBatchId: bId })
            }
            onEditTeacher={(teacher) =>
              setTeacherModal({ teacher, defaultType: teacher.type, defaultBatchId: teacher.defaultBatchId })
            }
            onAddAssignmentForTeacher={(teacherId, batchId) =>
              setEditingAssignment({ item: null, defaults: { teacherId, batchId } })
            }
            onEditAssignment={(a) => setEditingAssignment({ item: a, defaults: {} })}
            onCycleStatus={handleCycleStatus}
            onDeleteAssignment={handleDeleteAssignment}
            onReplaceTeacher={(a) => setReplacingAssignment(a)}
            onSplitAssignment={(a) => setSplittingAssignment(a)}
            onAddDuty={(teacherId, batchId) => {
              const t = data.teachers.find((x) => x.id === teacherId);
              if (t) setDutyModal({ teacher: t, batchId });
            }}
            onDeleteDuty={handleDeleteDuty}
            onExportBatch={handleExportBatch}
          />
        )}
      </main>

      {/* Modals */}
      {editingAssignment && (
        <AssignmentModal
          data={data}
          editingAssignment={editingAssignment.item}
          defaults={editingAssignment.defaults}
          onClose={() => setEditingAssignment(null)}
          onSave={handleSaveAssignment}
        />
      )}

      {replacingAssignment && (
        <ReplaceTeacherModal
          data={data}
          assignment={replacingAssignment}
          onClose={() => setReplacingAssignment(null)}
          onConfirm={handleConfirmReplaceTeacher}
        />
      )}

      {splittingAssignment && (
        <SplitAssignmentModal
          data={data}
          assignment={splittingAssignment}
          onClose={() => setSplittingAssignment(null)}
          onConfirm={handleConfirmSplitAssignment}
        />
      )}

      {teacherModal && (
        <TeacherModal
          editingTeacher={teacherModal.teacher}
          defaultType={teacherModal.defaultType}
          defaultBatchId={teacherModal.defaultBatchId}
          batches={data.batches}
          teachers={data.teachers}
          assignments={data.assignments}
          duties={data.duties || []}
          onClose={() => setTeacherModal(null)}
          onSave={handleSaveTeacher}
          onDeleteTeacher={handleDeleteTeacher}
          onReplaceAndDeleteTeacher={handleReplaceAndDeleteTeacher}
        />
      )}

      {dutyModal && (
        <DutyModal
          teacher={dutyModal.teacher}
          batchId={dutyModal.batchId}
          classes={data.classes}
          onClose={() => setDutyModal(null)}
          onSave={handleSaveDuty}
        />
      )}

      {batchModal && (
        <BatchModal
          editingBatch={batchModal.batch}
          defaultType={batchModal.type}
          location={data.meta.location}
          onClose={() => setBatchModal(null)}
          onSave={handleSaveBatch}
        />
      )}

      {showConfigModal && (
        <SemesterConfigModal
          data={data}
          onClose={() => setShowConfigModal(false)}
          onSave={handleSaveConfig}
        />
      )}

      {showRoomModal && (
        <RoomManagerModal
          data={data}
          onClose={() => setShowRoomModal(false)}
          onSaveRooms={handleSaveRooms}
          onApplyRoomAssignment={handleApplyRoomAssignment}
        />
      )}

      {showAiModal && (
        <AiUpdateModal
          data={data}
          onClose={() => setShowAiModal(false)}
          onApplyData={(newData) => {
            setData(newData);
            showToast('Đã nạp dữ liệu JSON mới thành công!');
          }}
          onResetDefault={() => {
            setData(initialData);
            localStorage.removeItem(STORAGE_KEY);
            showToast('Đã khôi phục dữ liệu gốc HK1 2026-2027.');
          }}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="no-print fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg border border-slate-700 flex items-center gap-2 text-xs font-semibold animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
