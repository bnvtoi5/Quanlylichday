import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  RotateCcw,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  AI_PRESETS,
  buildAiPrompt,
  summarizeDiff,
  validateKHGVJson,
} from '../utils/aiSchema';

export default function AiUpdateModal({ data, onClose, onApplyData, onResetDefault }) {
  const [tab, setTab] = useState('export'); // 'export' | 'import'
  const [instruction, setInstruction] = useState(AI_PRESETS[0].instruction);
  const [copiedType, setCopiedType] = useState('');
  const [importText, setImportText] = useState('');

  const fullPrompt = useMemo(() => buildAiPrompt(data, instruction), [data, instruction]);

  const validation = useMemo(() => {
    if (!importText.trim()) return null;
    return validateKHGVJson(importText);
  }, [importText]);

  const diff = useMemo(() => {
    if (!validation?.ok) return null;
    return summarizeDiff(data, validation.data);
  }, [data, validation]);

  const handleCopy = async (text, kind) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(kind);
      setTimeout(() => setCopiedType(''), 2500);
    } catch {
      // fallback
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedType(kind);
      setTimeout(() => setCopiedType(''), 2500);
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `KHGV_${data.meta.semester}_${data.meta.academicYear.replace(/\s+/g, '')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setImportText(String(ev.target?.result || ''));
    };
    reader.readAsText(file, 'utf-8');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-indigo-600 to-violet-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-bold text-base">Khuôn dữ liệu JSON & Trợ lý AI cập nhật nhanh</h3>
              <p className="text-xs text-indigo-100">
                Copy khuôn + yêu cầu dán cho ChatGPT / Gemini / Claude → dán JSON kết quả vào để cập nhật toàn bộ web trong 1 giây
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-5 pt-3 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex gap-1">
            <button
              onClick={() => setTab('export')}
              className={`px-4 py-2.5 text-xs font-bold border-b-2 transition cursor-pointer ${
                tab === 'export'
                  ? 'border-indigo-600 text-indigo-700 bg-white rounded-t-lg'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              1. Copy Prompt & Khuôn JSON gửi AI
            </button>
            <button
              onClick={() => setTab('import')}
              className={`px-4 py-2.5 text-xs font-bold border-b-2 transition cursor-pointer ${
                tab === 'import'
                  ? 'border-indigo-600 text-indigo-700 bg-white rounded-t-lg'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              2. Nạp JSON AI trả về / Tải file JSON
            </button>
          </div>

          <button
            onClick={() => {
              if (window.confirm('Khôi phục toàn bộ dữ liệu gốc HK1 2026-2027 từ file Excel ban đầu?')) {
                onResetDefault();
                onClose();
              }
            }}
            className="mb-1 inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-red-600 font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Khôi phục dữ liệu gốc HK1
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs flex-1">
          {tab === 'export' ? (
            <>
              <div>
                <div className="font-bold text-slate-800 mb-2">
                  Chọn nhanh tình huống thường gặp (hoặc tự gõ yêu cầu của bạn):
                </div>
                <div className="flex flex-wrap gap-2 mb-3">
                  {AI_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setInstruction(p.instruction)}
                      className="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 font-semibold transition cursor-pointer"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <label className="block font-semibold text-slate-700 mb-1">
                  Yêu cầu bạn muốn nhờ AI làm (sẽ tự ghép kèm quy tắc khuôn + JSON hiện tại):
                </label>
                <textarea
                  rows={3}
                  value={instruction}
                  onChange={(e) => setInstruction(e.target.value)}
                  className="w-full p-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  onClick={() => handleCopy(fullPrompt, 'prompt')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-xs cursor-pointer"
                >
                  {copiedType === 'prompt' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copiedType === 'prompt'
                    ? 'Đã copy! Dán ngay vào ChatGPT / Gemini'
                    : 'Copy trọn bộ Prompt + Khuôn JSON'}
                </button>

                <button
                  onClick={() => handleCopy(JSON.stringify(data, null, 2), 'json')}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold cursor-pointer"
                >
                  {copiedType === 'json' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  {copiedType === 'json' ? 'Đã copy JSON thuần' : 'Chỉ copy JSON thuần'}
                </button>

                <button
                  onClick={handleDownloadJson}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-semibold cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Tải file .json sao lưu
                </button>
              </div>

              <div>
                <div className="text-[11px] font-semibold text-slate-500 mb-1">
                  Xem trước Prompt gửi AI ({(fullPrompt.length / 1024).toFixed(1)} KB):
                </div>
                <pre className="p-3 rounded-xl bg-slate-900 text-slate-200 font-mono text-[11px] max-h-56 overflow-auto whitespace-pre-wrap">
                  {fullPrompt.slice(0, 2600)}
                  {'\n\n... [toàn bộ dữ liệu JSON học kỳ hiện tại được đính kèm đầy đủ khi copy] ...'}
                </pre>
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-slate-800">
                  Dán đoạn JSON AI trả về (có thể dán cả dấu ```json ... ```) hoặc chọn file .json:
                </div>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Chọn file .json từ máy
                  <input type="file" accept=".json,application/json" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>

              <textarea
                rows={10}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder='{ "schemaVersion": "1.0", "meta": { ... }, "assignments": [ ... ] }'
                className="w-full p-3 border border-slate-200 rounded-xl font-mono text-[11px] focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />

              {validation && !validation.ok && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center gap-2 font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {validation.error}
                </div>
              )}

              {validation?.ok && diff && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-emerald-900">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    JSON hợp lệ! Xem trước thay đổi trước khi áp dụng:
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                    <div className="bg-white p-2 rounded-lg border border-emerald-200">
                      <div className="text-slate-500">Học kỳ</div>
                      <div className="font-bold text-slate-900">{validation.data.meta.semesterLabel}</div>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-emerald-200">
                      <div className="text-slate-500">Giáo viên</div>
                      <div className="font-bold text-slate-900">
                        {diff.teachersTotal} ({diff.teachersDelta >= 0 ? `+${diff.teachersDelta}` : diff.teachersDelta})
                      </div>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-emerald-200">
                      <div className="text-slate-500">Đợt nộp ĐT</div>
                      <div className="font-bold text-slate-900">
                        {diff.batchesTotal} ({diff.batchesDelta >= 0 ? `+${diff.batchesDelta}` : diff.batchesDelta})
                      </div>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-emerald-200">
                      <div className="text-slate-500">Phân công (Tiến độ)</div>
                      <div className="font-bold text-slate-900">
                        {diff.assignmentsTotal} ({diff.activeTotal} đang chạy)
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 font-semibold cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  disabled={!validation?.ok}
                  onClick={() => {
                    if (validation?.ok) {
                      onApplyData(validation.data);
                      onClose();
                    }
                  }}
                  className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-bold shadow-xs cursor-pointer"
                >
                  Áp dụng dữ liệu JSON mới
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
