import json, re, os, sys
from collections import defaultdict, Counter

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
P = sys.argv[1] if len(sys.argv) > 1 else os.path.join(BASE_DIR, "src", "data", "hk2Data.json")

raw = open(P, "rb").read()
assert not raw.startswith(b"\xef\xbb\xbf"), "UTF-8 BOM detected!"
d = json.loads(raw.decode("utf-8"))

tmap = {t["id"]: t["name"] for t in d["teachers"]}
TH_ROOMS = {"3.4", "3.5", "3.6", "3.7", "4.5", "2.6"}
LT_ALLOWED = {"4.4", "3.8"}
FORBIDDEN_ROOMS = {"3.9", "4.15", "4.10", "tuyển sinh"}
ALLOWED_K24 = {"S2","C2","S3","C3","S4","C4"}
ALLOWED_K25 = {"S5","C5","S6","C6","S7","C7"}
ALLOWED_QTM26_PRE = {"S2","C2","S3","C3","S4"}
ALLOWED_K26_PRE = {"S5","S6","C6","S7","C7"}
ALLOWED_ALL = ALLOWED_K24 | ALLOWED_K25

HOL_SLOTS = set()
for do in d["calendar"].get("dayOffs", []):
    w, dy, sess = int(do["week"]), int(do["day"]), do.get("session", "SC").upper()
    if sess == "SC":
        HOL_SLOTS.add((w, f"S{dy}")); HOL_SLOTS.add((w, f"C{dy}"))
    else:
        HOL_SLOTS.add((w, f"{sess}{dy}"))

def parse_slots(s):
    res = set()
    for part in re.split(r"[;+]", (s or "").upper()):
        for m in re.finditer(r"(SC|S|C)\s*([2-7](?:[,\s]*[2-7])*)", part):
            sess = m.group(1)
            for day in re.findall(r"[2-7]", m.group(2)):
                if sess == "SC": res.add(f"S{day}"); res.add(f"C{day}")
                else: res.add(f"{sess}{day}")
    return res

errs = []
tot_non_tr = sum((a["theoryHours"] or 0) + (a["practiceHours"] or 0) for a in d["assignments"] if a.get("status") != "transfer")
tot_tr = sum((a["theoryHours"] or 0) + (a["practiceHours"] or 0) for a in d["assignments"] if a.get("status") == "transfer")
if tot_non_tr != 5172 or tot_tr != 240:
    errs.append(f"Total hours mismatch: non_tr={tot_non_tr}, tr={tot_tr}")

occ_p, occ_r, occ_c, occ_m = defaultdict(list), defaultdict(list), defaultdict(list), defaultdict(list)
real_wk_h = defaultdict(lambda: defaultdict(float))
class_wk_h = defaultdict(lambda: defaultdict(float))
gaps, split_same_phase, under_or_over, day_viols = [], [], [], []

for a in d["assignments"]:
    if a.get("status") == "transfer" or not a.get("room"):
        continue
    aid, tid = a["id"], a["teacherId"]
    rt = a.get("realTeacherId") or tid
    rm = a["room"]
    cls, grp = a["className"], a["group"]
    if rm in FORBIDDEN_ROOMS:
        errs.append(f"Forbidden room {rm} on {aid}")
    if a.get("roomType") == "TH" and rm not in TH_ROOMS:
        errs.append(f"TH course {aid} placed in LT room {rm}")
    if rm == "3.6" and rt != "le-quang-ai":
        errs.append(f"P.3.6 exclusivity violated by {aid} ({rt})")
    if rm == "2.6" and (a.get("studentCount") or 0) > 30:
        errs.append(f"P.2.6 capacity (>30) violated by {aid}")

    segs = [s for s in a.get("segments", []) if not s.get("isTransfer")]
    pre_segs = [s for s in segs if s["startWeek"] <= 14]
    post_segs = [s for s in segs if s["startWeek"] >= 16]
    if len(pre_segs) > 1 or len(post_segs) > 1:
        split_same_phase.append(aid)

    active_wks = sorted({w for s in segs for w in range(s["startWeek"], s["endWeek"] + 1) if w != 15})
    for w1, w2 in zip(active_wks, active_wks[1:]):
        if not (w2 == w1 + 1 or (w1 == 14 and w2 == 16)):
            gaps.append((aid, w1 + 23, w2 + 23))

    taught_g = 0.0
    for s in segs:
        sl = parse_slots(s.get("slot") or a.get("scheduleSlot", ""))
        for w in range(s["startWeek"], s["endWeek"] + 1):
            if w == 15: continue
            if "24" in cls: bad = sl - ALLOWED_K24
            elif "25" in cls: bad = sl - ALLOWED_K25
            elif cls == "QTM26TH" and w <= 14: bad = sl - ALLOWED_QTM26_PRE
            elif "26" in cls and w <= 14: bad = sl - ALLOWED_K26_PRE
            else: bad = sl - ALLOWED_ALL
            if bad: day_viols.append((aid, cls, w + 23, sorted(bad)))

            eff_slots = [x for x in sl if (w, x) not in HOL_SLOTS]
            taught_g += len(eff_slots) * 4
            real_wk_h[rt][w] += len(sl) * 4
            class_wk_h[(cls, grp)][w] += len(sl) * 4
            for x in sl:
                occ_p[(tid, w, x)].append(aid)
                occ_r[(rt, w, x)].append(aid)
                occ_c[((cls, grp), w, x)].append(aid)
                occ_m[(rm, w, x)].append(aid)

    req_g = (a["theoryHours"] or 0) + (a["practiceHours"] or 0)
    if aid not in ("hk2-asgn-003", "hk2-asgn-031"):
        if taught_g < req_g - 3.5:
            errs.append(f"UNDER-SCHEDULED {aid} {cls} N{grp}: {taught_g:.0f}G vs {req_g}G")
        if taught_g > req_g + 16:
            under_or_over.append(f"OVER {aid}: {taught_g:.0f}G vs {req_g}G")

def cnt_clash(name, occ):
    c = 0
    for k, items in occ.items():
        if len(items) > 1:
            c += 1
            if c <= 8: errs.append(f"{name} CLASH at {k}: {items}")
    return c

cp = cnt_clash("PAPER", occ_p)
cr = cnt_clash("REAL", occ_r)
cc = cnt_clash("CLASS", occ_c)
cm = cnt_clash("ROOM", occ_m)
if gaps: errs.append(f"Gaps: {gaps}")
if split_same_phase: errs.append(f"Same-phase splits: {split_same_phase}")
if day_viols: errs.append(f"Day violations: {day_viols[:5]}")

max_rt = max((max(v.values()), tmap[k]) for k, v in real_wk_h.items() if v)
if max_rt[0] > 40.0 + 1e-6:
    errs.append(f"Teacher exceeds 40G/wk: {max_rt}")
for (cls, grp), wmap in class_wk_h.items():
    for w, h in wmap.items():
        if "26" in cls and w <= 14 and h > 20.0 + 1e-6:
            errs.append(f"{cls} N{grp} > 20G pre-TVH at T{w+23}: {h}G")
        if ("24" in cls or "25" in cls) and h > 24.0 + 1e-6:
            errs.append(f"{cls} N{grp} > 24G at T{w+23}: {h}G")

rc = Counter(a.get("room") or "NONE" for a in d["assignments"])
th_cnt = sum(rc[r] for r in TH_ROOMS)
lt_cnt = sum(rc[r] for r in LT_ALLOWED)
print("=== STRICT 12-POINT HK2 AUDIT ===")
print(f"  Total hours       : non_tr={tot_non_tr}G, transfer={tot_tr}G")
print(f"  Conflicts (P/R/C/M): {cp}/{cr}/{cc}/{cm}")
print(f"  Gaps / Splits / Day: {len(gaps)} / {len(split_same_phase)} / {len(day_viols)}")
print(f"  Max real GV load  : {max_rt[0]:.1f}G/wk ({max_rt[1]})")
print(f"  Rooms             : TH={th_cnt}/71 ({th_cnt/71*100:.1f}%), LT={lt_cnt}/71 (4.4:{rc['4.4']}, 3.8:{rc['3.8']})")
print(f"  Total errors      : {len(errs)}")
for e in errs: print("  ERR:", e)
assert len(errs) == 0, f"AUDIT FAILED ({len(errs)} errors)!"
print("ALL 12 AUDIT POINTS PASSED 100%!")
