import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Plus,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import {
  autoAssignRooms,
  getDefaultRoomsFromData,
  getRequiredRoomType,
} from '../utils/calendar';

const OFFICIAL_DS_PHONG = [
  { id: 'room-3-4', name: '3.4', type: 'TH', capacity: 30, note: 'Phòng Thực hành (CSDL / Web PHP)' },
  { id: 'room-3-5', name: '3.5', type: 'TH', capacity: 30, note: 'Phòng Thực hành (Tin học / Đa năng)' },
  { id: 'room-3-6', name: '3.6', type: 'TH', capacity: 30, note: 'Phòng Thực hành (Mạng — Độc quyền T. Lê Quang Ái)' },
  { id: 'room-3-7', name: '3.7', type: 'TH', capacity: 30, note: 'Phòng Thực hành (Web / Lập trình)' },
  { id: 'room-4-5', name: '4.5', type: 'TH', capacity: 30, note: 'Phòng Thực hành (Linux / Đồ họa)' },
  { id: 'room-2-6', name: '2.6', type: 'TH', capacity: 30, note: 'Phòng Thực hành (Tin học / Đa năng)' },
  { id: 'room-4-4', name: '4.4', type: 'LT', capacity: 40, note: 'Phòng Lý thuyết / Phần cứng' },
  { id: 'room-3-8', name: '3.8', type: 'LT', capacity: 40, note: 'Phòng Lý thuyết' },
  { id: 'room-3-9', name: '3.9', type: 'LT', capacity: 40, note: 'Phòng Lý thuyết' },
  { id: 'room-4-15', name: '4.15', type: 'LT', capacity: 40, note: 'Phòng Lý thuyết (bổ sung mới)' },
  { id: 'room-4-10', name: '4.10', type: 'LT', capacity: 40, note: 'Phòng Lý thuyết (dự phòng / nhường VH)' },
  { id: 'room-tuyen-sinh', name: 'tuyển sinh', type: 'LT', capacity: 40, note: 'Phòng Lý thuyết dự phòng' },
];

export default function RoomManagerModal({ data, onClose, onSaveRooms, onApplyRoomAssignment }) {
  const [rooms, setRooms] = useState(() => getDefaultRoomsFromData(data).map((r) => ({ ...r })));
  // Default directly to tab 'auto' when official rooms are already configured so user immediately sees TH/LT per subject!
  const [tab, setTab] = useState(() => ((data.rooms && data.rooms.length >= 6) ? 'auto' : 'catalog'));

  // Quick bulk-add room inputs
  const [bulkInput, setBulkInput] = useState('');
  const [bulkType, setBulkType] = useState('TH');
  const [bulkCap, setBulkCap] = useState(30);

  // Auto-assign options & local overrides of course roomType (TH/LT)
  const [assignMode, setAssignMode] = useState('empty_only'); // 'empty_only' | 'reassign_all'
  const [courseTypeOverrides, setCourseTypeOverrides] = useState({});

  const teacherMap = useMemo(
    () => Object.fromEntries(data.teachers.map((t) => [t.id, t])),
    [data.teachers]
  );

  // Build working assignments reflecting local TH/LT toggles before previewing
  const workingAssignments = useMemo(
    () =>
      data.assignments.map((a) =>
        courseTypeOverrides[a.id] ? { ...a, roomType: courseTypeOverrides[a.id] } : a
      ),
    [data.assignments, courseTypeOverrides]
  );

  const activeCourses = useMemo(
    () =>
      workingAssignments.filter(
        (a) => a.activeInProgress && a.status !== 'transfer' && a.roomType !== 'NONE'
      ),
    [workingAssignments]
  );

  const previewResult = useMemo(
    () => autoAssignRooms(workingAssignments, rooms, { mode: assignMode }),
    [workingAssignments, rooms, assignMode]
  );

  const handleBulkAdd = () => {
    const names = bulkInput
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (!names.length) return;
    setRooms((prev) => {
      const existing = new Set(prev.map((r) => r.name.toLowerCase()));
      const added = [];
      for (const n of names) {
        if (existing.has(n.toLowerCase())) continue;
        existing.add(n.toLowerCase());
        added.push({
          id: `room-${n.replace(/[^a-zA-Z0-9]+/g, '-')}-${Date.now()}-${added.length}`,
          name: n,
          type: bulkType,
          capacity: Number(bulkCap) || 0,
          note: '',
        });
      }
      return [...prev, ...added];
    });
    setBulkInput('');
  };

  const addSingleRoom = () => {
    setRooms((prev) => [
      ...prev,
      {
        id: `room-${Date.now()}`,
        name: '',
        type: 'TH',
        capacity: 30,
        note: '',
      },
    ]);
  };

  const updateRoom = (idx, key, val) => {
    setRooms((prev) =>
      prev.map((r, i) =>
        i === idx
          ? { ...r, [key]: key === 'capacity' ? Number(val) || 0 : val }
          : r
      )
    );
  };

  const removeRoom = (idx) => {
    setRooms((prev) => prev.filter((_, i) => i !== idx));
  };

  const toggleCourseRoomType = (asgn) => {
    const cur = getRequiredRoomType(asgn);
    const next = cur === 'TH' ? 'LT' : 'TH';
    setCourseTypeOverrides((prev) => ({ ...prev, [asgn.id]: next }));
  };

  const thCount = rooms.filter((r) => r.type === 'TH' || r.type === 'BOTH').length;
  const ltCount = rooms.filter((r) => r.type === 'LT' || r.type === 'BOTH').length;
  const emptyRoomCoursesCount = activeCourses.filter((a) => !(a.room || '').trim()).length;

  const handleSaveCatalogOnly = () => {
    const cleaned = rooms.filter((r) => r.name.trim());
    onSaveRooms(cleaned, courseTypeOverrides);
    onClose();
  };

  const handleConfirmAutoAssign = () => {
    const cleanedRooms = rooms.filter((r) => r.name.trim());
    const nextAssignments = workingAssignments.map((a) => {
      const prop = previewResult.proposedMap[a.id];
      if (prop && prop.status === 'assigned' && prop.room) {
        return { ...a, room: prop.room, roomType: prop.roomType };
      }
      return a;
    });
    onApplyRoomAssignment(cleanedRooms, nextAssignments, previewResult);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-slate-900 to-indigo-950 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-bold text-base">Quản lý Phòng học (TH / LT) & Xếp phòng tự động</h3>
              <p className="text-xs text-indigo-200">
                Khai báo phòng Thực hành / Lý thuyết → tự đẩy toàn bộ môn có đuôi TH / LT vào phòng trống không trùng lịch
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2 shrink-0">
          <div className="flex gap-1">
            <button
              onClick={() => setTab('catalog')}
              className={`px-4 py-2.5 text-xs font-bold border-b-2 transition cursor-pointer ${
                tab === 'catalog'
                  ? 'border-indigo-600 text-indigo-700 bg-white rounded-t-lg'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              1. Danh mục Phòng ({rooms.length} phòng · {thCount} TH / {ltCount} LT)
            </button>
            <button
              onClick={() => setTab('auto')}
              className={`px-4 py-2.5 text-xs font-bold border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
                tab === 'auto'
                  ? 'border-indigo-600 text-indigo-700 bg-white rounded-t-lg'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" />
              2. Xếp phòng tự động không trùng ({emptyRoomCoursesCount} môn chưa có phòng)
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs flex-1">
          {tab === 'catalog' ? (
            <>
              {/* Quick Bulk Add Rooms */}
              <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2">
                <div className="font-bold text-indigo-950">
                  Thêm nhanh danh sách phòng (phân cách bằng dấu phẩy — tiện khi lên lịch HK2):
                </div>
                <div className="grid grid-cols-12 gap-2">
                  <input
                    value={bulkInput}
                    onChange={(e) => setBulkInput(e.target.value)}
                    placeholder="VD: 2.6, 3.4, 3.5, 3.6, 4.4 hoặc P101, P102..."
                    className="col-span-6 px-3 py-2 border border-indigo-200 rounded-lg bg-white"
                  />
                  <select
                    value={bulkType}
                    onChange={(e) => setBulkType(e.target.value)}
                    className="col-span-3 px-2.5 py-2 border border-indigo-200 rounded-lg bg-white font-semibold"
                  >
                    <option value="TH">Phòng Thực hành (TH)</option>
                    <option value="LT">Phòng Lý thuyết (LT)</option>
                    <option value="BOTH">Đa năng (TH + LT)</option>
                  </select>
                  <input
                    type="number"
                    min="0"
                    value={bulkCap}
                    onChange={(e) => setBulkCap(e.target.value)}
                    placeholder="Sức chứa"
                    title="Sức chứa (số máy / chỗ ngồi)"
                    className="col-span-1 px-2 py-2 border border-indigo-200 rounded-lg bg-white font-mono text-center"
                  />
                  <button
                    type="button"
                    onClick={handleBulkAdd}
                    className="col-span-2 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
                  >
                    + Thêm loạt
                  </button>
                </div>
              </div>

              {/* Room Catalog Table */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-800">
                  Danh sách phòng hiện có ({rooms.length} phòng):
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRooms(OFFICIAL_DS_PHONG.map((r) => ({ ...r })))}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold cursor-pointer"
                  >
                    Nạp 10 phòng chuẩn (DS PHÒNG.txt)
                  </button>
                  <button
                    type="button"
                    onClick={addSingleRoom}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Thêm 1 phòng
                  </button>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
                    <tr>
                      <th className="py-2 px-3 w-10 text-center">STT</th>
                      <th className="py-2 px-3 w-28">Tên phòng</th>
                      <th className="py-2 px-3 w-44">Loại phòng</th>
                      <th className="py-2 px-3 w-24 text-center">Sức chứa</th>
                      <th className="py-2 px-3">Ghi chú (VD: Phòng máy, Phòng mạng...)</th>
                      <th className="py-2 px-3 w-12 text-center">Xóa</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rooms.map((r, idx) => (
                      <tr key={r.id || idx} className="hover:bg-slate-50">
                        <td className="py-1.5 px-3 text-center text-slate-500 font-bold">{idx + 1}</td>
                        <td className="py-1.5 px-3">
                          <input
                            value={r.name}
                            onChange={(e) => updateRoom(idx, 'name', e.target.value)}
                            placeholder="VD: 3.6"
                            className="w-full px-2 py-1 border border-slate-200 rounded font-mono font-bold"
                          />
                        </td>
                        <td className="py-1.5 px-3">
                          <select
                            value={r.type}
                            onChange={(e) => updateRoom(idx, 'type', e.target.value)}
                            className={`w-full px-2 py-1 border rounded font-bold ${
                              r.type === 'TH'
                                ? 'bg-sky-50 border-sky-300 text-sky-900'
                                : r.type === 'LT'
                                ? 'bg-amber-50 border-amber-300 text-amber-900'
                                : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                            }`}
                          >
                            <option value="TH">TH — Thực hành (Máy)</option>
                            <option value="LT">LT — Lý thuyết</option>
                            <option value="BOTH">Đa năng (TH + LT)</option>
                          </select>
                        </td>
                        <td className="py-1.5 px-3">
                          <input
                            type="number"
                            min="0"
                            value={r.capacity}
                            onChange={(e) => updateRoom(idx, 'capacity', e.target.value)}
                            className="w-full px-2 py-1 border border-slate-200 rounded font-mono text-center"
                          />
                        </td>
                        <td className="py-1.5 px-3">
                          <input
                            value={r.note || ''}
                            onChange={(e) => updateRoom(idx, 'note', e.target.value)}
                            placeholder="Ghi chú tùy chọn..."
                            className="w-full px-2 py-1 border border-slate-200 rounded"
                          />
                        </td>
                        <td className="py-1.5 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => removeRoom(idx)}
                            className="p-1 rounded text-red-500 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <>
              {/* Auto-assign controls */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="font-bold text-slate-900">Phạm vi xếp phòng tự động:</div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setAssignMode('empty_only')}
                      className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                        assignMode === 'empty_only'
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      Chỉ xếp môn CHƯA có phòng ({emptyRoomCoursesCount} môn)
                    </button>
                    <button
                      type="button"
                      onClick={() => setAssignMode('reassign_all')}
                      className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                        assignMode === 'reassign_all'
                          ? 'bg-amber-600 text-white border-amber-600'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      Xếp mới lại toàn bộ học kỳ ({activeCourses.length} môn)
                    </button>
                  </div>
                </div>

                {/* Live summary pills */}
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 border border-emerald-300 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Xếp được: {previewResult.assignedCount}
                  </span>
                  {previewResult.failedCount > 0 && (
                    <span className="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-900 border border-rose-300 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Hết phòng: {previewResult.failedCount}
                    </span>
                  )}
                  {previewResult.lockedCount > 0 && (
                    <span className="px-2.5 py-1 rounded-lg bg-slate-200 text-slate-700">
                      Giữ nguyên: {previewResult.lockedCount}
                    </span>
                  )}
                </div>
              </div>

              <div className="text-[11px] text-slate-600 bg-indigo-50/50 border border-indigo-200 rounded-lg px-3 py-2">
                <strong>Quy tắc xếp chuẩn:</strong> Tự nhận diện đuôi tên môn <code>TH</code> / <code>LT</code> (bấm trực tiếp nút <strong>TH / LT</strong> ở từng dòng để đổi ngay) → Đẩy đúng vào phòng <strong>TH</strong> hoặc <strong>LT</strong>, tuyệt đối <strong>không trùng tuần & buổi</strong>, ưu tiên giữ GV dạy cùng 1 phòng và gom GV đồng giảng vào chung 1 phòng.
              </div>

              {/* Preview Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden max-h-[46vh] overflow-y-auto">
                <table className="w-full text-[11px] text-left">
                  <thead className="bg-slate-100 text-slate-700 sticky top-0 border-b border-slate-200 z-10">
                    <tr>
                      <th className="py-2 px-2.5 font-bold">Lớp / Nhóm</th>
                      <th className="py-2 px-2.5 font-bold">Môn học / Mô đun</th>
                      <th className="py-2 px-2.5 font-bold">Giáo viên</th>
                      <th className="py-2 px-2.5 text-center font-bold">Buổi · Tuần</th>
                      <th className="py-2 px-2.5 text-center font-bold">Loại phòng</th>
                      <th className="py-2 px-2.5 text-center font-bold">Phòng cũ</th>
                      <th className="py-2 px-2.5 text-center font-bold">Đề xuất xếp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeCourses.map((a) => {
                      const reqType = getRequiredRoomType(a);
                      const prop = previewResult.proposedMap[a.id];
                      const teacher = teacherMap[a.teacherId];
                      const segRange = (a.segments || [])
                        .map((s) => `T${s.startWeek}→T${s.endWeek}`)
                        .join(', ');
                      return (
                        <tr
                          key={a.id}
                          className={
                            prop?.status === 'failed'
                              ? 'bg-rose-50/70'
                              : prop?.status === 'assigned'
                              ? 'bg-emerald-50/35'
                              : ''
                          }
                        >
                          <td className="py-1.5 px-2.5 font-bold text-slate-800 whitespace-nowrap">
                            {a.className} <span className="text-[10px] text-slate-500">N{a.group}</span>
                          </td>
                          <td className="py-1.5 px-2.5 font-medium text-slate-900">{a.subject}</td>
                          <td className="py-1.5 px-2.5 text-slate-700 whitespace-nowrap">
                            {teacher?.shortName || teacher?.name || a.teacherId}
                          </td>
                          <td className="py-1.5 px-2.5 text-center font-mono text-slate-600 whitespace-nowrap">
                            <strong className="text-indigo-700">{a.scheduleSlot || '—'}</strong> · {segRange}
                          </td>
                          <td className="py-1.5 px-2.5 text-center">
                            <button
                              type="button"
                              onClick={() => toggleCourseRoomType(a)}
                              title="Bấm để đổi loại phòng cần xếp (TH ↔ LT)"
                              className={`px-2 py-0.5 rounded font-bold text-[10px] cursor-pointer border ${
                                reqType === 'TH'
                                  ? 'bg-sky-100 text-sky-900 border-sky-300'
                                  : 'bg-amber-100 text-amber-900 border-amber-300'
                              }`}
                            >
                              {reqType}
                            </button>
                          </td>
                          <td className="py-1.5 px-2.5 text-center font-mono text-slate-500">
                            {a.room || <span className="text-rose-500 italic">Trống</span>}
                          </td>
                          <td className="py-1.5 px-2.5 text-center whitespace-nowrap">
                            {!prop ? (
                              <span className="text-slate-400">Giữ P.{a.room}</span>
                            ) : prop.status === 'assigned' ? (
                              <span
                                title={prop.reason}
                                className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 border border-emerald-300 font-mono font-bold"
                              >
                                → P.{prop.room}
                              </span>
                            ) : (
                              <span
                                title={prop.reason}
                                className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 border border-dashed border-rose-400 font-semibold"
                              >
                                ⚠ {prop.reason}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0 text-xs">
          <div className="text-slate-500">
            {tab === 'catalog'
              ? 'Mẹo: Chọn đúng loại TH / LT cho từng phòng rồi chuyển sang tab 2 để xem trước & xếp phòng tự động.'
              : `Sẵn sàng áp dụng cho ${previewResult.assignedCount} môn (giữ nguyên ${previewResult.lockedCount} môn đã có phòng).`}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold cursor-pointer"
            >
              Đóng
            </button>
            {tab === 'catalog' ? (
              <>
                <button
                  type="button"
                  onClick={handleSaveCatalogOnly}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-semibold cursor-pointer"
                >
                  Lưu danh mục phòng
                </button>
                <button
                  type="button"
                  onClick={() => setTab('auto')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  Sang bước Xếp phòng →
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={previewResult.assignedCount === 0}
                onClick={handleConfirmAutoAssign}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-bold shadow-xs cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                Áp dụng xếp phòng ({previewResult.assignedCount} môn)
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
