/**
 * Calendar & Schedule utilities for KHGV (HK1 / HK2 flexible weeks + conflict checker)
 */

export function parseISODate(iso) {
  if (!iso) return new Date(2026, 8, 7);
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(date, days) {
  const d = new Date(date.getTime());
  d.setDate(d.getDate() + days);
  return d;
}

export function formatShortDate(date) {
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${d}/${m}`;
}

export function formatFullDate(date) {
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${d}/${m}/${date.getFullYear()}`;
}

export function toISODate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Generates array of weeks and month header groups from calendar config
 */
export function buildWeeks(calendar, maxWeeksOverride = null) {
  const start = parseISODate(calendar?.startDate || '2026-09-07');
  const total = maxWeeksOverride || calendar?.totalWeeks || 26;
  const weekOffset = Number(calendar?.weekNumberOffset) || 0;
  const endOffset = calendar?.weekEndOffsetDays != null ? Number(calendar.weekEndOffsetDays) : 5;
  const holidays = calendar?.holidays || [];
  const dayOffs = calendar?.dayOffs || [];

  const weeks = [];
  for (let i = 0; i < total; i++) {
    const weekNum = i + 1;
    const displayWeek = weekNum + weekOffset;
    const mon = addDays(start, i * 7);
    const sat = addDays(mon, endOffset);
    const holiday = holidays.find((h) => weekNum >= h.startWeek && weekNum <= h.endWeek) || null;
    const weekDayOffs = dayOffs.filter((d) => Number(d.week) === weekNum);
    weeks.push({
      weekNum,
      displayWeek,
      start: mon,
      end: sat,
      startDay: mon.getDate(),
      endDay: sat.getDate(),
      month: mon.getMonth() + 1,
      year: mon.getFullYear(),
      holiday,
      weekDayOffs,
      isHolidayStart: holiday ? holiday.startWeek === weekNum : false,
      holidaySpan: holiday ? Math.min(holiday.endWeek, total) - holiday.startWeek + 1 : 0,
    });
  }

  // Group consecutive weeks by (month, year)
  const monthGroups = [];
  for (const w of weeks) {
    const prev = monthGroups[monthGroups.length - 1];
    if (prev && prev.month === w.month && prev.year === w.year) {
      prev.span += 1;
    } else {
      monthGroups.push({
        month: w.month,
        year: w.year,
        label: w.month === 1 ? `1/${w.year}` : `${w.month}`,
        span: 1,
      });
    }
  }

  return { weeks, monthGroups };
}

/**
 * Parse schedule slot strings like "SC2,3,4", "S5,6", "C7;SC7", "SC56", "S2,3"
 * into atomic Set of strings like "S2", "C2", "S3", "C3"
 */
export function parseScheduleSlots(slotStr) {
  const result = new Set();
  if (!slotStr || typeof slotStr !== 'string') return result;
  const clean = slotStr.trim().toUpperCase();
  if (!clean || clean === 'VH') return result;

  const parts = clean.split(/[;+]/).map((s) => s.trim()).filter(Boolean);
  for (const part of parts) {
    const regex = /(SC|S|C)\s*([2-7](?:\s*[,\s]\s*[2-7])*|[2-7]+)/g;
    let match;
    while ((match = regex.exec(part)) !== null) {
      const sess = match[1];
      const daysRaw = match[2];
      const days = daysRaw.match(/[2-7]/g) || [];
      for (const day of days) {
        if (sess === 'SC') {
          result.add(`S${day}`);
          result.add(`C${day}`);
        } else {
          result.add(`${sess}${day}`);
        }
      }
    }
  }
  return result;
}

/**
 * Derive hours per week from a slot string (each session S or C = 4 periods/hours)
 * e.g. "S4" -> 4, "SC4" -> 8, "S2,3,4" -> 12, "SC2,3" -> 16, "SC2,3,4" -> 24
 */
export function getHoursFromSlot(slotStr) {
  const count = parseScheduleSlots(slotStr).size;
  return count > 0 ? count * 4 : 0;
}

/**
 * Format a single segment's slot string cleanly:
 * - If S and C cover the EXACT same days: "SC2,3", "SC4,5", "SC5,6,7"
 * - If only S or only C: "S5,6,7", "C2,3,6,7"
 * - If S and C differ: compact 2-group "S5,6; C5,7" (max 1 semicolon; never 3 pieces like SC5+S6+C7)
 */
export function formatSingleSlot(slotStr) {
  if (!slotStr || typeof slotStr !== 'string') return '';
  const slots = parseScheduleSlots(slotStr);
  if (slots.size === 0) return slotStr.trim();
  const sDays = '234567'.split('').filter((d) => slots.has(`S${d}`));
  const cDays = '234567'.split('').filter((d) => slots.has(`C${d}`));
  if (sDays.length > 0 && cDays.length > 0 && sDays.join(',') === cDays.join(',')) {
    return `SC${sDays.join(',')}`;
  }
  const parts = [];
  if (sDays.length > 0) parts.push(`S${sDays.join(',')}`);
  if (cDays.length > 0) parts.push(`C${cDays.join(',')}`);
  return parts.join('; ');
}

/**
 * Format an assignment's schedule slot for human-readable display (Web App & Excel "TIẾN ĐỘ ĐT").
 * - Single-stage (or multi-segment across holiday with identical slot & hoursPerWeek): "SC6,7 + C3,5"
 * - Multi-stage with different slots or rhythms:
 *     "T30-37: S5,6\n→ T39: C5"
 */
export function formatAssignmentSlotDisplay(assignment, weekOffset = 0) {
  if (!assignment) return '';
  const normalSegs = (assignment.segments || []).filter((s) => !s.isTransfer);
  if (normalSegs.length === 0) {
    return formatSingleSlot(assignment.scheduleSlot || '');
  }
  const segInfos = normalSegs.map((s) => {
    const sw = Number(s.startWeek) + Number(weekOffset || 0);
    const ew = Number(s.endWeek) + Number(weekOffset || 0);
    const wTag = sw === ew ? `T${sw}` : `T${sw}-${ew}`;
    const slotText = formatSingleSlot(s.slot || assignment.scheduleSlot || '');
    return { wTag, slotText, hpw: Number(s.hoursPerWeek) || 0 };
  });

  const firstSlot = segInfos[0].slotText;
  const firstHpw = segInfos[0].hpw;
  const allSame = segInfos.every((x) => x.slotText === firstSlot && x.hpw === firstHpw);
  if (allSame || segInfos.length === 1) {
    return firstSlot || formatSingleSlot(assignment.scheduleSlot || '');
  }
  return segInfos.map((x) => x.slotText).join(' → ');
}

/**
 * Split scheduleSlot string by ';' per segment (e.g. "C7;SC7" -> ["C7", "SC7"])
 * Falls back to the full slot if only 1 part is specified.
 */
export function getSlotForSegment(assignment, segIndex) {
  const seg = assignment.segments?.[segIndex];
  if (seg?.slot && seg.slot.trim()) return seg.slot.trim();
  const raw = (assignment.scheduleSlot || '').trim();
  if (!raw) return '';
  const parts = raw.split(';').map((s) => s.trim()).filter(Boolean);
  if (parts.length > 1 && segIndex < parts.length) {
    return parts[segIndex];
  }
  return parts[0] || raw;
}

/**
 * School's exact smart rounding formula for week count:
 * - rem === 0 -> exact division
 * - rem >= 4 (at least 1 full 4-period session) OR (hpw <= 4 && rem >= 3) -> ceil (round up 1 week)
 * - rem is 1..3 (< 4 and < 75% of hpw) -> floor (1t merges into 5t last session; 2-3t spills into next week)
 */
export function smartWeekCount(hours, hoursPerWeek) {
  const h = Math.max(0, Number(hours) || 0);
  const hpw = Math.max(1, Number(hoursPerWeek) || 4);
  if (h <= 0) return 1;
  const floorW = Math.floor(h / hpw);
  const rem = h - floorW * hpw;
  if (floorW === 0) return 1;
  if (rem === 0) return floorW;
  if (rem >= 4 || (hpw <= 4 && rem >= 3)) {
    return Math.ceil(h / hpw);
  }
  return floorW;
}

/**
 * Check if a week falls inside any configured holiday (e.g., Tết Âm lịch)
 */
export function isHolidayWeek(weekNum, calendar) {
  const holidays = calendar?.holidays || [];
  return holidays.some((h) => weekNum >= h.startWeek && weekNum <= h.endWeek);
}

/**
 * Expand (startWeek, weeksCount, hpw, slot) into 1 or more segments automatically skipping holiday weeks!
 */
export function expandSegmentAvoidingHolidays(startWeek, weeksCount, hpw, calendar, slot = '', room = '') {
  let w = Math.max(1, Number(startWeek) || 1);
  let remaining = Math.max(1, Number(weeksCount) || 1);
  const teachingWeeks = [];
  const safetyLimit = 60;
  let guard = 0;

  while (remaining > 0 && guard < safetyLimit) {
    if (!isHolidayWeek(w, calendar)) {
      teachingWeeks.push(w);
      remaining--;
    }
    w++;
    guard++;
  }

  // Group consecutive week numbers into contiguous segments
  const groups = [];
  for (const wk of teachingWeeks) {
    const prev = groups[groups.length - 1];
    if (prev && wk === prev.endWeek + 1) {
      prev.endWeek = wk;
      prev.weeks += 1;
    } else {
      groups.push({ startWeek: wk, endWeek: wk, weeks: 1 });
    }
  }

  return groups.map((g) => ({
    startWeek: g.startWeek,
    endWeek: g.endWeek,
    weeks: g.weeks,
    hoursPerWeek: hpw,
    label: buildSegmentLabel(g.weeks, hpw),
    ...(slot ? { slot } : {}),
    ...(room ? { room } : {}),
  }));
}

/**
 * Build continuous mid-week handoff segments for N co-teaching teachers (1, 2, 3, 4...)
 * so uneven hour splits (e.g. 18G + 20G + 15G = 53G) snap cleanly end-to-end inside handoff weeks
 * WITHOUT adding any phantom extra week or leftover session!
 * Supports different schedule slots / hoursPerWeek per teacher, and automatically skips holidays.
 */
export function buildMultiHandoffSegments(entries, startWeek, fallbackHpw, calendar) {
  const allocTeacher = (targetHours, startW, startFrac, hpw, slot) => {
    let rem = Math.max(0, Number(targetHours) || 0);
    let w = Math.max(1, Number(startW) || 1);
    let curStartFrac = Math.max(0, Math.min(0.99, Number(startFrac) || 0));
    const slices = [];
    let guard = 0;

    while (rem > 0.001 && guard < 60) {
      if (isHolidayWeek(w, calendar)) {
        w++;
        curStartFrac = 0;
        guard++;
        continue;
      }
      const availFrac = 1 - curStartFrac;
      const weekCap = Math.round(availFrac * hpw * 100) / 100;
      const take = Math.min(rem, weekCap);
      const fracUsed = take / hpw;
      const endFrac = Math.min(1, Math.round((curStartFrac + fracUsed) * 1000) / 1000);

      slices.push({
        week: w,
        startFrac: Math.round(curStartFrac * 1000) / 1000,
        endFrac,
        hours: Math.round(take * 100) / 100,
      });

      rem = Math.round((rem - take) * 100) / 100;
      if (endFrac >= 0.999) {
        w++;
        curStartFrac = 0;
      } else {
        curStartFrac = endFrac;
        break;
      }
      guard++;
    }

    const segs = [];
    for (const sl of slices) {
      const prev = segs[segs.length - 1];
      if (prev && sl.week === prev.endWeek + 1 && prev.endFrac >= 0.999 && sl.startFrac <= 0.001) {
        prev.endWeek = sl.week;
        prev.endFrac = sl.endFrac;
        prev.weeks += 1;
        prev.exactHours = Math.round((prev.exactHours + sl.hours) * 100) / 100;
        prev.lastWeekHours = sl.hours;
      } else {
        segs.push({
          startWeek: sl.week,
          endWeek: sl.week,
          startFrac: sl.startFrac,
          endFrac: sl.endFrac,
          weeks: 1,
          hoursPerWeek: hpw,
          exactHours: sl.hours,
          firstWeekHours: sl.hours,
          lastWeekHours: sl.hours,
          ...(slot ? { slot } : {}),
        });
      }
    }

    for (const s of segs) {
      const isCleanFull = s.startFrac <= 0.001 && s.endFrac >= 0.999;
      if (isCleanFull && Math.abs(s.exactHours - s.weeks * hpw) < 0.01) {
        s.label = buildSegmentLabel(s.weeks, hpw);
      } else {
        const wSpan = s.startWeek === s.endWeek ? `T${s.startWeek}` : `T${s.startWeek}→T${s.endWeek}`;
        s.label = `${s.exactHours}G (${wSpan})`;
      }
    }

    const lastSlice = slices[slices.length - 1];
    const nextCursor =
      lastSlice && lastSlice.endFrac < 0.999
        ? { week: lastSlice.week, frac: lastSlice.endFrac, isHandoff: true }
        : { week: (lastSlice?.week || startW) + 1, frac: 0, isHandoff: false };

    return { segs, nextCursor };
  };

  const results = [];
  const handoffs = [];
  let cursor = { week: Math.max(1, Number(startWeek) || 1), frac: 0 };

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const hpw = getHoursFromSlot(entry.slot) || Number(fallbackHpw) || 8;
    const res = allocTeacher(entry.hours, cursor.week, cursor.frac, hpw, entry.slot);
    results.push(res.segs);

    if (i < entries.length - 1 && res.nextCursor.isHandoff) {
      const hw = res.nextCursor.week;
      const lastSegPrev = res.segs[res.segs.length - 1];
      if (lastSegPrev) lastSegPrev.handoffWeek = hw;
      handoffs.push({ fromIdx: i, toIdx: i + 1, week: hw, prevHours: lastSegPrev?.lastWeekHours || 0 });
    }
    // For the final teacher (no one following), snap the ending edge flush to the right edge of the last week cell
    if (i === entries.length - 1 && res.segs.length > 0) {
      res.segs[res.segs.length - 1].endFrac = 1;
    }
    cursor = res.nextCursor;
  }

  // Tag incoming handoff week & nextHours on receiving segments
  for (const h of handoffs) {
    const firstSegNext = results[h.toIdx]?.[0];
    if (firstSegNext) {
      firstSegNext.handoffWeek = h.week;
      h.nextHours = firstSegNext.firstWeekHours || 0;
    }
  }

  return { segmentsList: results, handoffs };
}

export function buildHandoffSplitSegments(hoursA, hoursB, startWeek, slotA, slotB, fallbackHpw, calendar) {
  const { segmentsList, handoffs } = buildMultiHandoffSegments(
    [
      { hours: hoursA, slot: slotA },
      { hours: hoursB, slot: slotB },
    ],
    startWeek,
    fallbackHpw,
    calendar
  );
  const h = handoffs[0] || null;
  return {
    segsA: segmentsList[0] || [],
    segsB: segmentsList[1] || [],
    handoffWeek: h ? h.week : null,
    handoffA: h ? h.prevHours : 0,
    handoffB: h ? h.nextHours : 0,
  };
}

/**
 * Smart multi-segment auto-splitter:
 * - If 1 segment: computes total weeks via smartWeekCount(totalHours, hpw) and splits around holidays!
 * - If 2+ segments: keeps earlier segments' weeks (auto-skipping holidays & deriving hpw from slot if set),
 *   then calculates remainingHours for the last segment using smartWeekCount and chains right after the previous segment!
 */
export function smartAutoSplitSegments(totalHours, segments, scheduleSlot, calendar) {
  const slotParts = (scheduleSlot || '')
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);

  if (!segments || segments.length === 0) {
    const firstSlot = slotParts[0] || '';
    const hpw = getHoursFromSlot(firstSlot) || 8;
    const wks = smartWeekCount(totalHours, hpw);
    return expandSegmentAvoidingHolidays(1, wks, hpw, calendar, firstSlot);
  }

  if (segments.length === 1) {
    const s0 = segments[0];
    const slot0 = s0.slot || slotParts[0] || '';
    const hpw = getHoursFromSlot(slot0) || Number(s0.hoursPerWeek) || 8;
    const wks = smartWeekCount(totalHours, hpw);
    return expandSegmentAvoidingHolidays(s0.startWeek || 1, wks, hpw, calendar, slot0, s0.room || '');
  }

  // Multi-segment (2+ chặng): preserve fixed earlier segments, auto-calculate the last segment from remaining hours!
  const result = [];
  let usedHours = 0;
  let nextStart = Number(segments[0].startWeek) || 1;

  for (let i = 0; i < segments.length - 1; i++) {
    const seg = segments[i];
    const segSlot = seg.slot || slotParts[i] || '';
    const hpw = Number(seg.hoursPerWeek) || getHoursFromSlot(segSlot) || 4;
    const wks = Math.max(1, Number(seg.weeks) || 1);
    const sw = i === 0 ? Math.max(1, Number(seg.startWeek) || 1) : Math.max(nextStart, Number(seg.startWeek) || nextStart);
    const expanded = expandSegmentAvoidingHolidays(sw, wks, hpw, calendar, segSlot, seg.room || '');
    result.push(...expanded);
    usedHours += wks * hpw;
    const lastExp = expanded[expanded.length - 1];
    nextStart = (lastExp?.endWeek || sw) + 1;
  }

  // Final segment absorbs remaining hours
  const lastIdx = segments.length - 1;
  const lastSeg = segments[lastIdx];
  const lastSlot = lastSeg.slot || slotParts[lastIdx] || slotParts[0] || '';
  const lastHpw = Number(lastSeg.hoursPerWeek) || getHoursFromSlot(lastSlot) || 8;
  const remainingHours = Math.max(0, totalHours - usedHours);
  const lastWks = remainingHours > 0 ? smartWeekCount(remainingHours, lastHpw) : 1;
  const expandedLast = expandSegmentAvoidingHolidays(nextStart, lastWks, lastHpw, calendar, lastSlot, lastSeg.room || '');
  result.push(...expandedLast);

  return result;
}

/**
 * Resolve the effective room for a specific segment (segment.room override -> assignment.room fallback)
 */
export function getRoomForSegment(assignment, segIndex = 0) {
  const seg = (assignment?.segments || [])[segIndex];
  if (seg && typeof seg.room === 'string' && seg.room.trim()) {
    return seg.room.trim();
  }
  return (assignment?.room || '').trim();
}

/**
 * Detect Room & Teacher schedule conflicts among active assignments — accurate per segment, per-segment slot, AND per-segment room!
 */
export function detectConflicts(assignments, teachers) {
  const active = assignments.filter((a) => a.activeInProgress && a.status !== 'transfer');
  const teacherMap = Object.fromEntries(teachers.map((t) => [t.id, t]));
  const conflicts = [];

  for (let i = 0; i < active.length; i++) {
    const a = active[i];
    const segsA = (a.segments || []).filter((s) => !s.isTransfer);
    if (segsA.length === 0) continue;

    for (let j = i + 1; j < active.length; j++) {
      const b = active[j];
      // Skip split teaching of exact same class + group + subject
      if (
        a.className === b.className &&
        Number(a.group) === Number(b.group) &&
        a.subject.trim().toLowerCase() === b.subject.trim().toLowerCase()
      ) {
        continue;
      }

      const segsB = (b.segments || []).filter((s) => !s.isTransfer);
      if (segsB.length === 0) continue;

      const overlapEntries = [];
      const roomOverlapsByKey = new Map();

      segsA.forEach((sa, idxA) => {
        const slotsA = parseScheduleSlots(getSlotForSegment(a, idxA));
        if (slotsA.size === 0) return;
        const roomA = getRoomForSegment(a, idxA);
        segsB.forEach((sb, idxB) => {
          const start = Math.max(sa.startWeek, sb.startWeek);
          const end = Math.min(sa.endWeek, sb.endWeek);
          if (start > end) return;
          const slotsB = parseScheduleSlots(getSlotForSegment(b, idxB));
          const common = [...slotsA].filter((s) => slotsB.has(s));
          if (common.length === 0) return;

          overlapEntries.push({ start, end, slots: common });

          const roomB = getRoomForSegment(b, idxB);
          if (
            roomA &&
            roomB &&
            roomA.toUpperCase() !== 'VH' &&
            roomA.toLowerCase() === roomB.toLowerCase()
          ) {
            const rKey = roomA.toLowerCase();
            if (!roomOverlapsByKey.has(rKey)) {
              roomOverlapsByKey.set(rKey, { roomDisplay: roomA, entries: [] });
            }
            roomOverlapsByKey.get(rKey).entries.push({ start, end, slots: common });
          }
        });
      });

      if (overlapEntries.length === 0) continue;

      const formatWeeks = (entries) =>
        entries
          .map((w) => (w.start === w.end ? `T${w.start}` : `T${w.start}-T${w.end}`))
          .join(', ');

      // 1. Room conflict (per-segment room aware!)
      for (const [rKey, info] of roomOverlapsByKey.entries()) {
        conflicts.push({
          id: `room-${a.id}-${b.id}-${rKey}`,
          kind: 'room',
          resource: `Phòng ${info.roomDisplay}`,
          slots: [...new Set(info.entries.flatMap((e) => e.slots))],
          weeks: formatWeeks(info.entries),
          a,
          b,
          teacherA: teacherMap[a.teacherId]?.name || a.teacherId,
          teacherB: teacherMap[b.teacherId]?.name || b.teacherId,
        });
      }

      // 2. Teacher conflict
      if (
        a.teacherId &&
        b.teacherId &&
        a.teacherId === b.teacherId &&
        a.teacherId !== 'khoa-van-hoa'
      ) {
        conflicts.push({
          id: `teacher-${a.id}-${b.id}`,
          kind: 'teacher',
          resource: teacherMap[a.teacherId]?.name || a.teacherId,
          slots: [...new Set(overlapEntries.flatMap((e) => e.slots))],
          weeks: formatWeeks(overlapEntries),
          a,
          b,
          teacherA: teacherMap[a.teacherId]?.name || a.teacherId,
          teacherB: teacherMap[b.teacherId]?.name || b.teacherId,
        });
      }
    }
  }

  return conflicts;
}

/**
 * Walk a multi-level teacher replacement chain (A -> B -> C -> D) via replacesAssignmentId / supersededByAssignmentId
 * (with safe fallback for legacy rows that only have supersededByBatchId).
 * Guarantees cycle-safety even if a teacher comes back later (A -> B -> A).
 */
export function getReplacementChain(assignment, allAssignments) {
  if (!assignment || !Array.isArray(allAssignments)) return [];
  const byId = Object.fromEntries(allAssignments.map((a) => [a.id, a]));

  const findPrev = (node) => {
    if (node.replacesAssignmentId && byId[node.replacesAssignmentId]) {
      return byId[node.replacesAssignmentId];
    }
    // Legacy fallback: find an archived row pointing supersededByBatchId === node.batchId with same class/group/subject
    return (
      allAssignments.find(
        (a) =>
          a.id !== node.id &&
          !a.activeInProgress &&
          a.supersededByAssignmentId === node.id
      ) ||
      allAssignments.find(
        (a) =>
          a.id !== node.id &&
          !a.activeInProgress &&
          !a.supersededByAssignmentId &&
          a.supersededByBatchId === node.batchId &&
          a.className === node.className &&
          Number(a.group) === Number(node.group) &&
          a.subject.trim().toLowerCase() === node.subject.trim().toLowerCase()
      ) ||
      null
    );
  };

  const findNext = (node) => {
    if (node.supersededByAssignmentId && byId[node.supersededByAssignmentId]) {
      return byId[node.supersededByAssignmentId];
    }
    return (
      allAssignments.find((a) => a.replacesAssignmentId === node.id) ||
      (node.supersededByBatchId
        ? allAssignments.find(
            (a) =>
              a.id !== node.id &&
              a.batchId === node.supersededByBatchId &&
              a.className === node.className &&
              Number(a.group) === Number(node.group) &&
              a.subject.trim().toLowerCase() === node.subject.trim().toLowerCase()
          )
        : null) ||
      null
    );
  };

  // Walk backwards to root with visited guard
  let root = assignment;
  const seenBack = new Set([root.id]);
  while (true) {
    const prev = findPrev(root);
    if (!prev || seenBack.has(prev.id)) break;
    seenBack.add(prev.id);
    root = prev;
  }

  // Walk forwards from root to build ordered chain [A, B, C, ...]
  const chain = [root];
  const seenFwd = new Set([root.id]);
  let cur = root;
  while (true) {
    const next = findNext(cur);
    if (!next || seenFwd.has(next.id)) break;
    seenFwd.add(next.id);
    chain.push(next);
    cur = next;
  }

  return chain;
}

/**
 * Compute teacher workload totals for a specific batch (or all active)
 */
export function computeTeacherWorkload(teacher, batchAssignments, batchDuties) {
  const teachingHours = batchAssignments.reduce(
    (sum, a) => sum + ((Number(a.theoryHours) || 0) + (Number(a.practiceHours) || 0)) * (Number(a.coefficient) || 1),
    0
  );
  const dutyHours = batchDuties.reduce((sum, d) => sum + (Number(d.hours) || 0), 0);
  const totalHours = Math.round((teachingHours + dutyHours) * 100) / 100;

  const dutyBreakdown = {
    chu_nhiem: 0,
    khac: 0,
    coi_thi: 0,
    chuc_vu: 0,
    thuc_tap_dn: 0,
    tap_su: 0,
  };
  for (const d of batchDuties) {
    const h = Number(d.hours) || 0;
    if (d.category in dutyBreakdown) {
      dutyBreakdown[d.category] += h;
    } else {
      dutyBreakdown.khac += h;
    }
  }

  const std = Number(teacher.standardHours) || 0;
  const convStd = Number(teacher.convertedStandardHours) || std;
  const excess = convStd > 0 ? Math.round((totalHours - convStd) * 100) / 100 : 0;
  const excessPct = std > 0 ? Math.round((excess / std) * 10000) / 100 : 0;

  return {
    teachingHours,
    dutyHours,
    dutyBreakdown,
    totalHours,
    standardHours: std,
    convertedStandardHours: convStd,
    excess,
    excessPct,
  };
}

/**
 * Format segment label automatically from weeks and hoursPerWeek
 */
export function buildSegmentLabel(weeks, hoursPerWeek) {
  const w = Number(weeks) || 0;
  const h = Number(hoursPerWeek) || 0;
  return `${w}T x ${h}G = ${w * h}G`;
}

/**
 * Find next non-holiday week strictly after `weekNum`
 */
export function getNextTeachingWeek(weekNum, calendar) {
  const holidays = calendar?.holidays || [];
  const maxW = (calendar?.totalWeeks || 26) + 2;
  let w = weekNum + 1;
  while (w <= maxW) {
    const isHol = holidays.some((h) => w >= h.startWeek && w <= h.endWeek);
    if (!isHol) return w;
    w++;
  }
  return weekNum + 1;
}

/**
 * Convert a calendar date ("YYYY-MM-DD") to { week, day (2..7) } relative to calendar.startDate
 */
export function dateToWeekAndDay(isoDate, calendar) {
  const start = parseISODate(calendar?.startDate || '2026-09-07');
  const target = parseISODate(isoDate);
  const diffDays = Math.round((target.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  const week = Math.max(1, Math.floor(diffDays / 7) + 1);
  const jsDay = target.getDay(); // 0=Sun, 1=Mon..6=Sat
  const day = jsDay === 0 ? 7 : jsDay + 1; // 2=Mon..7=Sat
  return { week, day };
}

/**
 * Expand a single day-off ({ week, day, session: 'S'|'C'|'SC' }) into atomic slots like ['S6', 'C6']
 */
export function expandDayOffSlots(dayOff) {
  const d = Number(dayOff.day) || 2;
  const sess = (dayOff.session || 'SC').toUpperCase();
  if (sess === 'SC') return [`S${d}`, `C${d}`];
  return [`${sess}${d}`];
}

/**
 * Compute all school-wide single-day holiday hits & per-course teacher absences for an assignment
 */
export function getCourseDisruptions(assignment, calendar) {
  const segs = (assignment?.segments || []).filter((s) => !s.isTransfer);
  const dayOffs = calendar?.dayOffs || [];
  const holidayHits = [];

  for (const dOff of dayOffs) {
    const w = Number(dOff.week);
    const offSlots = expandDayOffSlots(dOff);
    segs.forEach((seg, idx) => {
      if (w >= seg.startWeek && w <= seg.endWeek) {
        const segSlotSet = parseScheduleSlots(getSlotForSegment(assignment, idx));
        const hitSlots = offSlots.filter((s) => segSlotSet.has(s));
        if (hitSlots.length > 0) {
          holidayHits.push({
            id: dOff.id,
            week: w,
            label: dOff.label || 'Nghỉ lễ',
            slots: hitSlots,
            hours: hitSlots.length * 4,
          });
        }
      }
    });
  }

  const absences = assignment?.absences || [];
  const unmadeUpAbsences = absences.filter((a) => !a.madeUp);
  const madeUpAbsences = absences.filter((a) => a.madeUp);

  const holidayLostHours = holidayHits.reduce((s, h) => s + h.hours, 0);
  const unmadeUpHours = unmadeUpAbsences.reduce((s, a) => s + (Number(a.hours) || 4), 0);
  const totalMissedHours = holidayLostHours + unmadeUpHours;

  // Map by week for visual markers on the Gantt bar
  const markersByWeek = {};
  for (const h of holidayHits) {
    markersByWeek[h.week] = markersByWeek[h.week] || [];
    markersByWeek[h.week].push({
      kind: 'holiday',
      hours: h.hours,
      text: `Lễ "${h.label}" (${h.slots.join(',')}): -${h.hours}G`,
    });
  }
  for (const a of absences) {
    const w = Number(a.week);
    markersByWeek[w] = markersByWeek[w] || [];
    markersByWeek[w].push({
      kind: a.madeUp ? 'madeup' : 'absence',
      hours: Number(a.hours) || 4,
      text: a.madeUp
        ? `GV nghỉ ${a.slot} (-${a.hours}G) · Đã bù (${a.makeupNote || 'OK'})`
        : `GV nghỉ ${a.slot} (-${a.hours}G, chưa bù)${a.reason ? ` — ${a.reason}` : ''}`,
    });
  }

  return {
    holidayHits,
    absences,
    unmadeUpAbsences,
    madeUpAbsences,
    holidayLostHours,
    unmadeUpHours,
    totalMissedHours,
    markersByWeek,
  };
}

/**
 * Analyze remainder hours between official subject hours (LT + TH) and effective planned Gantt hours
 * (accounting for both school-wide single-day holidays & uncompensated teacher absences!):
 * - effectiveRem === 1 (and no missed sessions): "merge_last" -> Merge +1 period into final session (5 periods).
 * - effectiveRem >= 2: "next_week" -> Spillover session(s) in next teaching week(s) (endWeek + 1, skipping holidays)!
 */
export function getRemainderInfo(assignment, calendar) {
  const segs = (assignment?.segments || []).filter((s) => !s.isTransfer);
  if (!segs.length) return { kind: 'none', remainder: 0, disruptions: getCourseDisruptions(assignment, calendar) };

  const disruptions = getCourseDisruptions(assignment, calendar);
  const totalHours = (Number(assignment.theoryHours) || 0) + (Number(assignment.practiceHours) || 0);
  const plannedHours = segs.reduce(
    (sum, s) =>
      sum +
      (s.exactHours != null
        ? Number(s.exactHours) || 0
        : (Number(s.weeks) || 0) * (Number(s.hoursPerWeek) || 0)),
    0
  );
  const effectivePlanned = Math.round((plannedHours - disruptions.totalMissedHours) * 100) / 100;

  if (plannedHours <= 0 || totalHours <= effectivePlanned) {
    return {
      kind: 'none',
      remainder: 0,
      totalHours,
      plannedHours,
      missedHours: disruptions.totalMissedHours,
      disruptions,
    };
  }

  const remainder = Math.round((totalHours - effectivePlanned) * 100) / 100;
  const lastSeg = segs.reduce((acc, s) => (s.endWeek > acc.endWeek ? s : acc), segs[0]);
  const lastHpw = Number(lastSeg.hoursPerWeek) || 4;

  // Only merge +1 into 5-period final session if it's purely the 1-period remainder (no missed 4h sessions)
  if (remainder === 1 && disruptions.totalMissedHours === 0) {
    return {
      kind: 'merge_last',
      remainder: 1,
      totalHours,
      plannedHours,
      missedHours: 0,
      finalWeek: lastSeg.endWeek,
      disruptions,
      tooltip: `Lẻ 1 tiết (${totalHours}G vs ${plannedHours}G): Gộp buổi cuối thành 5 tiết, kết thúc ngay Tuần ${lastSeg.endWeek}.`,
    };
  }

  // If missed sessions caused spillover OR standard 2..3h remainder < lastHpw
  if (remainder < lastHpw || disruptions.totalMissedHours > 0) {
    const spilloverWeek = getNextTeachingWeek(lastSeg.endWeek, calendar);
    const reasonParts = [];
    if (totalHours > plannedHours) {
      reasonParts.push(`lẻ lịch ${totalHours - plannedHours}G`);
    }
    if (disruptions.holidayLostHours > 0) {
      reasonParts.push(`nghỉ lễ -${disruptions.holidayLostHours}G`);
    }
    if (disruptions.unmadeUpHours > 0) {
      reasonParts.push(`GV nghỉ chưa bù -${disruptions.unmadeUpHours}G`);
    }
    return {
      kind: 'next_week',
      remainder,
      totalHours,
      plannedHours,
      missedHours: disruptions.totalMissedHours,
      finalWeek: lastSeg.endWeek,
      spilloverWeek,
      disruptions,
      tooltip: `Cần dạy nốt +${remainder}G ở Tuần ${spilloverWeek} (${reasonParts.join(' + ')}).`,
    };
  }

  return {
    kind: 'underplanned',
    remainder,
    totalHours,
    plannedHours,
    missedHours: disruptions.totalMissedHours,
    finalWeek: lastSeg.endWeek,
    disruptions,
    tooltip: `Chênh lệch thiếu ${remainder} tiết (${totalHours}G vs ${plannedHours}G trên lịch tuần) — cần kiểm tra lại số tuần.`,
  };
}

/**
 * Infer required room type ('TH' | 'LT') for an assignment:
 * 1. Explicit `assignment.roomType` ('TH' | 'LT') takes highest priority.
 * 2. Otherwise inspect the suffix of `assignment.subject` (e.g. "... TH", "... (TH)", "... - LT", "... (LT)").
 *    Does NOT guess from theoryHours vs practiceHours (per faculty convention).
 * 3. Defaults to 'TH' if unspecified (IT lab subjects).
 */
export function getRequiredRoomType(assignment) {
  if (assignment?.roomType === 'TH' || assignment?.roomType === 'LT') {
    return assignment.roomType;
  }
  const subj = (assignment?.subject || '').trim();
  if (/(?:[\s\-_(]+|^)(LT)\)?\s*$/i.test(subj)) return 'LT';
  if (/(?:[\s\-_(]+|^)(TH)\)?\s*$/i.test(subj)) return 'TH';
  return 'TH';
}

/**
 * Derive default rooms list from existing assignments if `data.rooms` is not yet configured.
 */
export function getDefaultRoomsFromData(data) {
  if (Array.isArray(data?.rooms) && data.rooms.length > 0) {
    return data.rooms;
  }
  const seen = new Set();
  const list = [];
  for (const a of data?.assignments || []) {
    const r = (a.room || '').trim();
    if (!r || r.toUpperCase() === 'VH' || seen.has(r)) continue;
    seen.add(r);
    list.push({
      id: `room-${r.replace(/[^a-zA-Z0-9]+/g, '-')}`,
      name: r,
      type: 'TH',
      capacity: 30,
      note: '',
    });
  }
  return list.sort((a, b) => a.name.localeCompare(b.name, 'vi', { numeric: true }));
}

/**
 * Check if two assignments overlap in any (week, session-slot) across their segments.
 */
export function doAssignmentsTimeOverlap(a, b) {
  const segsA = (a.segments || []).filter((s) => !s.isTransfer);
  const segsB = (b.segments || []).filter((s) => !s.isTransfer);
  for (let i = 0; i < segsA.length; i++) {
    const slotsA = parseScheduleSlots(getSlotForSegment(a, i));
    if (slotsA.size === 0) continue;
    for (let j = 0; j < segsB.length; j++) {
      const start = Math.max(segsA[i].startWeek, segsB[j].startWeek);
      const end = Math.min(segsA[i].endWeek, segsB[j].endWeek);
      if (start > end) continue;
      const slotsB = parseScheduleSlots(getSlotForSegment(b, j));
      for (const sl of slotsA) {
        if (slotsB.has(sl)) return true;
      }
    }
  }
  return false;
}

/**
 * Smart conflict-free Room Auto-Assigner:
 * - Respects room type ('TH' vs 'LT') based on explicit roomType or subject suffix ('TH'/'LT')
 * - Keeps co-teaching siblings (same className + group + subject) in the SAME room
 * - Guarantees ZERO room conflicts across all segments & schedule slots
 * - Prefers rooms matching student capacity & teacher's existing preferred room (minimizing room-hopping)
 * - Uses Most-Constrained-First ordering (longest duration × most weekly sessions first)
 *
 * mode: 'empty_only' (only fill courses without room) | 'reassign_all' (re-pack all active courses)
 */
export function autoAssignRooms(assignments, rooms, { mode = 'empty_only' } = {}) {
  const validRooms = (rooms || []).filter((r) => r.name && r.name.trim());
  const active = assignments.filter(
    (a) => a.activeInProgress && a.status !== 'transfer' && a.roomType !== 'NONE'
  );

  // Group co-teaching siblings by (className, group, subject) so they always share 1 room
  const groupKeyOf = (a) =>
    `${a.className}||${Number(a.group)}||${a.subject.trim().toLowerCase()}`;

  // Track currently occupied reservations per roomName -> array of assignment objects
  const roomBookings = {};
  for (const r of validRooms) {
    roomBookings[r.name] = [];
  }

  // Track teacher's preferred room counts (to keep a teacher in the same room when possible)
  const teacherRoomCounts = {};
  const recordBooking = (roomName, asgn) => {
    if (!roomBookings[roomName]) roomBookings[roomName] = [];
    roomBookings[roomName].push(asgn);
    if (asgn.teacherId) {
      teacherRoomCounts[asgn.teacherId] = teacherRoomCounts[asgn.teacherId] || {};
      teacherRoomCounts[asgn.teacherId][roomName] =
        (teacherRoomCounts[asgn.teacherId][roomName] || 0) + 1;
    }
  };

  // Determine which assignments are locked (keep existing room) vs need assignment
  const lockedIds = new Set();
  const toAssign = [];

  for (const a of active) {
    const curRoom = (a.room || '').trim();
    const segRooms = (a.segments || [])
      .map((s) => (s.room || '').trim())
      .filter((r) => r && r.toUpperCase() !== 'VH');
    if (mode === 'empty_only' && ((curRoom && curRoom.toUpperCase() !== 'VH') || segRooms.length > 0)) {
      lockedIds.add(a.id);
      const distinctRooms = [...new Set([curRoom, ...segRooms].filter((r) => r && r.toUpperCase() !== 'VH'))];
      for (const rn of distinctRooms) {
        // Record only the segments that actually occupy this room
        const roomSegs = (a.segments || []).filter((s, idx) => getRoomForSegment(a, idx).toLowerCase() === rn.toLowerCase());
        recordBooking(rn, { ...a, segments: roomSegs.length ? roomSegs : a.segments });
      }
    } else {
      toAssign.push(a);
    }
  }

  // Group items to assign by co-teaching key
  const groupsMap = new Map();
  for (const a of toAssign) {
    const key = groupKeyOf(a);
    if (!groupsMap.has(key)) groupsMap.set(key, []);
    groupsMap.get(key).push(a);
  }

  // Sort groups Most-Constrained-First: (total segment weeks * slot count) descending
  const groups = [...groupsMap.values()].sort((gA, gB) => {
    const score = (grp) =>
      grp.reduce((acc, a) => {
        const wks = (a.segments || []).reduce((s, seg) => s + (Number(seg.weeks) || 0), 0);
        const slots = parseScheduleSlots(a.scheduleSlot).size || 1;
        return acc + wks * slots;
      }, 0);
    return score(gB) - score(gA);
  });

  const proposedMap = {}; // assignmentId -> { room, roomType, status: 'assigned'|'failed', reason }
  let assignedCount = 0;
  let failedCount = 0;

  for (const grp of groups) {
    const rep = grp[0];
    const reqType = getRequiredRoomType(rep);
    const maxStudents = Math.max(...grp.map((a) => Number(a.studentCount) || 0));

    // If a sibling in the same co-teaching group is already locked to a room, reuse that room!
    const existingSiblingRoom = active.find(
      (a) => lockedIds.has(a.id) && groupKeyOf(a) === groupKeyOf(rep)
    )?.room;

    if (existingSiblingRoom) {
      for (const a of grp) {
        recordBooking(existingSiblingRoom, a);
        proposedMap[a.id] = {
          room: existingSiblingRoom,
          roomType: reqType,
          status: 'assigned',
          reason: 'Cùng phòng với GV đồng giảng',
        };
        assignedCount++;
      }
      continue;
    }

    // Filter rooms matching required type ('TH' or 'LT', or 'BOTH')
    const typeMatched = validRooms.filter(
      (r) => r.type === reqType || r.type === 'BOTH'
    );

    // Filter conflict-free rooms across ALL assignments in this co-teaching group
    const freeRooms = typeMatched.filter((r) => {
      const bookings = roomBookings[r.name] || [];
      return grp.every((a) =>
        bookings.every((booked) => {
          if (groupKeyOf(booked) === groupKeyOf(a)) return true;
          return !doAssignmentsTimeOverlap(a, booked);
        })
      );
    });

    if (freeRooms.length === 0) {
      for (const a of grp) {
        proposedMap[a.id] = {
          room: '',
          roomType: reqType,
          status: 'failed',
          reason:
            typeMatched.length === 0
              ? `Chưa có phòng loại ${reqType} nào trong danh mục`
              : `Tất cả ${typeMatched.length} phòng ${reqType} đều kín lịch vào buổi ${a.scheduleSlot || 'này'}`,
        };
        failedCount++;
      }
      continue;
    }

    // Rank free rooms:
    // 1. Capacity fits (capacity === 0/unset OR capacity >= maxStudents)
    // 2. Teacher already teaches in this room (minimizes walking between labs)
    // 3. Tightest capacity fit (avoid putting 16-student group in 50-seat room if 25-seat room fits)
    // 4. Least loaded room (spread wear nicely)
    const primaryTeacherId = rep.teacherId;
    freeRooms.sort((rA, rB) => {
      const fitA = !rA.capacity || rA.capacity >= maxStudents ? 1 : 0;
      const fitB = !rB.capacity || rB.capacity >= maxStudents ? 1 : 0;
      if (fitB !== fitA) return fitB - fitA;

      const prefA = teacherRoomCounts[primaryTeacherId]?.[rA.name] || 0;
      const prefB = teacherRoomCounts[primaryTeacherId]?.[rB.name] || 0;
      if (prefB !== prefA) return prefB - prefA;

      const capA = rA.capacity || 999;
      const capB = rB.capacity || 999;
      if (capA !== capB) return capA - capB;

      return (roomBookings[rA.name]?.length || 0) - (roomBookings[rB.name]?.length || 0);
    });

    const chosen = freeRooms[0];
    const capWarn =
      chosen.capacity && maxStudents > chosen.capacity
        ? ` (sỉ số ${maxStudents} > sức chứa ${chosen.capacity})`
        : '';

    for (const a of grp) {
      recordBooking(chosen.name, a);
      proposedMap[a.id] = {
        room: chosen.name,
        roomType: reqType,
        status: 'assigned',
        reason: `Phòng ${chosen.type}${capWarn}`,
      };
      assignedCount++;
    }
  }

  return {
    proposedMap,
    assignedCount,
    failedCount,
    lockedCount: lockedIds.size,
  };
}

/**
 * Return 1-based calendar week number for a given JS Date (or null if outside semester range).
 */
export function getWeekNumForDate(date, calendar) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime()) || !calendar?.startDate) return null;
  const start = parseISODate(calendar.startDate);
  const localMid = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((localMid.getTime() - start.getTime()) / 86400000);
  if (diffDays < 0) return null;
  const wk = Math.floor(diffDays / 7) + 1;
  const maxW = Number(calendar.totalWeeks || 26);
  return wk >= 1 && wk <= maxW ? wk : null;
}

/**
 * If currentWeek equals today's real calendar week, returns today's ISO date ('YYYY-MM-DD')
 * so intra-week progress only counts teaching days <= today. Otherwise returns null (full week).
 */
export function getAutoAsOfDateForWeek(currentWeek, calendar, now = new Date()) {
  const cw = Number(currentWeek);
  if (!cw || cw <= 0) return null;
  const todayWk = getWeekNumForDate(now, calendar);
  if (todayWk === cw) {
    return toISODate(now);
  }
  return null;
}

/**
 * Compute fraction (0..1) of a course's teaching load in `weekNum` completed as of `asOfDateISO`.
 * Rule: inclusive by calendar day ("cứ vào ngày thì coi như xong": weekday <= asOfDayOfWeek).
 */
export function getWeekProgressFractionByDate(assignment, weekNum, calendar, asOfDateISO) {
  if (!asOfDateISO || !calendar?.startDate) return 1;
  const weekMonday = addDays(parseISODate(calendar.startDate), (weekNum - 1) * 7);
  const asOfDt = parseISODate(asOfDateISO);
  const diffFromMon = Math.round((asOfDt.getTime() - weekMonday.getTime()) / 86400000);
  if (diffFromMon < 0) return 0;
  if (diffFromMon >= 6) return 1; // Sunday or later -> entire Mon-Sat week finished

  const asOfDayOfWeek = diffFromMon + 2; // 2=Mon .. 7=Sat

  const segs = (assignment.segments || []).filter((s) => !s.isTransfer);
  const activeSeg =
    segs.find((s) => weekNum >= Number(s.startWeek) && weekNum <= Number(s.endWeek)) ||
    segs[segs.length - 1];
  const slotStr = activeSeg?.slot || assignment.scheduleSlot || '';
  const slotSet = parseScheduleSlots(slotStr);

  if (slotSet.size > 0) {
    const wkDayOffs = (calendar?.dayOffs || []).filter((d) => Number(d.week) === weekNum);
    const activeSlots = [...slotSet].filter((s) => {
      const sess = s[0];
      const day = Number(s.slice(1));
      if (day < 2 || day > 7) return false;
      return !wkDayOffs.some(
        (d) => Number(d.day) === day && (d.session === 'SC' || d.session === sess)
      );
    });
    const slotsToUse = activeSlots.length > 0 ? activeSlots : [...slotSet];
    const doneCount = slotsToUse.filter((s) => Number(s.slice(1)) <= asOfDayOfWeek).length;
    return slotsToUse.length > 0 ? doneCount / slotsToUse.length : 1;
  }

  // Fallback when no scheduleSlot is specified: linear Mon(2)..Sat(7)
  return Math.min(1, Math.max(0, (asOfDayOfWeek - 1) / 6));
}

/**
 * Lightweight end-date metadata for an assignment (no recursion into computeAssignmentProgress).
 */
function getAssignmentEndDateMeta(assignment, calendar) {
  if (!assignment || assignment.status === 'transfer' || assignment.status === 'unscheduled') {
    return null;
  }
  const segs = (assignment.segments || []).filter((s) => !s.isTransfer);
  if (!segs.length) return null;

  const remInfo = getRemainderInfo(assignment, calendar);
  let endWeek = Math.max(...segs.map((s) => Number(s.endWeek) || 0));

  const whMap = assignment.weeklyHours;
  if (whMap && typeof whMap === 'object' && Object.keys(whMap).length > 0) {
    const positiveWeeks = Object.entries(whMap)
      .filter(([, hrs]) => (Number(hrs) || 0) > 0)
      .map(([wk]) => Number(wk))
      .filter((wk) => !Number.isNaN(wk));
    if (positiveWeeks.length > 0) {
      endWeek = Math.max(endWeek, Math.max(...positiveWeeks));
    }
  } else if (remInfo.kind === 'next_week' && remInfo.spilloverWeek > endWeek) {
    endWeek = remInfo.spilloverWeek;
  }

  if (endWeek <= 0) return null;

  const lastSeg = [...segs].sort((a, b) => (Number(b.endWeek) || 0) - (Number(a.endWeek) || 0))[0];
  const slotStr = lastSeg?.slot || assignment.scheduleSlot || '';
  const slotSet = parseScheduleSlots(slotStr);

  const endWeekDayOffs = (calendar?.dayOffs || []).filter((d) => Number(d.week) === endWeek);
  const activeDays = [];
  for (const s of slotSet) {
    const sess = s[0];
    const day = Number(s.slice(1));
    if (day < 2 || day > 7) continue;
    const blocked = endWeekDayOffs.some(
      (d) => Number(d.day) === day && (d.session === 'SC' || d.session === sess)
    );
    if (!blocked) activeDays.push(day);
  }

  let endDayOfWeek = 7; // Default Thứ 7
  if (activeDays.length > 0) {
    endDayOfWeek = Math.max(...activeDays);
  } else if (slotSet.size > 0) {
    const allDays = [...slotSet].map((s) => Number(s.slice(1))).filter((d) => d >= 2 && d <= 7);
    if (allDays.length > 0) endDayOfWeek = Math.max(...allDays);
  }

  const calStart = parseISODate(calendar?.startDate || '2026-09-07');
  const weekMonday = addDays(calStart, (endWeek - 1) * 7);
  const endDate = addDays(weekMonday, endDayOfWeek - 2);
  const endDateISO = toISODate(endDate);
  const weekOffset = Number(calendar?.weekNumberOffset) || 0;
  const displayEndWeek = endWeek + weekOffset;

  return {
    endWeek,
    displayEndWeek,
    endDayOfWeek,
    dayShort: `T${endDayOfWeek}`,
    endDate,
    endDateISO,
    endDateShort: formatShortDate(endDate),
    endDateFull: formatFullDate(endDate),
  };
}

/**
 * Compute exact teaching progress (taughtHours / totalHours / percent / state) for an assignment
 * as of `currentWeek` and optional real calendar date `asOfDate`:
 *  - `asOfDate === undefined`: automatically cuts by today's local date when `currentWeek === today's week`
 *    (inclusive by calendar day: entering a teaching day counts that day as taught).
 *  - `asOfDate === null`: explicitly calculates through the end of `currentWeek` (full week).
 *  - `asOfDate === 'YYYY-MM-DD'`: explicitly calculates through that exact date.
 */
export function computeAssignmentProgress(assignment, currentWeek, calendar, asOfDate = undefined) {
  const totalHours =
    Math.round(((Number(assignment.theoryHours) || 0) + (Number(assignment.practiceHours) || 0)) * 100) / 100;

  if (assignment.status === 'transfer') {
    return {
      mode: 'transfer',
      state: 'transfer',
      totalHours,
      taughtHours: 0,
      remainingHours: totalHours,
      percent: 0,
      asOfDateISO: null,
    };
  }

  if (assignment.status === 'unscheduled') {
    return {
      mode: 'unscheduled',
      state: 'unscheduled',
      totalHours,
      taughtHours: 0,
      remainingHours: totalHours,
      percent: 0,
      asOfDateISO: null,
    };
  }

  const segs = (assignment.segments || []).filter((s) => !s.isTransfer);
  if (!segs.length || totalHours <= 0) {
    return {
      mode: 'auto',
      state: 'upcoming',
      totalHours,
      taughtHours: 0,
      remainingHours: totalHours,
      percent: 0,
      asOfDateISO: null,
    };
  }

  const cw = currentWeek == null || currentWeek === '' ? 1 : Number(currentWeek);
  if (cw <= 0) {
    return {
      mode: 'auto',
      state: 'upcoming',
      totalHours,
      taughtHours: 0,
      remainingHours: totalHours,
      percent: 0,
      disruptions: getCourseDisruptions(assignment, calendar),
      remInfo: getRemainderInfo(assignment, calendar),
      asOfDateISO: null,
    };
  }

  const effectiveAsOfISO =
    asOfDate === undefined
      ? getAutoAsOfDateForWeek(cw, calendar)
      : asOfDate || null;

  const disruptions = getCourseDisruptions(assignment, calendar);
  const remInfo = getRemainderInfo(assignment, calendar);
  const endMeta = getAssignmentEndDateMeta(assignment, calendar);
  const maxEndWeek = endMeta ? endMeta.endWeek : Math.max(...segs.map((s) => Number(s.endWeek) || 0));

  const cwFrac = effectiveAsOfISO
    ? getWeekProgressFractionByDate(assignment, cw, calendar, effectiveAsOfISO)
    : 1;

  let cwAsOfDay = 7;
  if (effectiveAsOfISO && calendar?.startDate) {
    const wkMon = addDays(parseISODate(calendar.startDate), (cw - 1) * 7);
    const diff = Math.round((parseISODate(effectiveAsOfISO).getTime() - wkMon.getTime()) / 86400000);
    cwAsOfDay = diff < 0 ? 1 : Math.min(7, diff + 2);
  }

  let rawTaught = 0;

  // If exact per-week hours map (e.g. synced from school portal lichtest) is available, use it directly!
  const whMap = assignment.weeklyHours;
  if (whMap && typeof whMap === 'object' && Object.keys(whMap).length > 0) {
    let sumAll = 0;
    let sumSoFar = 0;
    for (const [wkKey, hrsVal] of Object.entries(whMap)) {
      const wk = Number(wkKey);
      const hrs = Number(hrsVal) || 0;
      sumAll += hrs;
      if (wk < cw) sumSoFar += hrs;
      else if (wk === cw) sumSoFar += hrs * cwFrac;
    }
    if (sumAll > totalHours && sumAll > 0) {
      // Scale proportionally (handles co-teaching splits or +4G portal variance so 100% is reached ONLY on/after endDate)
      rawTaught = (sumSoFar / sumAll) * totalHours;
    } else {
      // Keep exact hours when scheduled hours <= totalHours (honestly reflects under-scheduled courses like 28/60G)
      rawTaught = sumSoFar;
    }
  } else {
    let totalPlannedRaw = 0;
    for (const seg of segs) {
      const hpw = Number(seg.hoursPerWeek) || 4;
      if (seg.exactHours != null) {
        totalPlannedRaw += Number(seg.exactHours) || 0;
      } else {
        let segWks = 0;
        for (let w = seg.startWeek; w <= seg.endWeek; w++) {
          if (!isHolidayWeek(w, calendar)) segWks++;
        }
        totalPlannedRaw += segWks * hpw;
      }

      if (cw < seg.startWeek) continue;
      if (seg.exactHours != null) {
        if (cw > seg.endWeek || (cw === seg.endWeek && cwFrac >= 1)) {
          rawTaught += Number(seg.exactHours) || 0;
        } else {
          let acc = 0;
          for (let w = seg.startWeek; w <= Math.min(seg.endWeek, cw); w++) {
            if (isHolidayWeek(w, calendar)) continue;
            const sFrac = w === seg.startWeek ? Number(seg.startFrac) || 0 : 0;
            const wMult = w === cw ? cwFrac : 1;
            acc += (1 - sFrac) * hpw * wMult;
          }
          rawTaught += Math.min(Number(seg.exactHours) || 0, acc);
        }
      } else {
        const capWeek = Math.min(seg.endWeek, cw);
        let taughtWeeks = 0;
        for (let w = seg.startWeek; w <= capWeek; w++) {
          if (isHolidayWeek(w, calendar)) continue;
          taughtWeeks += w === cw ? cwFrac : 1;
        }
        rawTaught += taughtWeeks * hpw;
      }
    }

    // Subtract holiday hits & unmade-up absences that already occurred on or before currentWeek / asOfDate
    const lostSoFar =
      disruptions.holidayHits
        .filter((h) => h.week < cw || (h.week === cw && (!effectiveAsOfISO || Number(h.day) <= cwAsOfDay)))
        .reduce((s, h) => s + h.hours, 0) +
      disruptions.unmadeUpAbsences
        .filter((a) => Number(a.week) < cw || (Number(a.week) === cw && cwFrac >= 1))
        .reduce((s, a) => s + (Number(a.hours) || 4), 0);

    rawTaught = Math.max(0, rawTaught - lostSoFar);
    const effectivePlannedTotal = Math.max(0, totalPlannedRaw - disruptions.totalMissedHours);

    // If planned Gantt hours exceed totalHours (e.g. co-teaching split or skipped weeks),
    // scale proportionally so a course NEVER hits 100% before reaching its final day!
    if (effectivePlannedTotal > totalHours && effectivePlannedTotal > 0) {
      rawTaught = (rawTaught / effectivePlannedTotal) * totalHours;
    } else {
      const reachedFinal =
        cw > remInfo.finalWeek || (cw === remInfo.finalWeek && cwFrac >= 1);
      if (remInfo.kind === 'merge_last' && reachedFinal) {
        rawTaught += remInfo.remainder;
      }
      const reachedSpill =
        cw > remInfo.spilloverWeek || (cw === remInfo.spilloverWeek && cwFrac >= 1);
      if (remInfo.kind === 'next_week' && reachedSpill) {
        rawTaught += remInfo.remainder;
      }
    }
  }

  let taughtHours = Math.max(0, Math.min(totalHours, Math.round(rawTaught * 10) / 10));
  let remainingHours = Math.max(0, Math.round((totalHours - taughtHours) * 10) / 10);
  let percent = totalHours > 0 ? Math.min(100, Math.round((taughtHours / totalHours) * 100)) : 0;

  // Hard invariant guard: if the course still has future weeks OR future teaching days beyond asOfDate,
  // NEVER show 100% / completed!
  const isBeforeEnd =
    cw < maxEndWeek ||
    (Boolean(effectiveAsOfISO) && Boolean(endMeta?.endDateISO) && effectiveAsOfISO < endMeta.endDateISO);

  if (isBeforeEnd && percent >= 100) {
    percent = 99;
    taughtHours = Math.min(taughtHours, Math.max(0, Math.round((totalHours - 1) * 10) / 10));
    remainingHours = Math.max(1, Math.round((totalHours - taughtHours) * 10) / 10);
  }

  let state = 'upcoming';
  if (!isBeforeEnd && (percent >= 100 || remainingHours <= 0)) state = 'completed';
  else if (taughtHours > 0) state = 'in_progress';

  return {
    mode: 'auto',
    state,
    totalHours,
    taughtHours,
    remainingHours,
    percent,
    disruptions,
    remInfo,
    asOfDateISO: effectiveAsOfISO,
  };
}

/**
 * Determine how an assignment is active during a specific week number:
 * returns 'main' | 'merge_last_week' | 'spillover' | null
 */
export function getWeekActivityType(assignment, weekNum, calendar) {
  if (!assignment.activeInProgress || !assignment.segments?.length) return null;
  const rem = getRemainderInfo(assignment, calendar);

  const inMain = assignment.segments.some(
    (s) => !s.isTransfer && weekNum >= s.startWeek && weekNum <= s.endWeek
  );
  if (inMain) {
    if (rem.kind === 'merge_last' && weekNum === rem.finalWeek) {
      return 'merge_last_week';
    }
    return 'main';
  }
  if (rem.kind === 'next_week' && weekNum === rem.spilloverWeek) {
    return 'spillover';
  }
  return null;
}

/**
 * Check if an assignment is active during a specific week number (including leftover spillover sessions)
 */
export function isActiveInWeek(assignment, weekNum, calendar) {
  return getWeekActivityType(assignment, weekNum, calendar) !== null;
}

const STAND_IN_REAL_MAP = {
  'nguyen-cao-thong': 'le-quang-ai',
  'vo-trieu-bao': 'tran-dao-minh-hai',
  'do-van-thien': 'bui-duc-tuan',
  'tran-van-dai': 'nguyen-tan-duc',
};

/**
 * Return the short name of the REAL teaching lecturer (e.g. "T.Ái", "T.Lộc", "T.Học", "T.Hải", "T.Tuấn", "T.Đức")
 * for the "GV DẠY" column on both Web UI and Excel exports, resolving stand-in contract holders like T.Huy / T.Thông / T.Bảo.
 */
export function getRealTeacherShortName(assignment, teacherMap) {
  if (!assignment) return '';
  if (assignment.realTeacherId && teacherMap?.[assignment.realTeacherId]?.shortName) {
    return teacherMap[assignment.realTeacherId].shortName;
  }
  const nominal = teacherMap?.[assignment.teacherId];
  const mappedRealId = nominal?.realTeacherId || STAND_IN_REAL_MAP[assignment.teacherId];
  if (mappedRealId && teacherMap?.[mappedRealId]?.shortName) {
    return teacherMap[mappedRealId].shortName;
  }
  return nominal?.shortName || assignment.originalTeacherShort || '';
}

/**
 * Compute exact projected completion date of an assignment (WITHOUT changing its current progress %).
 * Uses last active week (from weeklyHours or segments + spillover) and last teaching weekday in that week.
 */
export function getAssignmentCompletionInfo(assignment, calendar) {
  const meta = getAssignmentEndDateMeta(assignment, calendar);
  if (!meta) return null;

  // Explicitly pass `null` as 4th arg so we evaluate end-of-endWeek (unclipped by today's date)
  const projectedProg = computeAssignmentProgress(assignment, meta.endWeek, calendar, null);
  const reachesFull100 = projectedProg.percent >= 100;

  return {
    ...meta,
    reachesFull100,
    projectedFinalPercent: projectedProg.percent,
  };
}

/**
 * Classify an assignment against a user-chosen cutoff date ('YYYY-MM-DD') for sorting/filtering.
 * NEVER mutates or overrides the real current progress (`prog.percent` / `prog.state`).
 * Strict "trước ngày X": endDateISO < cutoffDateISO (finished on or before day X-1).
 */
export function classifyAssignmentByCutoff(assignment, prog, calendar, cutoffDateISO) {
  const completion = getAssignmentCompletionInfo(assignment, calendar);
  if (!cutoffDateISO) {
    return { completion, bucket: 'none', sortRank: 0, isBeforeCutoff: false };
  }
  if (!completion) {
    return { completion: null, bucket: 'unscheduled', sortRank: 4, isBeforeCutoff: false };
  }
  const isBeforeCutoff = completion.endDateISO < cutoffDateISO;
  if (isBeforeCutoff) {
    if (!completion.reachesFull100) {
      return { completion, bucket: 'short_hours', sortRank: 2, isBeforeCutoff: true };
    }
    if (prog?.state === 'completed') {
      return { completion, bucket: 'already_100', sortRank: 1, isBeforeCutoff: true };
    }
    return { completion, bucket: 'soon_100', sortRank: 0, isBeforeCutoff: true };
  }
  return { completion, bucket: 'after_cutoff', sortRank: 3, isBeforeCutoff: false };
}

/**
 * Deterministic comparator for sorting assignments when a cutoff date is active:
 * 0: soon_100 (currently <100%, will reach 100% before cutoff) -> earliest endDate first
 * 1: already_100 (already 100% before cutoff) -> most recent endDate first (closest to cutoff!)
 * 2: short_hours (ends before cutoff but under-scheduled <100%) -> earliest endDate first
 * 3: after_cutoff (ends on/after cutoff) -> earliest endDate first
 * 4: unscheduled / no date
 */
export function compareByCutoff(aCutoff, bCutoff) {
  if (aCutoff.sortRank !== bCutoff.sortRank) {
    return aCutoff.sortRank - bCutoff.sortRank;
  }
  const aIso = aCutoff.completion?.endDateISO || '9999-99-99';
  const bIso = bCutoff.completion?.endDateISO || '9999-99-99';
  if (aCutoff.bucket === 'already_100') {
    // Most recently completed courses (closest to cutoff date) first
    if (aIso !== bIso) return bIso.localeCompare(aIso);
  } else if (aIso !== bIso) {
    return aIso.localeCompare(bIso);
  }
  return 0;
}
