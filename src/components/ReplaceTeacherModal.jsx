import React, { useMemo, useState } from 'react';
import { ArrowRightLeft, History, Sparkles, UserPlus, X } from 'lucide-react';
import { getReplacementChain } from '../utils/calendar';

/**
 * Dedicated workflow for replacing a teacher (supports arbitrary chains A -> B -> C -> D safely!):
 * - Excludes the current row's own batch so you never put old & replacement into the same submitted sheet
 * - Links 1-to-1 via replacesAssignmentId / supersededByAssignmentId
 * - Shows full replacement history chain if this course was already replaced before
 */
export default function ReplaceTeacherModal({ data, assignment, onClose, onConfirm }) {
  const oldTeacher = data.teachers.find((t) => t.id === assignment.teacherId);
  const teacherMap = useMemo(
    () => Object.fromEntries(data.teachers.map((t) => [t.id, t])),
    [data.teachers]
  );
  const batchMap = useMemo(
    () => Object.fromEntries(data.batches.map((b) => [b.id, b])),
    [data.batches]
  );

  const historyChain = useMemo(
    () => getReplacementChain(assignment, data.assignments),
    [assignment, data.assignments]
  );

  const [teacherMode, setTeacherMode] = useState('existing'); // 'existing' | 'new'
  const [newTeacherId, setNewTeacherId] = useState(
    data.teachers.find((t) => t.id !== assignment.teacherId)?.id || ''
  );
  const [newTeacherName, setNewTeacherName] = useState('');
  const [newTeacherShortName, setNewTeacherShortName] = useState('');
  const [newTeacherType, setNewTeacherType] = useState('hop_dong');

  // Exclude the current assignment's own batch so old & new teacher NEVER end up in the same sheet!
  const availableSupplementBatches = data.batches.filter(
    (b) => b.isSupplement && b.id !== assignment.batchId
  );
  // If replacing an already-supplemented row (chain B -> C), default to creating a NEW sheet!
  const currentBatchIsSupplement = !!batchMap[assignment.batchId]?.isSupplement;
  const [batchMode, setBatchMode] = useState(
    !currentBatchIsSupplement && availableSupplementBatches.length > 0 ? 'existing' : 'new'
  );
  const [targetBatchId, setTargetBatchId] = useState(availableSupplementBatches[0]?.id || '');
  const totalSupplements = data.batches.filter((b) => b.isSupplement).length;
  const [newBatchName, setNewBatchName] = useState(
    `KH GV Hợp đồng (Đợt ${totalSupplements + 1} - Thay GV)`
  );
  const [changeNote, setChangeNote] = useState(
    `Thay ${oldTeacher ? oldTeacher.name : 'GV cũ'}`
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    if (teacherMode === 'new' && !newTeacherName.trim()) return;
    if (batchMode === 'new' && !newBatchName.trim()) return;

    onConfirm({
      oldAssignment: assignment,
      teacherMode,
      newTeacherId,
      newTeacherName: newTeacherName.trim(),
      newTeacherShortName: newTeacherShortName.trim(),
      newTeacherType,
      batchMode,
      targetBatchId,
      newBatchName: newBatchName.trim(),
      changeNote: changeNote.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden">
        <div className="px-5 py-4 bg-amber-50 border-b border-amber-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center">
              <ArrowRightLeft className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-bold text-base text-slate-900">
                Đổi GV & Tách đợt nộp riêng Phòng Đào tạo
              </h3>
              <p className="text-xs text-amber-900">
                Giữ nguyên bản gốc đã nộp · Tự tạo/đưa vào sheet nộp bổ sung riêng · Cập nhật Tiến độ lớp
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-amber-100 text-amber-900 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          {/* Current Assignment Summary */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <div className="text-[11px] font-semibold text-slate-500 uppercase">Môn học đang thay thế</div>
            <div className="font-bold text-sm text-slate-900">
              {assignment.subject} — Lớp {assignment.className} (Nhóm {assignment.group})
            </div>
            <div className="text-slate-600">
              GV hiện tại: <strong className="text-slate-900">{oldTeacher?.name || assignment.teacherId}</strong> ·{' '}
              {(assignment.theoryHours || 0) + (assignment.practiceHours || 0)} giờ · Phòng {assignment.room} ·{' '}
              {assignment.scheduleSlot}
            </div>
            {historyChain.length > 1 && (
              <div className="pt-1.5 mt-1.5 border-t border-slate-200 text-[11px] text-amber-900 flex flex-wrap items-center gap-1">
                <History className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span className="font-semibold">Lịch sử đã đổi ({historyChain.length - 1} lần):</span>
                {historyChain.map((node, i) => (
                  <span key={node.id} className="inline-flex items-center gap-1">
                    {i > 0 && <span className="text-slate-400">→</span>}
                    <span
                      className={
                        i === historyChain.length - 1
                          ? 'font-bold text-red-700'
                          : 'line-through text-slate-500'
                      }
                    >
                      {teacherMap[node.teacherId]?.shortName || teacherMap[node.teacherId]?.name || node.teacherId}
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Step 1: Pick or Create New Teacher */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="font-bold text-slate-800">1. Chọn giáo viên dạy thay *</label>
              <div className="flex rounded-lg border border-slate-200 overflow-hidden text-[11px]">
                <button
                  type="button"
                  onClick={() => setTeacherMode('existing')}
                  className={`px-2.5 py-1 font-semibold cursor-pointer ${
                    teacherMode === 'existing' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600'
                  }`}
                >
                  GV đã có
                </button>
                <button
                  type="button"
                  onClick={() => setTeacherMode('new')}
                  className={`px-2.5 py-1 font-semibold inline-flex items-center gap-1 cursor-pointer ${
                    teacherMode === 'new' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600'
                  }`}
                >
                  <UserPlus className="w-3 h-3" /> Thêm GV mới
                </button>
              </div>
            </div>

            {teacherMode === 'existing' ? (
              <select
                value={newTeacherId}
                onChange={(e) => setNewTeacherId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white font-medium"
              >
                {data.teachers
                  .filter((t) => t.id !== assignment.teacherId)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.type === 'co_huu' ? 'GV Cơ hữu' : t.type === 'hop_dong' ? 'GV Hợp đồng' : 'Khoa khác'})
                    </option>
                  ))}
              </select>
            ) : (
              <div className="grid grid-cols-12 gap-2">
                <input
                  required
                  value={newTeacherName}
                  onChange={(e) => setNewTeacherName(e.target.value)}
                  placeholder="Họ tên GV mới..."
                  className="col-span-6 px-3 py-2 border border-slate-200 rounded-lg"
                />
                <input
                  value={newTeacherShortName}
                  onChange={(e) => setNewTeacherShortName(e.target.value)}
                  placeholder="Viết tắt (VD: T.Hùng)"
                  title="Tên viết tắt hiển thị ở cột GV Dạy (để trống sẽ tự lấy tên gọi)"
                  className="col-span-3 px-2.5 py-2 border border-slate-200 rounded-lg"
                />
                <select
                  value={newTeacherType}
                  onChange={(e) => setNewTeacherType(e.target.value)}
                  className="col-span-3 px-2 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="hop_dong">Hợp đồng</option>
                  <option value="co_huu">Cơ hữu</option>
                </select>
              </div>
            )}
          </div>

          {/* Step 2: Separate Submission Batch */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="font-bold text-slate-800">2. Đưa vào sheet nộp bổ sung nào? *</label>
              <div className="flex rounded-lg border border-slate-200 overflow-hidden text-[11px]">
                {availableSupplementBatches.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setBatchMode('existing')}
                    className={`px-2.5 py-1 font-semibold cursor-pointer ${
                      batchMode === 'existing' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600'
                    }`}
                  >
                    Đợt bổ sung khác
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setBatchMode('new')}
                  className={`px-2.5 py-1 font-semibold cursor-pointer ${
                    batchMode === 'new' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600'
                  }`}
                >
                  + Tạo sheet nộp mới riêng
                </button>
              </div>
            </div>

            {batchMode === 'existing' && availableSupplementBatches.length > 0 ? (
              <select
                value={targetBatchId}
                onChange={(e) => setTargetBatchId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white font-medium"
              >
                {availableSupplementBatches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            ) : (
              <input
                required
                value={newBatchName}
                onChange={(e) => setNewBatchName(e.target.value)}
                placeholder="VD: KH GV Hợp đồng (Đợt 3 - Thay GV)"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            )}
          </div>

          {/* Step 3: Change Note */}
          <div>
            <label className="block font-bold text-slate-800 mb-1">3. Ghi chú trên bản nộp</label>
            <input
              value={changeNote}
              onChange={(e) => setChangeNote(e.target.value)}
              placeholder="VD: Thay cô Cao Thị Hồng Sanh do nghỉ dạy"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>

          <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 text-indigo-900 flex items-start gap-2">
            <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-indigo-600" />
            <div>
              <strong>Điều gì sẽ xảy ra?</strong> Bản gốc đã nộp Phòng ĐT vẫn giữ nguyên lịch sử lưu trữ (không cần in lại hết). Sheet nộp bổ sung chỉ chứa GV thay thế để in/xuất Excel nộp riêng. Sheet <strong>Tiến độ lớp</strong> tự động đổi sang tên GV mới (tô chữ đỏ) cho Trưởng khoa theo dõi!
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold shadow-xs cursor-pointer"
            >
              Xác nhận đổi GV & Tách đợt
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
