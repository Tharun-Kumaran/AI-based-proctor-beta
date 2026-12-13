"""
Full End-to-End 750-Student Exam Stress Test
Flow per student:
  1. GET  /api/exams/{examId}                       (Load exam login page)
  2. POST /api/exams/{examId}/verify-student        (Verify student & get JWT)
  3. POST /api/student/exams/{examId}/start         (Start exam & fetch questions)
  4. GET  /api/student/exams/{examId}/live-sync     (Exam sync heartbeat)
  5. POST /api/student/attempts/{attemptId}/run-code (Run real code: Python/JS/C/C++/Java)
  6. POST /api/student/attempts/{attemptId}/answers  (Save code/MCQ answer)
  7. POST /api/student/attempts/{attemptId}/submit   (Submit exam & grade)
"""

import argparse
import collections
import random
import statistics
import threading
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
import requests
from requests.adapters import HTTPAdapter

CODE_SAMPLES = [
    ("python", "import sys\ndata = sys.stdin.read().strip()\nprint(data if data else 'hello')\n"),
    ("javascript", "const fs = require('fs');\nconst d = fs.readFileSync(0, 'utf8').trim();\nconsole.log(d || 'hello');\n"),
    ("c", "#include <stdio.h>\nint main(){ char buf[256]; if(fgets(buf, sizeof(buf), stdin)) printf(\"%s\", buf); else printf(\"hello\\n\"); return 0; }\n"),
    ("cpp", "#include <iostream>\n#include <string>\nusing namespace std;\nint main(){ string s; if(getline(cin, s) && !s.empty()) cout << s << endl; else cout << \"hello\" << endl; return 0; }\n"),
    ("java", "import java.util.*;\npublic class Main { public static void main(String[] a){ Scanner sc = new Scanner(System.in); System.out.println(sc.hasNextLine() ? sc.nextLine() : \"hello\"); } }\n"),
]

lock = threading.Lock()
counts = collections.Counter()
latencies = collections.defaultdict(list)
error_samples = collections.defaultdict(list)


def record(stage: str, ok: bool, ms: float, err: str = ""):
    with lock:
        counts[f"{stage}_{'ok' if ok else 'fail'}"] += 1
        latencies[stage].append(ms)
        if not ok and err and len(error_samples[stage]) < 5:
            error_samples[stage].append(err[:180])


def pct(vals, p):
    if not vals:
        return 0.0
    s = sorted(vals)
    idx = min(len(s) - 1, int(len(s) * p))
    return s[idx]


def run_student(student_idx: int, base_url: str, exam_id: int, password: str, run_tag: str, barrier: threading.Barrier | None):
    email = f"stress_{run_tag}_{student_idx:04d}@test.edu"
    reg = f"S{run_tag[-4:].upper()}{student_idx:04d}"
    session = requests.Session()
    adapter = HTTPAdapter(pool_connections=4, pool_maxsize=4)
    session.mount("https://", adapter)
    session.mount("http://", adapter)
    session.headers.update({"Content-Type": "application/json", "User-Agent": "ProctorStress750/1.0"})

    # 1. Load Exam Page
    t0 = time.perf_counter()
    try:
        r = session.get(f"{base_url}/api/exams/{exam_id}", timeout=20)
        ms = (time.perf_counter() - t0) * 1000
        if r.status_code == 200:
            record("1_login_page", True, ms)
        else:
            record("1_login_page", False, ms, f"HTTP {r.status_code}: {r.text}")
            return
    except Exception as e:
        record("1_login_page", False, (time.perf_counter() - t0) * 1000, str(e))
        return

    # 2. Verify Student (Login)
    t0 = time.perf_counter()
    try:
        r = session.post(
            f"{base_url}/api/exams/{exam_id}/verify-student",
            json={"email": email, "password": password, "name": f"Student {student_idx}", "registerNumber": reg},
            timeout=25,
        )
        ms = (time.perf_counter() - t0) * 1000
        data = r.json() if r.headers.get("content-type", "").startswith("application/json") else {}
        token = data.get("sessionToken")
        if r.status_code == 200 and token:
            record("2_verify_login", True, ms)
            session.headers["Authorization"] = f"Bearer {token}"
        else:
            record("2_verify_login", False, ms, f"HTTP {r.status_code}: {data.get('message', r.text)}")
            return
    except Exception as e:
        record("2_verify_login", False, (time.perf_counter() - t0) * 1000, str(e))
        return

    # 3. Start Exam
    t0 = time.perf_counter()
    try:
        r = session.post(f"{base_url}/api/student/exams/{exam_id}/start", timeout=25)
        ms = (time.perf_counter() - t0) * 1000
        if r.status_code != 200:
            record("3_start_exam", False, ms, f"HTTP {r.status_code}: {r.text}")
            return
        start_data = r.json()
        attempt_id = start_data.get("attemptId")
        questions = start_data.get("questions") or []
        if not attempt_id:
            record("3_start_exam", False, ms, f"Missing attemptId: {r.text}")
            return
        record("3_start_exam", True, ms)
    except Exception as e:
        record("3_start_exam", False, (time.perf_counter() - t0) * 1000, str(e))
        return

    # 4. Live-Sync Heartbeat
    t0 = time.perf_counter()
    try:
        r = session.get(f"{base_url}/api/student/exams/{exam_id}/live-sync", params={"attemptId": attempt_id}, timeout=20)
        ms = (time.perf_counter() - t0) * 1000
        record("4_live_sync", r.status_code == 200, ms, "" if r.status_code == 200 else f"HTTP {r.status_code}")
    except Exception as e:
        record("4_live_sync", False, (time.perf_counter() - t0) * 1000, str(e))

    # Pick coding question if present, else fall back to adhoc /api/exams/run-code
    coding_q = next((q for q in questions if str(q.get("questionType", "")).upper() == "CODING"), None)
    mcq_q = next((q for q in questions if str(q.get("questionType", "")).upper() != "CODING"), None)
    lang, code = CODE_SAMPLES[student_idx % len(CODE_SAMPLES)]

    # Optional simultaneous barrier right before clicking Run Code
    if barrier is not None:
        try:
            barrier.wait(timeout=30)
        except Exception:
            pass

    # 5. Run Code
    t0 = time.perf_counter()
    try:
        if coding_q:
            qid = coding_q.get("questionId") or coding_q.get("id")
            r = session.post(
                f"{base_url}/api/student/attempts/{attempt_id}/run-code",
                json={"questionId": qid, "code": code, "language": lang, "customInput": "hello"},
                timeout=65,
            )
        else:
            r = session.post(
                f"{base_url}/api/exams/run-code",
                json={"code": code, "language": lang, "input": "hello"},
                timeout=65,
            )
        ms = (time.perf_counter() - t0) * 1000
        if r.status_code == 200:
            body = r.json()
            st = body.get("status", "")
            ok = st in ("ACCEPTED", "WRONG_ANSWER", "NO_TEST_CASES")
            record("5_run_code", ok, ms, "" if ok else f"status={st} body={r.text}")
        else:
            record("5_run_code", False, ms, f"HTTP {r.status_code}: {r.text}")
    except Exception as e:
        record("5_run_code", False, (time.perf_counter() - t0) * 1000, str(e))

    # 6. Save Answer
    t0 = time.perf_counter()
    try:
        if coding_q:
            qid = coding_q.get("questionId") or coding_q.get("id")
            payload = {"questionId": qid, "codeSubmission": code, "codeLanguage": lang, "isFinalized": False}
        elif mcq_q:
            qid = mcq_q.get("questionId") or mcq_q.get("id")
            payload = {"questionId": qid, "selectedOption": random.choice(["A", "B", "C", "D"]), "isFinalized": False}
        else:
            payload = None

        if payload:
            r = session.post(f"{base_url}/api/student/attempts/{attempt_id}/answers", json=payload, timeout=30)
            ms = (time.perf_counter() - t0) * 1000
            record("6_save_answer", r.status_code in (200, 204), ms, "" if r.status_code in (200, 204) else f"HTTP {r.status_code}: {r.text}")
    except Exception as e:
        record("6_save_answer", False, (time.perf_counter() - t0) * 1000, str(e))

    # 7. Submit Exam
    t0 = time.perf_counter()
    try:
        r = session.post(f"{base_url}/api/student/attempts/{attempt_id}/submit", timeout=90)
        ms = (time.perf_counter() - t0) * 1000
        record("7_submit_exam", r.status_code in (200, 204), ms, "" if r.status_code in (200, 204) else f"HTTP {r.status_code}: {r.text}")
    except Exception as e:
        record("7_submit_exam", False, (time.perf_counter() - t0) * 1000, str(e))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--host", default="https://proctor.campus-notes.in")
    parser.add_argument("--exam", type=int, required=True)
    parser.add_argument("--students", type=int, default=750)
    parser.add_argument("--password", default="")
    parser.add_argument("--stagger", type=float, default=0.015, help="Ramp stagger in seconds (750 * 0.015 = ~11s ramp)")
    parser.add_argument("--simultaneous-run", action="store_true", help="Hold all students on a barrier to click Run Code simultaneously")
    args = parser.parse_args()

    run_tag = hex(int(time.time()))[2:]
    print("=" * 78)
    print(f"750-STUDENT FULL E2E STRESS TEST -> {args.host} (Exam #{args.exam})")
    print(f"Students: {args.students} | Stagger: {args.stagger}s | Simultaneous Run Barrier: {args.simultaneous_run}")
    print("=" * 78)

    barrier = threading.Barrier(args.students) if args.simultaneous_run else None
    t_wall = time.perf_counter()

    with ThreadPoolExecutor(max_workers=min(args.students, 1000)) as ex:
        futures = []
        for i in range(1, args.students + 1):
            futures.append(ex.submit(run_student, i, args.host.rstrip("/"), args.exam, args.password, run_tag, barrier))
            if args.stagger > 0:
                time.sleep(args.stagger)
        done = 0
        for f in as_completed(futures):
            done += 1
            if done % 150 == 0 or done == args.students:
                print(f"  Progress: {done}/{args.students} students finished ({time.perf_counter() - t_wall:.1f}s elapsed)")

    total_wall = time.perf_counter() - t_wall
    print("\n" + "=" * 78)
    print(f"COMPLETE in {total_wall:.2f}s total wall time")
    print("=" * 78)
    print(f"{'Stage':<18} {'Pass':>6} {'Fail':>6} {'Success%':>9} {'p50(ms)':>9} {'p95(ms)':>9} {'Max(ms)':>9}")
    print("-" * 78)
    stages = ["1_login_page", "2_verify_login", "3_start_exam", "4_live_sync", "5_run_code", "6_save_answer", "7_submit_exam"]
    for st in stages:
        ok = counts[f"{st}_ok"]
        fail = counts[f"{st}_fail"]
        tot = ok + fail
        rate = (ok * 100.0 / tot) if tot else 0.0
        lats = latencies[st]
        print(f"{st:<18} {ok:>6} {fail:>6} {rate:>8.1f}% {pct(lats,0.50):>9.0f} {pct(lats,0.95):>9.0f} {pct(lats,1.00):>9.0f}")
    print("-" * 78)
    for st in stages:
        if error_samples[st]:
            print(f"Sample errors [{st}]:")
            for e in error_samples[st]:
                print(f"  - {e}")


if __name__ == "__main__":
    main()
