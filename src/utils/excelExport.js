import ExcelJS from 'exceljs';
import {
  buildWeeks,
  computeAssignmentProgress,
  computeTeacherWorkload,
  formatAssignmentSlotDisplay,
  formatFullDate,
} from './calendar.js';

const FONT_NAME = 'Times New Roman';

const thinBorder = {
  top: { style: 'thin', color: { argb: 'FF334155' } },
  left: { style: 'thin', color: { argb: 'FF334155' } },
  bottom: { style: 'thin', color: { argb: 'FF334155' } },
  right: { style: 'thin', color: { argb: 'FF334155' } },
};

function sanitizeSheetName(name) {
  return name.replace(/[\\/*?:[\]]/g, '').slice(0, 31);
}

function downloadBuffer(buffer, filename) {
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function applyCommonHeader(ws, data, title, weekCount, rightHeaderStartCol) {
  const { meta, calendar } = data;
  const { weeks, monthGroups } = buildWeeks(calendar, weekCount);

  // Column widths
  ws.getColumn(1).width = 5; // STT
  ws.getColumn(2).width = 24; // GV
  ws.getColumn(3).width = 28; // Mon hoc
  ws.getColumn(4).width = 6; // LT
  ws.getColumn(5).width = 6; // TH
  ws.getColumn(6).width = 12; // Lop
  ws.getColumn(7).width = 7; // Phong
  ws.getColumn(8).width = 6; // Nhom
  ws.getColumn(9).width = 6; // Si so
  ws.getColumn(10).width = 6; // He so

  const tlStartCol = 11; // K
  for (let i = 0; i < weeks.length; i++) {
    ws.getColumn(tlStartCol + i).width = 4.2;
  }

  // School & Faculty rows
  ws.mergeCells(1, 1, 1, 8);
  ws.getCell(1, 1).value = meta.schoolName;
  ws.getCell(1, 1).font = { name: FONT_NAME, size: 11, bold: true };

  ws.mergeCells(2, 1, 2, 8);
  ws.getCell(2, 1).value = meta.facultyName;
  ws.getCell(2, 1).font = { name: FONT_NAME, size: 11, bold: true };

  ws.mergeCells(3, 1, 3, rightHeaderStartCol + 4);
  ws.getCell(3, 1).value = title;
  ws.getCell(3, 1).font = { name: FONT_NAME, size: 15, bold: true };
  ws.getCell(3, 1).alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells(4, 1, 4, rightHeaderStartCol + 4);
  ws.getCell(4, 1).value = `${meta.semesterLabel}   -   NĂM HỌC ${meta.academicYear}`;
  ws.getCell(4, 1).font = { name: FONT_NAME, size: 12, bold: true };
  ws.getCell(4, 1).alignment = { horizontal: 'center', vertical: 'middle' };

  // Table header rows 6..10
  ws.mergeCells(6, 1, 10, 1);
  ws.getCell(6, 1).value = 'STT';
  ws.mergeCells(6, 2, 10, 2);
  ws.getCell(6, 2).value = 'HỌ VÀ TÊN GIÁO VIÊN';
  ws.mergeCells(6, 3, 10, 3);
  ws.getCell(6, 3).value = 'MÔN HỌC / MÔ ĐUN';
  ws.mergeCells(6, 4, 7, 5);
  ws.getCell(6, 4).value = 'SỐ GIỜ';
  ws.mergeCells(8, 4, 10, 4);
  ws.getCell(8, 4).value = 'LT';
  ws.mergeCells(8, 5, 10, 5);
  ws.getCell(8, 5).value = 'TH';

  ws.mergeCells(6, 6, 7, 10);
  ws.getCell(6, 6).value = 'THÁNG';
  ws.mergeCells(8, 6, 8, 10);
  ws.getCell(8, 6).value = 'TUẦN';
  ws.mergeCells(9, 6, 10, 6);
  ws.getCell(9, 6).value = 'LỚP';
  ws.mergeCells(9, 7, 10, 7);
  ws.getCell(9, 7).value = 'PHÒNG';
  ws.mergeCells(9, 8, 10, 8);
  ws.getCell(9, 8).value = 'NHÓM';
  ws.mergeCells(9, 9, 10, 9);
  ws.getCell(9, 9).value = 'SỈ SỐ';
  ws.mergeCells(9, 10, 10, 10);
  ws.getCell(9, 10).value = 'HỆ SỐ';

  // Timeline Header
  ws.mergeCells(6, tlStartCol, 6, tlStartCol + weeks.length - 1);
  ws.getCell(6, tlStartCol).value = 'THỜI GIAN BỐ TRÍ GIẢNG DẠY';

  let colCursor = tlStartCol;
  for (const mg of monthGroups) {
    ws.mergeCells(7, colCursor, 7, colCursor + mg.span - 1);
    ws.getCell(7, colCursor).value = mg.label;
    colCursor += mg.span;
  }

  weeks.forEach((w, idx) => {
    const col = tlStartCol + idx;
    ws.getCell(8, col).value = w.displayWeek ?? w.weekNum;
    ws.getCell(9, col).value = w.startDay;
    ws.getCell(10, col).value = w.endDay;
    ws.getCell(9, col).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCCCCFF' } };
    ws.getCell(10, col).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCCCCFF' } };
  });

  // Style header cells
  for (let r = 6; r <= 10; r++) {
    for (let c = 1; c < tlStartCol + weeks.length; c++) {
      const cell = ws.getCell(r, c);
      cell.font = { name: FONT_NAME, size: 9, bold: true };
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.border = thinBorder;
      if (r <= 8 && !cell.fill?.fgColor) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
      }
    }
  }

  return { weeks, tlStartCol };
}

function paintTimelineRow(ws, rowIdx, segments, weeks, tlStartCol, assignment = null) {
  // Base borders
  for (let i = 0; i < weeks.length; i++) {
    const cell = ws.getCell(rowIdx, tlStartCol + i);
    cell.border = thinBorder;
    cell.font = { name: FONT_NAME, size: 8, bold: true };
    if (weeks[i].holiday) {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFCC99' } };
    }
  }

  if (assignment?.status === 'transfer' && (!segments || segments.length === 0)) {
    ws.getCell(rowIdx, tlStartCol).value = 'CHUYỂN KHOA';
    ws.getCell(rowIdx, tlStartCol).font = { name: FONT_NAME, size: 8, bold: true, color: { argb: 'FF1D4ED8' } };
    return;
  }

  const barFillArgb =
    assignment?.roomType === 'NONE'
      ? 'FFDCFCE7'
      : assignment?.roomType === 'LT'
      ? 'FFFEF3C7'
      : 'FFDBEAFE';
  const barBorderArgb =
    assignment?.roomType === 'NONE'
      ? 'FF15803D'
      : assignment?.roomType === 'LT'
      ? 'FFB45309'
      : 'FF1E3A8A';

  const normalSegs = (segments || []).filter(
    (s) => !s.isTransfer && Math.max(1, s.startWeek) <= weeks.length
  );
  const lastSeg = normalSegs.length
    ? normalSegs.reduce((best, cur) => (cur.endWeek >= best.endWeek ? cur : best), normalSegs[0])
    : null;

  for (const seg of segments || []) {
    if (seg.isTransfer) {
      ws.getCell(rowIdx, tlStartCol).value = seg.label || 'CHUYỂN KHOA';
      ws.getCell(rowIdx, tlStartCol).font = { name: FONT_NAME, size: 8, bold: true, color: { argb: 'FF1D4ED8' } };
      continue;
    }
    const sIdx = Math.max(1, seg.startWeek);
    const eIdx = Math.min(weeks.length, seg.endWeek);
    if (sIdx > weeks.length) continue;
    const startCol = tlStartCol + sIdx - 1;
    const endCol = tlStartCol + eIdx - 1;
    const isLastSeg = seg === lastSeg;

    // Fill soft bar & put label + single end-of-course arrow on final segment only
    for (let c = startCol; c <= endCol; c++) {
      const cell = ws.getCell(rowIdx, c);
      if (!weeks[c - tlStartCol]?.holiday) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: barFillArgb } };
      }
      cell.border = {
        top: { style: 'thin', color: { argb: 'FF334155' } },
        bottom: { style: 'medium', color: { argb: barBorderArgb } },
        left: c === startCol ? { style: 'thin', color: { argb: 'FF334155' } } : undefined,
        right: c === endCol ? { style: 'thin', color: { argb: 'FF334155' } } : undefined,
      };
    }
    const segRoomTag =
      seg.room && assignment?.room && seg.room.trim().toLowerCase() !== assignment.room.trim().toLowerCase()
        ? ` [P.${seg.room.trim()}]`
        : '';
    const spanCols = endCol - startCol + 1;
    let rawLabel = seg.label || '';
    if (spanCols <= 3) {
      rawLabel = rawLabel.replace(/\s*x\s*/gi, '×').replace(/\s*=\s*/g, '=');
    }
    const rawSegText = `${rawLabel}${segRoomTag}`;
    const hasHolidayInside = weeks.slice(sIdx - 1, eIdx).some((w) => w?.holiday);
    const overlapsSibling = normalSegs.some(
      (s2) => s2 !== seg && Math.max(sIdx, Math.max(1, s2.startWeek)) <= Math.min(eIdx, Math.min(weeks.length, s2.endWeek))
    );

    if (endCol > startCol && !hasHolidayInside && !overlapsSibling) {
      ws.mergeCells(rowIdx, startCol, rowIdx, endCol);
      const mergedCell = ws.getCell(rowIdx, startCol);
      mergedCell.value = isLastSeg ? `${rawSegText} ▶`.trim() : rawSegText;
      mergedCell.alignment = {
        horizontal: spanCols <= 3 ? 'center' : 'left',
        vertical: 'middle',
        shrinkToFit: spanCols <= 3,
      };
      mergedCell.font = {
        name: FONT_NAME,
        size: spanCols <= 2 ? 7 : spanCols === 3 ? 7.5 : 8,
        bold: true,
        color: { argb: barBorderArgb },
      };
    } else {
      const segText = isLastSeg && endCol === startCol ? `${rawSegText} ▶`.trim() : rawSegText;
      const existingStartVal = ws.getCell(rowIdx, startCol).value;
      ws.getCell(rowIdx, startCol).value =
        existingStartVal && existingStartVal !== '▶' ? `${existingStartVal} + ${segText}` : segText;
      ws.getCell(rowIdx, startCol).alignment = {
        horizontal: spanCols === 1 ? 'center' : 'left',
        vertical: 'middle',
        shrinkToFit: spanCols <= 2,
      };
      ws.getCell(rowIdx, startCol).font = {
        name: FONT_NAME,
        size: spanCols <= 2 ? 7 : 8,
        bold: true,
        color: { argb: barBorderArgb },
      };
      if (isLastSeg && endCol > startCol) {
        const existingEndVal = ws.getCell(rowIdx, endCol).value;
        if (!existingEndVal) {
          ws.getCell(rowIdx, endCol).value = '▶';
          ws.getCell(rowIdx, endCol).alignment = { horizontal: 'right', vertical: 'middle' };
          ws.getCell(rowIdx, endCol).font = { name: FONT_NAME, size: 8, bold: true, color: { argb: barBorderArgb } };
        }
      }
    }
  }
}

function appendSignatures(ws, startRow, data, dateText, totalCols) {
  const { signatories } = data.meta;
  const rDate = startRow + 1;
  const rTitle = startRow + 2;
  const rName = startRow + 7;

  const cols = Math.max(6, Number(totalCols) || 10);
  const col1End = Math.max(2, Math.floor(cols * 0.3));
  const midStart = col1End + 1;
  const midEnd = Math.max(midStart, Math.floor(cols * 0.68));
  const rightStart = Math.min(cols, midEnd + 1);

  ws.mergeCells(rDate, rightStart, rDate, cols);
  ws.getCell(rDate, rightStart).value = dateText || `${data.meta.location}, ngày ... tháng ... năm ...`;
  ws.getCell(rDate, rightStart).font = { name: FONT_NAME, size: 10, italic: true };
  ws.getCell(rDate, rightStart).alignment = { horizontal: 'center' };

  ws.mergeCells(rTitle, 1, rTitle, col1End);
  ws.getCell(rTitle, 1).value = signatories.principalTitle;
  ws.getCell(rTitle, 1).font = { name: FONT_NAME, size: 10, bold: true };
  ws.getCell(rTitle, 1).alignment = { horizontal: 'center' };

  ws.mergeCells(rTitle, midStart, rTitle, midEnd);
  ws.getCell(rTitle, midStart).value = signatories.academicTitle;
  ws.getCell(rTitle, midStart).font = { name: FONT_NAME, size: 10, bold: true };
  ws.getCell(rTitle, midStart).alignment = { horizontal: 'center' };

  ws.mergeCells(rTitle, rightStart, rTitle, cols);
  ws.getCell(rTitle, rightStart).value = signatories.deanTitle;
  ws.getCell(rTitle, rightStart).font = { name: FONT_NAME, size: 10, bold: true };
  ws.getCell(rTitle, rightStart).alignment = { horizontal: 'center' };

  ws.mergeCells(rName, 1, rName, col1End);
  ws.getCell(rName, 1).value = signatories.principalName;
  ws.getCell(rName, 1).font = { name: FONT_NAME, size: 10, bold: true };
  ws.getCell(rName, 1).alignment = { horizontal: 'center' };

  ws.mergeCells(rName, midStart, rName, midEnd);
  ws.getCell(rName, midStart).value = signatories.academicName;
  ws.getCell(rName, midStart).font = { name: FONT_NAME, size: 10, bold: true };
  ws.getCell(rName, midStart).alignment = { horizontal: 'center' };

  ws.mergeCells(rName, rightStart, rName, cols);
  ws.getCell(rName, rightStart).value = signatories.deanName;
  ws.getCell(rName, rightStart).font = { name: FONT_NAME, size: 10, bold: true };
  ws.getCell(rName, rightStart).alignment = { horizontal: 'center' };
}

function buildTienDoLopSheet(wb, data) {
  const ws = wb.addWorksheet('TIEN DO LOP', {
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });
  const weekCount = data.calendar.progressWeeks || 23;
  const rightStart = 11 + weekCount;
  const { weeks, tlStartCol } = applyCommonHeader(ws, data, 'TIẾN ĐỘ LỚP', weekCount, rightStart);

  // Right columns: Qui doi gio, Tong gio lop, GV Day, Tien do dao tao
  const headers = ['TỔNG GIỜ MÔN', 'TỔNG GIỜ LỚP', 'GV DẠY', 'TIẾN ĐỘ ĐÀO TẠO', 'GHI CHÚ'];
  headers.forEach((h, i) => {
    const col = rightStart + i;
    ws.mergeCells(6, col, 10, col);
    ws.getCell(6, col).value = h;
    ws.getCell(6, col).font = { name: FONT_NAME, size: 9, bold: true };
    ws.getCell(6, col).alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    ws.getCell(6, col).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
    ws.getColumn(col).width = i === 3 ? 22 : i === 4 ? 20 : 11;
    for (let r = 6; r <= 10; r++) ws.getCell(r, col).border = thinBorder;
  });

  const teacherMap = Object.fromEntries(data.teachers.map((t) => [t.id, t]));
  const active = data.assignments.filter((a) => a.activeInProgress);
  const stateColors = {
    completed: 'FFD1FAE5', // Emerald pastel (100%)
    in_progress: 'FFE0F2FE', // Sky pastel (1-99%)
    upcoming: 'FFF8FAFC', // Slate light (0%)
    unscheduled: 'FFFFE4E6', // Rose pastel + dashed border
    transfer: 'FFE0E7FF',
  };

  let r = 11;
  data.classes.forEach((cls, clsIdx) => {
    const rows = active.filter((a) => a.className === cls);
    if (rows.length === 0) return;
    const startR = r;
    let classTotal = 0;

    rows.forEach((a) => {
      const hrs = (Number(a.theoryHours) || 0) + (Number(a.practiceHours) || 0);
      classTotal += hrs;
      const teacher = teacherMap[a.teacherId];
      const prog = computeAssignmentProgress(a, data.meta.currentWeek, data.calendar);

      ws.getCell(r, 2).value = teacher ? teacher.name : a.teacherId;
      ws.getCell(r, 2).font = {
        name: FONT_NAME,
        size: 10,
        bold: a.isTeacherChanged,
        color: a.isTeacherChanged ? { argb: 'FFDC2626' } : { argb: 'FF0F172A' },
      };

      const subjLabel =
        prog.state === 'unscheduled'
          ? `${a.subject} [Chưa xếp]`
          : prog.state === 'completed'
          ? `${a.subject} (100%)`
          : prog.state === 'in_progress'
          ? `${a.subject} (${prog.percent}%)`
          : a.subject;
      ws.getCell(r, 3).value = subjLabel;
      ws.getCell(r, 3).font = {
        name: FONT_NAME,
        size: 10,
        bold: prog.state === 'completed' || prog.state === 'unscheduled',
        color: prog.state === 'unscheduled' ? { argb: 'FF9F1239' } : { argb: 'FF0F172A' },
      };
      if (stateColors[prog.state]) {
        ws.getCell(r, 3).fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: stateColors[prog.state] },
        };
      }
      if (prog.state === 'unscheduled') {
        ws.getCell(r, 3).border = {
          top: { style: 'dashed', color: { argb: 'FFE11D48' } },
          left: { style: 'dashed', color: { argb: 'FFE11D48' } },
          bottom: { style: 'dashed', color: { argb: 'FFE11D48' } },
          right: { style: 'dashed', color: { argb: 'FFE11D48' } },
        };
      }

      ws.getCell(r, 4).value = a.theoryHours || '';
      ws.getCell(r, 5).value = a.practiceHours || '';
      ws.getCell(r, 6).value = cls;
      ws.getCell(r, 7).value = a.room;
      ws.getCell(r, 8).value = a.group;
      ws.getCell(r, 9).value = a.studentCount;
      ws.getCell(r, 10).value = a.coefficient;

      for (let c = 1; c <= 10; c++) {
        ws.getCell(r, c).border = thinBorder;
        if (c !== 2 && c !== 3) {
          ws.getCell(r, c).font = { name: FONT_NAME, size: 9 };
          ws.getCell(r, c).alignment = { horizontal: 'center', vertical: 'middle' };
        }
      }

      paintTimelineRow(ws, r, a.segments, weeks, tlStartCol, a);

      const weekOffset = Number(data.calendar?.weekNumberOffset) || 0;
      const slotDisplay = formatAssignmentSlotDisplay(a, weekOffset);
      ws.getCell(r, rightStart).value = hrs;
      ws.getCell(r, rightStart + 2).value = teacher?.shortName || a.originalTeacherShort || '';
      ws.getCell(r, rightStart + 3).value = slotDisplay;
      ws.getCell(r, rightStart + 4).value = a.changeNote || '';
      for (let i = 0; i < 5; i++) {
        const cell = ws.getCell(r, rightStart + i);
        cell.border = thinBorder;
        cell.font = { name: FONT_NAME, size: i === 3 && slotDisplay.includes('\n') ? 8.5 : 9 };
        cell.alignment = {
          horizontal: i === 4 ? 'left' : 'center',
          vertical: 'middle',
          wrapText: i === 3 || i === 4,
        };
      }
      if (slotDisplay.includes('\n')) {
        ws.getRow(r).height = 26;
      }

      r++;
    });

    // Total row for class
    ws.getCell(r, 3).value = 'TỔNG CỘNG:';
    ws.getCell(r, 3).font = { name: FONT_NAME, size: 10, bold: true };
    ws.getCell(r, 4).value = classTotal;
    ws.mergeCells(r, 4, r, 5);
    ws.getCell(r, rightStart).value = classTotal;
    ws.getCell(r, rightStart + 1).value = classTotal;

    for (let c = 1; c <= rightStart + 4; c++) {
      const cell = ws.getCell(r, c);
      cell.border = thinBorder;
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      if (!cell.font?.bold) cell.font = { name: FONT_NAME, size: 9, bold: true };
      if (c >= 4) cell.alignment = { horizontal: 'center', vertical: 'middle' };
    }

    // Merge STT and Class col across class rows
    ws.mergeCells(startR, 1, r, 1);
    ws.getCell(startR, 1).value = clsIdx + 1;
    ws.getCell(startR, 1).alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getCell(startR, 1).font = { name: FONT_NAME, size: 10, bold: true };

    if (r - 1 > startR) {
      ws.mergeCells(startR, 6, r - 1, 6);
    }
    ws.getCell(startR, 6).font = { name: FONT_NAME, size: 9, bold: true };
    r++;
  });

  // Merge holiday label vertically across data rows
  for (const h of data.calendar.holidays || []) {
    if (h.startWeek <= weekCount) {
      const c1 = tlStartCol + h.startWeek - 1;
      const c2 = tlStartCol + Math.min(h.endWeek, weekCount) - 1;
      if (r - 1 >= 11) {
        ws.mergeCells(11, c1, r - 1, c2);
        const hCell = ws.getCell(11, c1);
        hCell.value = h.label;
        hCell.font = { name: FONT_NAME, size: 14, bold: true, color: { argb: 'FF9A3412' } };
        hCell.alignment = { horizontal: 'center', vertical: 'middle', textRotation: 90 };
        hCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFCC99' } };
      }
    }
  }

  appendSignatures(ws, r, data, `${data.meta.location}, ngày ... tháng ... năm ...`, rightStart + 4);
}

function buildBatchSheet(wb, data, batch) {
  const ws = wb.addWorksheet(sanitizeSheetName(batch.name), {
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });
  const isCoHuu = batch.type === 'co_huu';
  const weekCount = data.calendar.totalWeeks || 26;
  const rightStart = 11 + weekCount;
  const { weeks, tlStartCol } = applyCommonHeader(
    ws,
    data,
    batch.docTitle || batch.name.toUpperCase(),
    weekCount,
    rightStart
  );

  const rightHeaders = isCoHuu
    ? [
        'CHỦ NHIỆM',
        'CHỨC VỤ / KHÁC',
        'QUI ĐỔI GIỜ CHUẨN',
        'TỔNG SỐ GIỜ HK',
        'GIỜ CHUẨN HK',
        'GIỜ CHUẨN QUI ĐỔI',
        'VƯỢT',
        'TỶ LỆ %',
        'GHI CHÚ',
        'TIẾN ĐỘ ĐT',
      ]
    : ['CHỦ NHIỆM', 'QUI ĐỔI GIỜ CHUẨN', 'TỔNG SỐ GIỜ HK', 'GHI CHÚ', 'GV DẠY', 'TIẾN ĐỘ ĐT'];

  rightHeaders.forEach((h, i) => {
    const col = rightStart + i;
    ws.mergeCells(6, col, 10, col);
    ws.getCell(6, col).value = h;
    ws.getCell(6, col).font = { name: FONT_NAME, size: 8.5, bold: true };
    ws.getCell(6, col).alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    ws.getCell(6, col).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
    ws.getColumn(col).width = h === 'GHI CHÚ' ? 20 : (h === 'TIẾN ĐỘ ĐT' || h === 'GV DẠY') ? 22 : 10;
    for (let r = 6; r <= 10; r++) ws.getCell(r, col).border = thinBorder;
  });

  const batchAssignments = data.assignments.filter((a) => a.batchId === batch.id);
  const batchDuties = (data.duties || []).filter((d) => d.batchId === batch.id);

  // Ordered unique teacher IDs appearing in this batch
  const teacherIds = [];
  for (const a of batchAssignments) {
    if (!teacherIds.includes(a.teacherId)) teacherIds.push(a.teacherId);
  }
  for (const d of batchDuties) {
    if (!teacherIds.includes(d.teacherId)) teacherIds.push(d.teacherId);
  }
  const teacherMap = Object.fromEntries(data.teachers.map((t) => [t.id, t]));

  let r = 11;
  teacherIds.forEach((tid, idx) => {
    const teacher = teacherMap[tid] || { id: tid, name: tid, standardHours: 0, convertedStandardHours: 0, note: '' };
    const tAsgns = batchAssignments.filter((a) => a.teacherId === tid);
    const tDuties = batchDuties.filter((d) => d.teacherId === tid);
    const stats = computeTeacherWorkload(teacher, tAsgns, tDuties);

    const startR = r;

    tAsgns.forEach((a) => {
      const hrs = ((Number(a.theoryHours) || 0) + (Number(a.practiceHours) || 0)) * (Number(a.coefficient) || 1);
      ws.getCell(r, 3).value = a.subject;
      ws.getCell(r, 4).value = a.theoryHours || '';
      ws.getCell(r, 5).value = a.practiceHours || '';
      ws.getCell(r, 6).value = a.className;
      ws.getCell(r, 7).value = a.room;
      ws.getCell(r, 8).value = a.group;
      ws.getCell(r, 9).value = a.studentCount;
      ws.getCell(r, 10).value = a.coefficient;

      for (let c = 1; c <= 10; c++) {
        ws.getCell(r, c).border = thinBorder;
        ws.getCell(r, c).font = { name: FONT_NAME, size: 9.5 };
        if (c >= 4) ws.getCell(r, c).alignment = { horizontal: 'center', vertical: 'middle' };
      }

      paintTimelineRow(ws, r, a.segments, weeks, tlStartCol, a);

      const weekOffset = Number(data.calendar?.weekNumberOffset) || 0;
      const slotDisplay = formatAssignmentSlotDisplay(a, weekOffset);
      if (isCoHuu) {
        ws.getCell(r, rightStart + 2).value = hrs;
        ws.getCell(r, rightStart + 8).value = a.changeNote || '';
        ws.getCell(r, rightStart + 9).value = slotDisplay;
      } else {
        ws.getCell(r, rightStart + 1).value = hrs;
        ws.getCell(r, rightStart + 3).value = a.changeNote || '';
        ws.getCell(r, rightStart + 4).value = slotDisplay;
        ws.getCell(r, rightStart + 5).value = slotDisplay;
      }

      for (let i = 0; i < rightHeaders.length; i++) {
        const cell = ws.getCell(r, rightStart + i);
        cell.border = thinBorder;
        const isSlotCol = isCoHuu ? i === 9 : (i === 4 || i === 5);
        cell.font = { name: FONT_NAME, size: isSlotCol && slotDisplay.includes('\n') ? 8.5 : 9 };
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      }
      if (slotDisplay.includes('\n')) {
        ws.getRow(r).height = 26;
      }
      r++;
    });

    tDuties.forEach((d) => {
      ws.getCell(r, 3).value = d.label;
      ws.getCell(r, 4).value = d.hours || '';
      ws.getCell(r, 6).value = d.className || d.statusText || '';
      ws.getCell(r, 9).value = d.studentCount || '';
      for (let c = 1; c <= 10; c++) {
        ws.getCell(r, c).border = thinBorder;
        ws.getCell(r, c).font = { name: FONT_NAME, size: 9.5, italic: true };
        if (c >= 4) ws.getCell(r, c).alignment = { horizontal: 'center', vertical: 'middle' };
      }
      paintTimelineRow(ws, r, [], weeks, tlStartCol);

      if (isCoHuu) {
        if (d.category === 'chu_nhiem') ws.getCell(r, rightStart).value = d.hours;
        else ws.getCell(r, rightStart + 1).value = d.hours;
        ws.getCell(r, rightStart + 2).value = d.hours;
        ws.getCell(r, rightStart + 8).value = d.note || '';
      } else {
        if (d.category === 'chu_nhiem') ws.getCell(r, rightStart).value = d.hours;
        ws.getCell(r, rightStart + 1).value = d.hours;
        ws.getCell(r, rightStart + 3).value = d.note || '';
      }
      for (let i = 0; i < rightHeaders.length; i++) {
        const cell = ws.getCell(r, rightStart + i);
        cell.border = thinBorder;
        cell.font = { name: FONT_NAME, size: 9 };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
      }
      r++;
    });

    // Total row per teacher
    ws.getCell(r, 3).value = 'TỔNG CỘNG:';
    if (isCoHuu) {
      ws.getCell(r, rightStart).value = stats.dutyBreakdown.chu_nhiem || 0;
      ws.getCell(r, rightStart + 1).value = stats.dutyHours - (stats.dutyBreakdown.chu_nhiem || 0);
      ws.getCell(r, rightStart + 3).value = stats.totalHours;
      ws.getCell(r, rightStart + 4).value = stats.standardHours;
      ws.getCell(r, rightStart + 5).value = stats.convertedStandardHours;
      ws.getCell(r, rightStart + 6).value = stats.excess;
      ws.getCell(r, rightStart + 7).value = `${stats.excessPct}%`;
      ws.getCell(r, rightStart + 8).value = teacher.note || '';
    } else {
      ws.getCell(r, rightStart + 2).value = stats.totalHours;
      ws.getCell(r, rightStart + 3).value = teacher.note || '';
    }

    for (let c = 1; c < rightStart + rightHeaders.length; c++) {
      const cell = ws.getCell(r, c);
      cell.border = thinBorder;
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      cell.font = { name: FONT_NAME, size: 9.5, bold: true };
      if (c >= 4) cell.alignment = { horizontal: 'center', vertical: 'middle' };
    }

    // Merge STT & Teacher name across teacher's block
    ws.mergeCells(startR, 1, r, 1);
    ws.getCell(startR, 1).value = idx + 1;
    ws.getCell(startR, 1).alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getCell(startR, 1).font = { name: FONT_NAME, size: 10, bold: true };

    ws.mergeCells(startR, 2, r, 2);
    ws.getCell(startR, 2).value = isCoHuu ? teacher.name.toUpperCase() : teacher.name;
    ws.getCell(startR, 2).alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
    ws.getCell(startR, 2).font = { name: FONT_NAME, size: 10, bold: true };

    r++;
  });

  // Holiday vertical merge
  for (const h of data.calendar.holidays || []) {
    if (h.startWeek <= weekCount && r - 1 >= 11) {
      const c1 = tlStartCol + h.startWeek - 1;
      const c2 = tlStartCol + Math.min(h.endWeek, weekCount) - 1;
      ws.mergeCells(11, c1, r - 1, c2);
      const hCell = ws.getCell(11, c1);
      hCell.value = h.label;
      hCell.font = { name: FONT_NAME, size: 14, bold: true, color: { argb: 'FF9A3412' } };
      hCell.alignment = { horizontal: 'center', vertical: 'middle', textRotation: 90 };
      hCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFCC99' } };
    }
  }

  appendSignatures(ws, r, data, batch.submittedDate, rightStart + rightHeaders.length - 1);
}

export async function buildFullWorkbookBuffer(data) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'KHGV Khoa CNTT';
  wb.created = new Date();

  buildTienDoLopSheet(wb, data);
  for (const batch of data.batches) {
    buildBatchSheet(wb, data, batch);
  }

  return wb.xlsx.writeBuffer();
}

export async function exportFullWorkbook(data) {
  const buffer = await buildFullWorkbookBuffer(data);
  const safeYear = (data.meta.academicYear || '2026-2027').replace(/\s+/g, '');
  downloadBuffer(buffer, `KHGV_${data.meta.semester}_${safeYear}_KHOA_CNTT.xlsx`);
}

export async function exportSingleBatch(data, batch) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'KHGV Khoa CNTT';
  wb.created = new Date();

  buildBatchSheet(wb, data, batch);

  const buffer = await wb.xlsx.writeBuffer();
  const safeName = batch.name.replace(/[^\w\u00C0-\u1EF9-]+/g, '_');
  downloadBuffer(buffer, `${safeName}_${data.meta.semester}.xlsx`);
}

export async function exportTienDoLopOnly(data) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'KHGV Khoa CNTT';
  wb.created = new Date();
  buildTienDoLopSheet(wb, data);
  const buffer = await wb.xlsx.writeBuffer();
  downloadBuffer(buffer, `TIEN_DO_LOP_${data.meta.semester}_Tuan${data.meta.currentWeek}.xlsx`);
}

/**
 * Export clean 2-sheet Weekly Progress Report for the Dean & Principal:
 *  - Sheet 1: TONG HOP THEO GV (who finished, hours taught / total / remaining / %, color-coded status)
 *  - Sheet 2: CHI TIET TUNG MON (course-by-course progress breakdown)
 */
export async function exportDeanReportExcel(data) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'KHGV Khoa CNTT';
  wb.created = new Date();

  const cw = data.meta.currentWeek || 1;
  const { weeks } = buildWeeks(data.calendar);
  const weekInfo = weeks.find((w) => w.weekNum === cw) || weeks[0];
  const weekDateRange = weekInfo
    ? `(${formatFullDate(weekInfo.start)} – ${formatFullDate(weekInfo.end)})`
    : '';

  const teacherMap = Object.fromEntries(data.teachers.map((t) => [t.id, t]));
  const courses = data.assignments
    .filter((a) => a.activeInProgress && a.status !== 'transfer')
    .map((a) => {
      const teacher = teacherMap[a.teacherId] || { id: a.teacherId, name: a.teacherId, type: 'hop_dong' };
      const prog = computeAssignmentProgress(a, cw, data.calendar);
      return { assignment: a, teacher, prog };
    });

  // Aggregate by teacher
  const byTeacher = new Map();
  for (const item of courses) {
    const tid = item.teacher.id;
    if (!byTeacher.has(tid)) {
      byTeacher.set(tid, {
        teacher: item.teacher,
        courses: [],
        totalHours: 0,
        taughtHours: 0,
        completedCount: 0,
        unscheduledCount: 0,
      });
    }
    const g = byTeacher.get(tid);
    g.courses.push(item);
    g.totalHours += item.prog.totalHours;
    g.taughtHours += item.prog.taughtHours;
    if (item.prog.state === 'completed') g.completedCount++;
    if (item.prog.state === 'unscheduled') g.unscheduledCount++;
  }

  const teacherList = [...byTeacher.values()]
    .map((g) => {
      const totalHours = Math.round(g.totalHours * 10) / 10;
      const taughtHours = Math.round(g.taughtHours * 10) / 10;
      const remainingHours = Math.max(0, Math.round((totalHours - taughtHours) * 10) / 10);
      const percent = totalHours > 0 ? Math.min(100, Math.round((taughtHours / totalHours) * 100)) : 0;
      let state = 'upcoming';
      if (g.courses.length > 0 && g.completedCount === g.courses.length) state = 'completed';
      else if (g.unscheduledCount > 0 && taughtHours === 0) state = 'unscheduled';
      else if (taughtHours > 0) state = 'in_progress';
      return { ...g, totalHours, taughtHours, remainingHours, percent, state };
    })
    .sort((a, b) => {
      if (a.teacher.type !== b.teacher.type) return a.teacher.type === 'co_huu' ? -1 : 1;
      if (b.percent !== a.percent) return b.percent - a.percent;
      return a.teacher.name.localeCompare(b.teacher.name, 'vi');
    });

  const STATE_STYLE = {
    completed: { label: 'Hoàn thành 100%', fill: 'FFD1FAE5', font: 'FF065F46' },
    in_progress: { label: 'Đang giảng dạy', fill: 'FFE0F2FE', font: 'FF075985' },
    unscheduled: { label: 'Chưa lên lịch', fill: 'FFFFE4E6', font: 'FF9F1239', dashed: true },
    upcoming: { label: 'Chưa tới tuần', fill: 'FFF1F5F9', font: 'FF475569' },
  };

  // --- SHEET 1: CHI TIET TUNG MON (first sheet as requested) ---
  const ws2 = wb.addWorksheet('CHI TIET TUNG MON', {
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });
  ws2.columns = [
    { width: 6 },  // STT
    { width: 24 }, // GV
    { width: 12 }, // Lop
    { width: 7 },  // Nhom
    { width: 28 }, // Mon
    { width: 8 },  // Phong
    { width: 11 }, // Buoi
    { width: 13 }, // Khung tuan
    { width: 11 }, // Da day
    { width: 11 }, // Tong
    { width: 11 }, // Con lai
    { width: 10 }, // %
    { width: 17 }, // Trang thai
    { width: 22 }, // Ghi chu
  ];

  ws2.mergeCells(1, 1, 1, 6);
  ws2.getCell(1, 1).value = data.meta.schoolName;
  ws2.getCell(1, 1).font = { name: FONT_NAME, size: 11, bold: true };
  ws2.mergeCells(2, 1, 2, 6);
  ws2.getCell(2, 1).value = data.meta.facultyName;
  ws2.getCell(2, 1).font = { name: FONT_NAME, size: 11, bold: true };

  ws2.mergeCells(3, 1, 3, 14);
  ws2.getCell(3, 1).value = `CHI TIẾT TIẾN ĐỘ TỪNG MÔN HỌC — TUẦN ${cw}`;
  ws2.getCell(3, 1).font = { name: FONT_NAME, size: 14, bold: true };
  ws2.getCell(3, 1).alignment = { horizontal: 'center', vertical: 'middle' };

  ws2.mergeCells(4, 1, 4, 14);
  ws2.getCell(4, 1).value = `${data.meta.semesterLabel} — NĂM HỌC ${data.meta.academicYear} ${weekDateRange}`;
  ws2.getCell(4, 1).font = { name: FONT_NAME, size: 11, italic: true };
  ws2.getCell(4, 1).alignment = { horizontal: 'center', vertical: 'middle' };

  const h2 = [
    'STT',
    'GIÁO VIÊN',
    'LỚP',
    'NHÓM',
    'MÔN HỌC / MÔ ĐUN',
    'PHÒNG',
    'BUỔI',
    'KHUNG TUẦN',
    'ĐÃ DẠY',
    'TỔNG TIẾT',
    'CÒN LẠI',
    'TIẾN ĐỘ %',
    'TRẠNG THÁI',
    'GHI CHÚ',
  ];
  h2.forEach((label, i) => {
    const cell = ws2.getCell(6, i + 1);
    cell.value = label;
    cell.font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = thinBorder;
  });
  ws2.getRow(6).height = 24;

  let r2 = 7;
  let seq = 1;
  let sum2Taught = 0;
  let sum2Total = 0;
  let sum2Rem = 0;
  for (const tr of teacherList) {
    for (const { assignment: a, prog } of tr.courses) {
      sum2Taught += prog.taughtHours;
      sum2Total += prog.totalHours;
      sum2Rem += prog.remainingHours;
      const st = STATE_STYLE[prog.state] || STATE_STYLE.in_progress;
      const weekOffset = Number(data.calendar?.weekNumberOffset) || 0;
      const rangeStr = (a.segments || [])
        .map((s) => `T${Number(s.startWeek) + weekOffset}→T${Number(s.endWeek) + weekOffset}`)
        .join(', ');
      const vals = [
        seq++,
        tr.teacher.name,
        a.className,
        a.group,
        a.subject,
        a.room || '',
        a.scheduleSlot || '',
        rangeStr,
        prog.taughtHours,
        prog.totalHours,
        prog.remainingHours,
        `${prog.percent}%`,
        st.label,
        a.changeNote || '',
      ];
      vals.forEach((v, i) => {
        const cell = ws2.getCell(r2, i + 1);
        cell.value = v;
        cell.font = {
          name: FONT_NAME,
          size: 9.5,
          bold: i === 11 || i === 12,
          color: i === 12 ? { argb: st.font } : { argb: 'FF0F172A' },
        };
        cell.alignment = {
          horizontal: i === 1 || i === 4 || i === 13 ? 'left' : 'center',
          vertical: 'middle',
        };
        cell.border = thinBorder;
        if (i === 4 || i === 11 || i === 12) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: st.fill } };
          if (st.dashed && (i === 4 || i === 12)) {
            cell.border = {
              top: { style: 'dashed', color: { argb: 'FFE11D48' } },
              left: { style: 'dashed', color: { argb: 'FFE11D48' } },
              bottom: { style: 'dashed', color: { argb: 'FFE11D48' } },
              right: { style: 'dashed', color: { argb: 'FFE11D48' } },
            };
          }
        }
      });
      ws2.getRow(r2).height = 20;
      r2++;
    }
  }

  const pct2 = sum2Total > 0 ? Math.round((sum2Taught / sum2Total) * 100) : 0;
  ws2.mergeCells(r2, 1, r2, 8);
  ws2.getCell(r2, 1).value = `TỔNG CỘNG (${seq - 1} MÔN / NHÓM):`;
  ws2.getCell(r2, 9).value = Math.round(sum2Taught * 10) / 10;
  ws2.getCell(r2, 10).value = Math.round(sum2Total * 10) / 10;
  ws2.getCell(r2, 11).value = Math.round(sum2Rem * 10) / 10;
  ws2.getCell(r2, 12).value = `${pct2}%`;
  ws2.getCell(r2, 13).value = `Tuần ${cw}`;
  for (let c = 1; c <= 14; c++) {
    const cell = ws2.getCell(r2, c);
    cell.font = { name: FONT_NAME, size: 10, bold: true };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
    cell.alignment = { horizontal: c === 1 ? 'right' : 'center', vertical: 'middle' };
    cell.border = thinBorder;
  }
  ws2.getRow(r2).height = 24;
  appendSignatures(ws2, r2 + 1, data, `${data.meta.location}, ngày ... tháng ... năm ...`, 14);

  // --- SHEET 2: TONG HOP THEO GV ---
  const ws1 = wb.addWorksheet('TONG HOP THEO GV', {
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });

  ws1.columns = [
    { width: 6 },  // STT
    { width: 26 }, // GV
    { width: 13 }, // Loai
    { width: 12 }, // Mon xong/Tong
    { width: 13 }, // Da day
    { width: 13 }, // Tong tiet
    { width: 13 }, // Con lai
    { width: 12 }, // %
    { width: 18 }, // Trang thai
    { width: 26 }, // Ghi chu
  ];

  ws1.mergeCells(1, 1, 1, 5);
  ws1.getCell(1, 1).value = data.meta.schoolName;
  ws1.getCell(1, 1).font = { name: FONT_NAME, size: 11, bold: true };
  ws1.mergeCells(2, 1, 2, 5);
  ws1.getCell(2, 1).value = data.meta.facultyName;
  ws1.getCell(2, 1).font = { name: FONT_NAME, size: 11, bold: true };

  ws1.mergeCells(3, 1, 3, 10);
  ws1.getCell(3, 1).value = `BÁO CÁO TIẾN ĐỘ GIẢNG DẠY THEO GIÁO VIÊN — TUẦN ${cw}`;
  ws1.getCell(3, 1).font = { name: FONT_NAME, size: 14, bold: true };
  ws1.getCell(3, 1).alignment = { horizontal: 'center', vertical: 'middle' };

  ws1.mergeCells(4, 1, 4, 10);
  ws1.getCell(4, 1).value = `${data.meta.semesterLabel} — NĂM HỌC ${data.meta.academicYear} ${weekDateRange}`;
  ws1.getCell(4, 1).font = { name: FONT_NAME, size: 11, italic: true };
  ws1.getCell(4, 1).alignment = { horizontal: 'center', vertical: 'middle' };

  const h1 = [
    'STT',
    'HỌ VÀ TÊN GIÁO VIÊN',
    'LOẠI GV',
    'MÔN XONG / TỔNG',
    'ĐÃ DẠY (TIẾT)',
    'TỔNG KẾ HOẠCH',
    'CÒN LẠI (TIẾT)',
    'TIẾN ĐỘ (%)',
    'TRẠNG THÁI',
    'GHI CHÚ',
  ];
  h1.forEach((label, i) => {
    const cell = ws1.getCell(6, i + 1);
    cell.value = label;
    cell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = thinBorder;
  });
  ws1.getRow(6).height = 26;

  let r1 = 7;
  let sumTaught = 0;
  let sumTotal = 0;
  let sumRem = 0;

  teacherList.forEach((tr, idx) => {
    sumTaught += tr.taughtHours;
    sumTotal += tr.totalHours;
    sumRem += tr.remainingHours;
    const st = STATE_STYLE[tr.state] || STATE_STYLE.in_progress;
    const note = tr.unscheduledCount > 0 ? `Có ${tr.unscheduledCount} môn chưa lên lịch` : tr.teacher.note || '';

    const vals = [
      idx + 1,
      tr.teacher.name,
      tr.teacher.type === 'co_huu' ? 'Cơ hữu' : 'Hợp đồng',
      `${tr.completedCount} / ${tr.courses.length}`,
      tr.taughtHours,
      tr.totalHours,
      tr.remainingHours,
      `${tr.percent}%`,
      st.label,
      note,
    ];

    vals.forEach((v, i) => {
      const cell = ws1.getCell(r1, i + 1);
      cell.value = v;
      cell.font = {
        name: FONT_NAME,
        size: 10,
        bold: i === 1 || i === 7 || i === 8,
        color: i === 8 ? { argb: st.font } : { argb: 'FF0F172A' },
      };
      cell.alignment = {
        horizontal: i === 1 || i === 9 ? 'left' : 'center',
        vertical: 'middle',
      };
      cell.border = thinBorder;
      if (i === 7 || i === 8) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: st.fill } };
        if (st.dashed && i === 8) {
          cell.border = {
            top: { style: 'dashed', color: { argb: 'FFE11D48' } },
            left: { style: 'dashed', color: { argb: 'FFE11D48' } },
            bottom: { style: 'dashed', color: { argb: 'FFE11D48' } },
            right: { style: 'dashed', color: { argb: 'FFE11D48' } },
          };
        }
      }
    });
    ws1.getRow(r1).height = 22;
    r1++;
  });

  // Grand total row
  const overallPct = sumTotal > 0 ? Math.round((sumTaught / sumTotal) * 100) : 0;
  ws1.mergeCells(r1, 1, r1, 4);
  ws1.getCell(r1, 1).value = `TỔNG TOÀN KHOA (${teacherList.length} GIÁO VIÊN):`;
  ws1.getCell(r1, 5).value = Math.round(sumTaught * 10) / 10;
  ws1.getCell(r1, 6).value = Math.round(sumTotal * 10) / 10;
  ws1.getCell(r1, 7).value = Math.round(sumRem * 10) / 10;
  ws1.getCell(r1, 8).value = `${overallPct}%`;
  ws1.getCell(r1, 9).value = `Tuần ${cw}`;
  for (let c = 1; c <= 10; c++) {
    const cell = ws1.getCell(r1, c);
    cell.font = { name: FONT_NAME, size: 10.5, bold: true };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
    cell.alignment = { horizontal: c === 1 ? 'right' : 'center', vertical: 'middle' };
    cell.border = thinBorder;
  }
  ws1.getRow(r1).height = 24;
  appendSignatures(ws1, r1 + 1, data, `${data.meta.location}, ngày ... tháng ... năm ...`, 10);

  const buffer = await wb.xlsx.writeBuffer();
  const safeYear = (data.meta.academicYear || '2026-2027').replace(/\s+/g, '');
  downloadBuffer(buffer, `BAO_CAO_TIEN_DO_TRUONG_KHOA_${data.meta.semester}_${safeYear}_Tuan${cw}.xlsx`);
}
