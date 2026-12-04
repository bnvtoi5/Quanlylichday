/**
 * AI Prompt & JSON Schema utilities for easy AI-assisted KHGV updates
 */

export const AI_PRESETS = [
  {
    id: 'replace-teacher',
    label: 'Đổi GV & tách đợt nộp riêng',
    icon: 'UserRoundPen',
    instruction:
      'Thay giáo viên [TÊN GV CŨ] bằng [TÊN GV MỚI] cho môn [TÊN MÔN] lớp [TÊN LỚP]. Yêu cầu: giữ nguyên dòng cũ trong đợt nộp gốc nhưng đổi activeInProgress thành false và gắn supersededByBatchId sang đợt nộp mới; tạo 1 đợt nộp mới (isSupplement: true) chứa dòng của GV mới với activeInProgress: true, isTeacherChanged: true và changeNote ghi rõ "Thay thầy/cô ...".',
  },
  {
    id: 'add-teacher',
    label: 'Thêm GV mới (bổ sung)',
    icon: 'UserPlus',
    instruction:
      'Thêm giáo viên mới [HỌ TÊN] (loại: co_huu hoặc hop_dong) vào một đợt nộp bổ sung mới (isSupplement: true), phân công dạy các môn [LIỆT KÊ MÔN / LỚP / SỐ GIỜ / TUẦN]. Nếu là GV cơ hữu có tập sự/chủ nhiệm thì thêm vào mảng duties.',
  },
  {
    id: 'new-semester',
    label: 'Khởi tạo Học kỳ II / HK mới',
    icon: 'CalendarPlus',
    instruction:
      'Chuyển toàn bộ file sang HỌC KỲ II năm học [2026 - 2027], ngày Thứ 2 bắt đầu tuần 1 là [YYYY-MM-DD], tổng số tuần là [23], xóa kỳ nghỉ Tết (hoặc đổi sang nghỉ lễ mới). Cập nhật lại danh sách môn học theo bảng phân công sau: [DÁN DANH SÁCH MÔN/LỚP/GV CỦA BẠN VÀO ĐÂY].',
  },
  {
    id: 'update-progress',
    label: 'Cập nhật tiến độ tuần mới',
    icon: 'CheckCircle2',
    instruction:
      'Cập nhật meta.currentWeek lên tuần [SỐ TUẦN]. Tự động đổi status thành "done" cho mọi môn có endWeek <= [SỐ TUẦN], "teaching" cho các môn đang chạy trong tuần [SỐ TUẦN], và giữ nguyên "unscheduled" cho các môn chưa lên lịch.',
  },
];

export function buildAiPrompt(data, userInstruction = '') {
  const taskBlock =
    userInstruction.trim() ||
    '[NHẬP YÊU CẦU CẬP NHẬT CỦA BẠN TẠI ĐÂY — VD: Đổi GV, thêm lớp, tạo đợt bổ sung, chuyển sang HK2...]';

  return `Bạn là trợ lý chuyên xử lý Kế hoạch Giảng dạy & Tiến độ lớp (KHGV) cho Giáo vụ Khoa Công nghệ Thông tin.

## YÊU CẦU CẦN THỰC HIỆN
${taskBlock}

## QUY TẮC CẤU TRÚC JSON (BẮT BUỘC GIỮ ĐÚNG SCHEMA)
1. Trả về **DUY NHẤT một khối JSON hợp lệ** (không thiếu trường gốc: schemaVersion, meta, calendar, classes, batches, teachers, duties, assignments).
2. **Cơ chế tách đợt nộp Phòng Đào tạo**:
   - KHÔNG xóa dòng đã nộp trong đợt gốc (\`co-huu-chinh\`, \`hop-dong-chinh\`).
   - Khi đổi GV: giữ nguyên dòng cũ ở đợt gốc, đặt \`"activeInProgress": false\` và \`"supersededByBatchId": "<id_đợt_mới>"\`. Tạo dòng mới trong đợt bổ sung mới (\`isSupplement: true\`) với \`"activeInProgress": true\`, \`"isTeacherChanged": true\`, và \`"changeNote": "Thay thầy/cô ..."\`.
   - Khi thêm GV mới: tạo đợt bổ sung mới (hoặc đưa vào đợt bổ sung hiện có) để in nộp riêng.
3. **Chế độ tiến độ môn (\`status\`) — chỉ còn 2 chế độ chính**:
   - \`"auto"\` = Tự động tính % tiến độ (loading xanh dương khi 1–99%, xanh lá ngọc khi đạt 100% theo \`meta.currentWeek\`).
   - \`"unscheduled"\` = Chưa lên lịch (viền nét đứt màu đỏ hồng, tính 0% dù đã ghi khung tuần dự kiến).
   - \`"transfer"\` = Chuyển khoa khác.
4. **Lịch học kỳ (\`calendar\`)**:
   - \`startDate\`: ngày Thứ 2 của Tuần 1 theo định dạng \`"YYYY-MM-DD"\` (HK1 đầu tháng 9, HK2 tùy chọn sau Tết).
   - \`holidays\`: dải nghỉ nguyên tuần (VD: \`{ "id": "tet-2027", "label": "TẾT ÂM LỊCH 2027", "startWeek": 21, "endWeek": 23, "color": "#FFCC99" }\`).
   - \`dayOffs\`: ngày lễ nghỉ lẻ chung toàn trường (VD: \`{ "id": "do-1", "label": "Tết Dương lịch 01/01", "week": 17, "day": 6, "session": "SC" }\` — \`day\`: 2..7, \`session\`: \`"S"\`|\`"C"\`|\`"SC"\`).
   - Nghỉ riêng / dạy bù của từng môn đưa vào \`assignment.absences\`: \`[{ "id": "abs-1", "week": 8, "slot": "S4", "hours": 4, "reason": "GV bận họp", "madeUp": false, "makeupNote": "" }]\`.
5. **Tiến độ Gantt (\`segments\`)**:
   - Mỗi chặng gồm: \`{ "startWeek": 1, "endWeek": 9, "weeks": 9, "hoursPerWeek": 8, "label": "9T x 8G = 72G" }\`.
   - Một môn có thể có 1 hoặc 2 chặng nối tiếp nhau.
6. **Buổi học (\`scheduleSlot\`)**: \`S\` = Sáng, \`C\` = Chiều, \`SC\` = Sáng+Chiều, số \`2..7\` = Thứ 2..7 (VD: \`"SC2,3,4"\`, \`"S5,6"\`, \`"C7;SC7"\`).
7. **GV cơ hữu (\`type: "co_huu"\`)**: có \`standardHours\` (216, 30, 17.5) và \`convertedStandardHours\` (264, 30, 17.5). Nhiệm vụ khác đưa vào \`duties\` (\`category\`: \`chu_nhiem\` | \`chuc_vu\` | \`thuc_tap_dn\` | \`tap_su\` | \`coi_thi\` | \`khac\`).
8. **Quy ước chia tuần & tiết lẻ trên thanh Gantt**:
   - Quy đổi buổi dạy: mỗi buổi (\`S\` hoặc \`C\`) = 4 tiết (VD \`S2,3,4\` = 12G/tuần; \`SC2,3\` = 16G/tuần). Nếu môn chia 2 chặng khác buổi thì ngăn cách bằng dấu \`;\` ở \`scheduleSlot\` (VD \`"C7;SC7"\`) và ghi thêm \`"slot": "C7"\` / \`"slot": "SC7"\` vào từng phần tử của \`segments\`.
   - Làm tròn số tuần: nếu số tiết dư \`>= 4\` (hoặc \`4G/tuần\` mà dư 3t) thì làm tròn lên \`Math.ceil\` (VD 105G/12G → \`9T x 12G = 108G\`, 60G/8G → \`8T x 8G = 64G\`). Nếu dư 1–3 tiết (\`< 4\`) thì lấy phần nguyên \`Math.floor\` (VD 75G/12G → \`6T x 12G = 72G\`, 45G/4G → \`11T x 4G = 44G\`; lẻ 1t gộp buổi cuối 5t, lẻ 2–3t dạy nốt tuần kế).
   - Nếu dải tuần chạm kỳ nghỉ Tết (\`calendar.holidays\`) thì tách làm 2 chặng trước Tết và sau Tết.
9. **Danh mục phòng & Xếp phòng tự động (\`rooms\` & \`roomType\`)**:
   - \`rooms\`: danh sách phòng học của khoa \`[{ "id": "room-3-6", "name": "3.6", "type": "TH" | "LT" | "BOTH", "capacity": 30, "note": "" }]\`.
   - Mỗi phân công (\`assignment\`) có thể ghi \`"roomType": "TH"\` hoặc \`"LT"\` (hoặc gắn chữ \`TH\` / \`LT\` ở đuôi tên môn, VD \`"Lập trình Web (TH)"\`, \`"An toàn VSCN (LT)"\`). Nếu để \`"room": ""\` thì người dùng chỉ cần bấm nút **Xếp phòng** trên web để tự động điền phòng không trùng lịch!

## DỮ LIỆU JSON HIỆN TẠI
\`\`\`json
${JSON.stringify(data, null, 2)}
\`\`\``;
}

export function validateKHGVJson(rawText) {
  let cleaned = rawText.trim();
  // Strip markdown code fence if user copied full AI reply
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) {
    cleaned = fenceMatch[1].trim();
  }
  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    return { ok: false, error: `Lỗi cú pháp JSON: ${err.message}` };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Dữ liệu phải là một JSON Object.' };
  }
  const required = ['meta', 'calendar', 'classes', 'batches', 'teachers', 'assignments'];
  for (const key of required) {
    if (!(key in parsed)) {
      return { ok: false, error: `Thiếu trường bắt buộc: "${key}".` };
    }
  }
  if (!Array.isArray(parsed.assignments) || !Array.isArray(parsed.teachers) || !Array.isArray(parsed.batches)) {
    return { ok: false, error: 'Các trường assignments, teachers, batches phải là mảng (Array).' };
  }
  if (!parsed.duties) {
    parsed.duties = [];
  }
  return { ok: true, data: parsed };
}

export function summarizeDiff(oldData, newData) {
  return {
    semesterChanged:
      oldData.meta.semester !== newData.meta.semester ||
      oldData.meta.academicYear !== newData.meta.academicYear ||
      oldData.calendar.startDate !== newData.calendar.startDate,
    oldSemester: `${oldData.meta.semesterLabel} (${oldData.meta.academicYear}) · Bắt đầu ${oldData.calendar.startDate}`,
    newSemester: `${newData.meta.semesterLabel} (${newData.meta.academicYear}) · Bắt đầu ${newData.calendar.startDate}`,
    teachersDelta: newData.teachers.length - oldData.teachers.length,
    teachersTotal: newData.teachers.length,
    batchesDelta: newData.batches.length - oldData.batches.length,
    batchesTotal: newData.batches.length,
    assignmentsDelta: newData.assignments.length - oldData.assignments.length,
    assignmentsTotal: newData.assignments.length,
    activeTotal: newData.assignments.filter((a) => a.activeInProgress).length,
    dutiesTotal: (newData.duties || []).length,
  };
}
