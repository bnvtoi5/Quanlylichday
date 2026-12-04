import React, { useState } from 'react';
import { AlertTriangle, Lock, Trash2, X } from 'lucide-react';

export function TeacherModal({
  editingTeacher,
  defaultType = 'co_huu',
  defaultBatchId,
  batches,
  teachers = [],
  assignments = [],
  duties = [],
  onClose,
  onSave,
  onDeleteTeacher,
  onReplaceAndDeleteTeacher,
}) {
  const isNew = !editingTeacher;
  const [form, setForm] = useState(() => {
    if (editingTeacher) return { ...editingTeacher };
    return {
      id: '',
      name: '',
      shortName: '',
      type: defaultType,
      defaultBatchId: defaultBatchId || batches[0]?.id || '',
      standardHours: defaultType === 'co_huu' ? 216 : 0,
      convertedStandardHours: defaultType === 'co_huu' ? 264 : 0,
      note: '',
    };
  });

  // Safe delete / replacement state (when editing existing teacher)
  const teacherAsgns = editingTeacher
    ? assignments.filter((a) => a.teacherId === editingTeacher.id)
    : [];
  const activeAsgns = teacherAsgns.filter((a) => a.activeInProgress);
  const archivedAsgns = teacherAsgns.filter((a) => !a.activeInProgress);
  const teacherDuties = editingTeacher
    ? duties.filter((d) => d.teacherId === editingTeacher.id)
    : [];
  const otherTeachers = editingTeacher
    ? teachers.filter((t) => t.id !== editingTeacher.id)
    : [];

  const [showDangerZone, setShowDangerZone] = useState(false);
  const [targetTeacherId, setTargetTeacherId] = useState(otherTeachers[0]?.id || '');

  const hasArchivedHistory = archivedAsgns.length > 0;
  const totalLinked = teacherAsgns.length + teacherDuties.length;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const id =
      form.id ||
      form.name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') +
        '-' +
        String(Date.now()).slice(-3);
    onSave({
      ...form,
      id,
      name: form.name.trim(),
      shortName: form.shortName.trim() || form.name.trim().split(' ').pop(),
      standardHours: Number(form.standardHours) || 0,
      convertedStandardHours: Number(form.convertedStandardHours) || 0,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
          <h3 className="font-bold text-base text-slate-900">
            {isNew ? 'Thêm giáo viên mới' : `Chỉnh sửa thông tin GV: ${editingTeacher.name}`}
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Họ và tên giáo viên *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="VD: Nguyễn Văn A"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tên viết tắt (cột GV Dạy)</label>
              <input
                value={form.shortName}
                onChange={(e) => setForm({ ...form, shortName: e.target.value })}
                placeholder="VD: T.Tuấn, C.Lan"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Loại giáo viên</label>
              <select
                value={form.type}
                onChange={(e) => {
                  const t = e.target.value;
                  setForm({
                    ...form,
                    type: t,
                    standardHours: t === 'co_huu' ? form.standardHours || 216 : 0,
                    convertedStandardHours: t === 'co_huu' ? form.convertedStandardHours || 264 : 0,
                  });
                }}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                <option value="co_huu">GV Cơ hữu</option>
                <option value="hop_dong">GV Hợp đồng / Thỉnh giảng</option>
                <option value="chuyen">Khoa khác (Chuyển)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Đợt nộp mặc định</label>
            <select
              value={form.defaultBatchId}
              onChange={(e) => setForm({ ...form, defaultBatchId: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
            >
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          {form.type === 'co_huu' && (
            <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Giờ chuẩn HK</label>
                <input
                  type="number"
                  step="0.5"
                  value={form.standardHours}
                  onChange={(e) => setForm({ ...form, standardHours: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Giờ chuẩn qui đổi HK</label>
                <input
                  type="number"
                  step="0.5"
                  value={form.convertedStandardHours}
                  onChange={(e) => setForm({ ...form, convertedStandardHours: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-mono bg-white"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Ghi chú GV (VD: 85% T9,T10 / Vượt giờ chuyển HK2)</label>
            <input
              value={form.note || ''}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>

          {/* Safe Delete / Full Replacement Section */}
          {!isNew && (
            <div className="pt-2 border-t border-slate-100">
              {!showDangerZone ? (
                <button
                  type="button"
                  onClick={() => setShowDangerZone(true)}
                  className="inline-flex items-center gap-1.5 text-red-600 hover:text-red-700 font-semibold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Xóa giáo viên / Thay toàn bộ môn sang GV khác...
                </button>
              ) : (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 flex items-center gap-1.5">
                      {hasArchivedHistory ? (
                        <Lock className="w-3.5 h-3.5 text-amber-600" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                      )}
                      Xử lý xóa / thay thế giáo viên
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowDangerZone(false)}
                      className="text-[11px] text-slate-500 hover:text-slate-700 cursor-pointer"
                    >
                      Đóng
                    </button>
                  </div>

                  {/* Case 1: Empty teacher -> delete immediately */}
                  {totalLinked === 0 && (
                    <div className="space-y-2">
                      <p className="text-slate-600">
                        GV này chưa có môn học và chưa có nhiệm vụ nào (0 môn). Bạn có thể xóa ngay an toàn.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Xóa hoàn toàn giáo viên "${editingTeacher.name}"?`)) {
                            onDeleteTeacher?.(editingTeacher.id);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Xóa giáo viên này ngay
                      </button>
                    </div>
                  )}

                  {/* Case 2: Has archived submitted history -> LOCKED from deletion */}
                  {hasArchivedHistory && (
                    <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-950 space-y-1">
                      <div className="font-bold flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-amber-700" />
                        Không thể xóa GV này (đã có hồ sơ nộp Phòng Đào tạo)
                      </div>
                      <p className="text-[11px]">
                        GV này đang có <strong>{archivedAsgns.length} dòng lưu vết</strong> trong bản nộp gốc (đã tách đợt thay thế). Để giữ đối chiếu với bản đã nộp Đợt 1, hệ thống khóa chức năng xóa GV này.
                      </p>
                    </div>
                  )}

                  {/* Case 3: Has active assignments/duties, NO archived history */}
                  {totalLinked > 0 && !hasArchivedHistory && (
                    <div className="space-y-2.5">
                      <p className="text-slate-700">
                        GV này đang phụ trách <strong>{activeAsgns.length} môn</strong> và{' '}
                        <strong>{teacherDuties.length} NV khác</strong>. Để tránh hụt giờ lớp, chỉ cho phép xóa khi chọn GV thay thế hoàn toàn (dùng khi xếp nhầm / tạo nhầm):
                      </p>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Chuyển toàn bộ môn & NV khác sang GV:
                        </label>
                        <select
                          value={targetTeacherId}
                          onChange={(e) => setTargetTeacherId(e.target.value)}
                          className="w-full px-2.5 py-2 border border-slate-200 rounded-lg bg-white font-medium"
                        >
                          {otherTeachers.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name} ({t.type === 'co_huu' ? 'Cơ hữu' : t.type === 'hop_dong' ? 'Hợp đồng' : 'Khoa khác'})
                            </option>
                          ))}
                        </select>
                      </div>

                      <button
                        type="button"
                        disabled={!targetTeacherId}
                        onClick={() => {
                          const target = otherTeachers.find((t) => t.id === targetTeacherId);
                          if (
                            window.confirm(
                              `Chuyển toàn bộ ${activeAsgns.length} môn & ${teacherDuties.length} NV khác từ "${editingTeacher.name}" sang "${target?.name}" và XÓA HẲN "${editingTeacher.name}"?`
                            )
                          ) {
                            onReplaceAndDeleteTeacher?.(editingTeacher.id, targetTeacherId);
                          }
                        }}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white font-bold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Thay hoàn toàn sang GV đã chọn & Xóa GV này
                      </button>

                      <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                        <strong>Lưu ý:</strong> Nếu đã nộp Đợt 1 cho Phòng Đào tạo và GV nghỉ dạy giữa kỳ, <strong>không xóa ở đây</strong> — hãy dùng nút <strong>Đổi GV & tách đợt nộp riêng</strong> (biểu tượng màu cam trên dòng môn) để giữ nguyên bản gốc.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="pt-2 border-t border-slate-100 flex justify-end gap-2">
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
              Lưu giáo viên
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function DutyModal({ teacher, batchId, classes, onClose, onSave }) {
  const [category, setCategory] = useState('chu_nhiem');
  const [label, setLabel] = useState('Chủ nhiệm');
  const [hours, setHours] = useState(67.5);
  const [className, setClassName] = useState(classes[0] || '');
  const [studentCount, setStudentCount] = useState(30);
  const [statusText, setStatusText] = useState('');
  const [note, setNote] = useState('');

  const presets = {
    chu_nhiem: { label: 'Chủ nhiệm', hours: 67.5, statusText: '' },
    chuc_vu: { label: 'TRƯỞNG KHOA', hours: 65, statusText: '' },
    thuc_tap_dn: { label: 'Thực tập tại doanh nghiệp', hours: 48, statusText: 'Tham gia' },
    tap_su: { label: 'Thời gian tập sự', hours: 43, statusText: '' },
    coi_thi: { label: 'Coi - Chấm thi', hours: 10, statusText: '' },
    khac: { label: 'Nhiệm vụ khác', hours: 0, statusText: '' },
  };

  const handleCatChange = (c) => {
    setCategory(c);
    setLabel(presets[c].label);
    setHours(presets[c].hours);
    setStatusText(presets[c].statusText);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      id: `duty-${Date.now()}`,
      teacherId: teacher.id,
      batchId,
      category,
      label: label.trim(),
      hours: Number(hours) || 0,
      className: category === 'chu_nhiem' ? className : '',
      studentCount: category === 'chu_nhiem' ? Number(studentCount) || 0 : 0,
      statusText: statusText.trim(),
      note: note.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-base text-slate-900">Thêm nhiệm vụ khác qui đổi giờ</h3>
            <p className="text-xs text-slate-500">Giáo viên: {teacher.name}</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Loại nhiệm vụ</label>
            <select
              value={category}
              onChange={(e) => handleCatChange(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
            >
              <option value="chu_nhiem">Chủ nhiệm lớp (67.5h)</option>
              <option value="chuc_vu">Chức vụ (Trưởng khoa / Tổ trưởng)</option>
              <option value="thuc_tap_dn">Thực tập tại doanh nghiệp</option>
              <option value="tap_su">Thời gian tập sự (GV mới)</option>
              <option value="coi_thi">Coi - Chấm thi</option>
              <option value="khac">Nội dung khác</option>
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Tên hiển thị</label>
              <input
                required
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Số giờ</label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
              />
            </div>
          </div>

          {category === 'chu_nhiem' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Lớp chủ nhiệm</label>
                <select
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  {classes.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Sỉ số</label>
                <input
                  type="number"
                  value={studentCount}
                  onChange={(e) => setStudentCount(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                />
              </div>
            </div>
          )}

          {category === 'thuc_tap_dn' && (
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Trạng thái tham gia</label>
              <select
                value={statusText}
                onChange={(e) => {
                  setStatusText(e.target.value);
                  if (e.target.value === 'Không tham gia') setHours(0);
                }}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                <option value="Tham gia">Tham gia</option>
                <option value="Không tham gia">Không tham gia (0 giờ)</option>
              </select>
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Ghi chú</label>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>

          <div className="pt-2 border-t border-slate-100 flex justify-end gap-2">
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
              Thêm nhiệm vụ
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function BatchModal({ editingBatch = null, defaultType, location, onClose, onSave }) {
  const isNew = !editingBatch;
  const typeLabel =
    defaultType === 'co_huu'
      ? 'KH GV Cơ hữu (Bổ sung mới)'
      : defaultType === 'hop_dong'
      ? 'KH GV Hợp đồng (Bổ sung / Thay GV)'
      : 'Chuyển khoa (Bổ sung)';
  const docTitleDefault =
    defaultType === 'co_huu'
      ? 'KẾ HOẠCH GIÁO VIÊN BỔ SUNG'
      : defaultType === 'hop_dong'
      ? 'KẾ HOẠCH GIÁO VIÊN THỈNH GIẢNG'
      : 'KẾ HOẠCH GIÁO VIÊN CHUYỂN';

  const [name, setName] = useState(editingBatch ? editingBatch.name : typeLabel);
  const [docTitle, setDocTitle] = useState(editingBatch ? editingBatch.docTitle : docTitleDefault);
  const [submittedDate, setSubmittedDate] = useState(
    editingBatch ? editingBatch.submittedDate : `${location}, ngày ... tháng ... năm ...`
  );
  const [description, setDescription] = useState(
    editingBatch ? editingBatch.description : 'Sheet nộp riêng Phòng Đào tạo khi có biến động GV.'
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      ...(editingBatch || {
        id: `batch-${defaultType}-${Date.now()}`,
        type: defaultType,
        isSupplement: true,
      }),
      name: name.trim(),
      docTitle: docTitle.trim(),
      submittedDate: submittedDate.trim(),
      description: description.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-base text-slate-900">
            {isNew ? 'Tạo đợt nộp bổ sung riêng' : 'Sửa thông tin đợt nộp'}
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Tên tab / đợt nộp *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Tiêu đề in trên mẫu trình ký</label>
            <input
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg font-semibold"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Ngày tháng ký duyệt</label>
            <input
              value={submittedDate}
              onChange={(e) => setSubmittedDate(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Mô tả ngắn</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>
          <div className="pt-2 border-t border-slate-100 flex justify-end gap-2">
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
              {isNew ? 'Tạo đợt nộp' : 'Lưu thông tin'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
