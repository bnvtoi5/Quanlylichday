#!/usr/bin/env node
/**
 * Official KHGV Khoa CNTT Verifier & HK1-Format Excel Exporter
 * Usage:
 *   node .agents/skills/lap-khgv-cntt/scripts/verify_and_export.mjs <input.json> <output.xlsx> [hk1_reference.json]
 */
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';

const [,, inputArg, outputArg, hk1RefArg] = process.argv;
if (!inputArg) {
  console.error('Usage: node verify_and_export.mjs <input.json> [output.xlsx|--verify-only] [hk1_reference.json]');
  process.exit(2);
}

const verifyOnly = !outputArg || outputArg === '--verify-only';
const rootDir = process.cwd();
const inputPath = path.resolve(rootDir, inputArg);
const outputPath = verifyOnly ? null : path.resolve(rootDir, outputArg);
const khgvWebDir = fs.existsSync(path.join(rootDir, 'src', 'utils', 'calendar.js'))
  ? rootDir
  : path.resolve(rootDir, 'khgv-web');

const calUrl = pathToFileURL(path.join(khgvWebDir, 'src', 'utils', 'calendar.js')).href;
const expUrl = pathToFileURL(path.join(khgvWebDir, 'src', 'utils', 'excelExport.js')).href;

const cal = await import(calUrl);
const { buildFullWorkbookBuffer } = await import(expUrl);

const data = JSON.parse(fs.readFileSync(inputPath, 'utf8'));

const TH_ROOMS = new Set(['3.4', '3.5', '3.6', '3.7', '4.5', '2.6']);
const LT_ROOMS = new Set(['4.4', '3.8', '3.9', '4.15', '4.10', 'tuyển sinh']);
for (const r of data.rooms || []) {
  if (r.type === 'TH') TH_ROOMS.add(r.name);
  else if (r.type === 'LT') LT_ROOMS.add(r.name);
}

let errors = 0;

// 1. Official conflict check (paper teacherId)
const paperConflicts = cal.detectConflicts(data.assignments, data.teachers);
console.log(`[1/5] Paper teacherId conflicts: ${paperConflicts.length}`);
if (paperConflicts.length > 0) {
  errors += paperConflicts.length;
  for (const c of paperConflicts.slice(0, 10)) console.error('  CONFLICT:', JSON.stringify(c));
}

// 2. Real-teacher conflict check (merging Cơ hữu + Đứng tên)
const realAsgns = data.assignments.map((a) => ({ ...a, teacherId: a.realTeacherId || a.teacherId }));
const realConflicts = cal.detectConflicts(realAsgns, data.teachers);
console.log(`[2/5] Real-teacher (realTeacherId) conflicts: ${realConflicts.length}`);
if (realConflicts.length > 0) {
  errors += realConflicts.length;
  for (const c of realConflicts.slice(0, 10)) console.error('  REAL CONFLICT:', JSON.stringify(c));
}

// 3. Strict TH/LT room & DS PHONG.txt check
let roomViol = 0;
const roomCounts = {};
for (const a of data.assignments) {
  if (a.status === 'transfer' || a.roomType === 'NONE' || a.supersededByBatchId) continue;
  const r = a.room || '';
  roomCounts[r] = (roomCounts[r] || 0) + 1;
  if (a.roomType === 'TH' && !TH_ROOMS.has(r)) {
    console.error(`  ROOM VIOLATION (TH not in 6 TH labs): ${a.id} ${a.className} ${a.subject} -> room="${r}"`);
    roomViol++;
  } else if (a.roomType === 'LT' && !LT_ROOMS.has(r)) {
    if (TH_ROOMS.has(r)) {
      console.log(`  [INFO] LT taught in TH lab (allowed): ${a.id} ${a.className} ${a.subject} -> room="${r}"`);
    } else {
      console.error(`  ROOM VIOLATION (LT in unknown room): ${a.id} ${a.className} ${a.subject} -> room="${r}"`);
      roomViol++;
    }
  } else if (!TH_ROOMS.has(r) && !LT_ROOMS.has(r)) {
    console.error(`  ROOM VIOLATION (unknown room): ${a.id} ${a.className} ${a.subject} -> room="${r}"`);
    roomViol++;
  }
}
console.log(`[3/5] Strict TH/LT room violations: ${roomViol} | Usage:`, JSON.stringify(roomCounts));
errors += roomViol;

// 4. Slot parse consistency check
let slotBad = 0;
for (const a of data.assignments) {
  if (a.status === 'transfer' || a.roomType === 'NONE' || a.supersededByBatchId) continue;
  for (const seg of a.segments || []) {
    const parsedH = cal.getHoursFromSlot(seg.slot || a.scheduleSlot);
    if (parsedH !== Number(seg.hoursPerWeek)) {
      console.error(`  SLOT MISMATCH: ${a.id} ${a.className} ${a.subject} slot="${seg.slot || a.scheduleSlot}" parsed=${parsedH} expected=${seg.hoursPerWeek}`);
      slotBad++;
    }
  }
}
console.log(`[4/5] Slot-to-hours parse mismatches: ${slotBad}`);
errors += slotBad;

// 5. GV Cơ hữu workload & annual overtime cap check (if hk1_reference.json provided)
const coHuu = data.teachers.filter((t) => t.type === 'co_huu');
let hk1OverMap = {};
if (hk1RefArg) {
  const hk1 = JSON.parse(fs.readFileSync(path.resolve(rootDir, hk1RefArg), 'utf8'));
  for (const t of hk1.teachers.filter((x) => x.type === 'co_huu')) {
    const tA = hk1.assignments.filter((a) => a.teacherId === t.id && !a.supersededByBatchId);
    const tD = (hk1.duties || []).filter((d) => d.teacherId === t.id);
    const st = cal.computeTeacherWorkload(t, tA, tD);
    hk1OverMap[t.id] = st.excess;
  }
}

let capViol = 0;
console.log('[5/5] GV Co huu workload summary:');
for (const t of coHuu) {
  const tA = data.assignments.filter((a) => a.teacherId === t.id && !a.supersededByBatchId);
  const tD = (data.duties || []).filter((d) => d.teacherId === t.id);
  const st = cal.computeTeacherWorkload(t, tA, tD);
  const hk1Over = hk1OverMap[t.id];
  const yrOver = hk1Over !== undefined ? Math.round((hk1Over + st.excess) * 10) / 10 : null;
  const yrStr = yrOver !== null ? ` | Annual over=${yrOver}/200G` : '';
  console.log(`  - ${t.name}: total=${st.totalHours}G / conv=${st.convertedStandardHours}G | over=${st.excess}G (${st.excessPct}%)${yrStr}`);
  if (yrOver !== null && yrOver > 200.01) {
    console.error(`  ANNUAL OVERTIME CAP EXCEEDED: ${t.name} = ${yrOver}G > 200G`);
    capViol++;
  }
}
errors += capViol;

if (errors > 0) {
  console.error(`\nFAILED VERIFICATION with ${errors} error(s). Excel export aborted.`);
  process.exit(1);
}

if (verifyOnly) {
  console.log('\nPASSED ALL 5 CHECKS (0 ERRORS)! (--verify-only mode, skipped Excel write)');
  process.exit(0);
}

// Export official HK1-format Excel via Web App's ExcelJS builder
fs.mkdirSync(path.dirname(outputPath), { recursive: true });
const buf = await buildFullWorkbookBuffer(data);
try {
  fs.writeFileSync(outputPath, Buffer.from(buf));
  console.log(`\nPASSED ALL 5 CHECKS (0 ERRORS)! Exported official HK1-format Excel -> ${outputPath} (${fs.statSync(outputPath).size} bytes)`);
} catch (err) {
  if (err.code === 'EBUSY') {
    const fallback = outputPath.replace(/\.xlsx$/i, `_new_${Date.now()}.xlsx`);
    fs.writeFileSync(fallback, Buffer.from(buf));
    console.warn(`\nTarget file is open in Excel (EBUSY). Saved instead to -> ${fallback} (${fs.statSync(fallback).size} bytes)`);
  } else {
    throw err;
  }
}
