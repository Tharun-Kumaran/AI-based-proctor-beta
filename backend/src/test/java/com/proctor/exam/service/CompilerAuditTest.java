package com.proctor.exam.service;

import com.proctor.exam.dto.RunCodeResponse;
import com.proctor.exam.dto.TestCaseExecutionResult;
import com.proctor.exam.dto.TestCaseRequest;
import org.junit.jupiter.api.Test;

import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

public class CompilerAuditTest {

    private final CodeExecutionService service = new CodeExecutionService(null, null);

    private void printResult(String label, RunCodeResponse resp) {
        TestCaseExecutionResult r = (resp.results() != null && !resp.results().isEmpty()) ? resp.results().get(0) : null;
        String out = r != null && r.actualOutput() != null ? r.actualOutput().replace("\n", "\\n") : "null";
        if (out.length() > 120) out = out.substring(0, 120) + "...(len=" + out.length() + ")";
        String err = r != null && r.errorMessage() != null ? r.errorMessage().replace("\n", " | ") : "null";
        if (err.length() > 160) err = err.substring(0, 160) + "...";
        System.out.printf("[%-32s] status=%-20s passed=%d/%d time=%5dms | out='%s' | err='%s'%n",
                label, resp.status(), resp.passedCases(), resp.totalCases(), resp.executionTimeMs(), out, err);
    }

    @Test
    public void testAllCompilersFunctional() {
        System.out.println("\n==================== PART A: ALL COMPILERS FUNCTIONAL ====================");

        // 1. Python
        String pyOk = "a, b = map(int, input().split())\nprint(a + b)\n";
        printResult("Python (valid)", service.testRun(List.of(new TestCaseRequest(null, "12 30", "42", false, "", 0)), pyOk, "python"));
        printResult("Python3 alias", service.testRun(List.of(new TestCaseRequest(null, "12 30", "42", false, "", 0)), pyOk, "python3"));
        printResult("Python (wrong answer)", service.testRun(List.of(new TestCaseRequest(null, "12 30", "99", false, "", 0)), pyOk, "python"));
        printResult("Python (syntax error)", service.testRun(List.of(new TestCaseRequest(null, "", "1", false, "", 0)), "def broken(:\n  pass", "python"));
        printResult("Python (runtime error)", service.testRun(List.of(new TestCaseRequest(null, "", "1", false, "", 0)), "print(1/0)", "python"));

        // 2. JavaScript / Node
        String jsOk = "const fs = require('fs'); const [a,b] = fs.readFileSync(0,'utf8').trim().split(/\\s+/).map(Number); console.log(a+b);";
        printResult("JS (valid)", service.testRun(List.of(new TestCaseRequest(null, "7 8", "15", false, "", 0)), jsOk, "javascript"));
        printResult("JS alias (node)", service.testRun(List.of(new TestCaseRequest(null, "7 8", "15", false, "", 0)), jsOk, "node"));
        printResult("JS (syntax error)", service.testRun(List.of(new TestCaseRequest(null, "", "1", false, "", 0)), "function {{{", "javascript"));
        printResult("JS (runtime error)", service.testRun(List.of(new TestCaseRequest(null, "", "1", false, "", 0)), "throw new Error('boom');", "javascript"));

        // 3. C
        String cOk = "#include <stdio.h>\n#include <math.h>\nint main(){int a,b; scanf(\"%d %d\",&a,&b); printf(\"%d %.0f\\n\", a+b, sqrt(16.0)); return 0;}";
        printResult("C (valid + math)", service.testRun(List.of(new TestCaseRequest(null, "3 4", "7 4", false, "", 0)), cOk, "c"));
        printResult("C (compile error)", service.testRun(List.of(new TestCaseRequest(null, "", "1", false, "", 0)), "int main(){ undeclared_var = 5; }", "c"));
        printResult("C (runtime non-zero)", service.testRun(List.of(new TestCaseRequest(null, "", "1", false, "", 0)), "int main(){ return 1; }", "c"));

        // 4. C++
        String cppOk = "#include <iostream>\n#include <vector>\nusing namespace std;\nint main(){ int a,b; cin>>a>>b; vector<int> v={a,b}; cout<<(v[0]+v[1])<<endl; return 0; }";
        printResult("C++ (cpp + iostream/vector)", service.testRun(List.of(new TestCaseRequest(null, "10 25", "35", false, "", 0)), cppOk, "cpp"));
        printResult("C++ (c++ alias)", service.testRun(List.of(new TestCaseRequest(null, "10 25", "35", false, "", 0)), cppOk, "c++"));
        try {
            printResult("C++ (g++ alias)", service.testRun(List.of(new TestCaseRequest(null, "10 25", "35", false, "", 0)), cppOk, "g++"));
        } catch (Exception e) {
            System.out.println("[C++ (g++ alias)                 ] EXCEPTION: " + e.getClass().getSimpleName() + ": " + e.getMessage());
        }

        // 5. Java
        String javaOk = "import java.util.*; public class Main { public static void main(String[] a){ Scanner s=new Scanner(System.in); System.out.println(s.nextInt()+s.nextInt()); } }";
        printResult("Java (public class Main)", service.testRun(List.of(new TestCaseRequest(null, "9 11", "20", false, "", 0)), javaOk, "java"));

        String javaCommentTrap = "// public class FakeName\npublic class RealName { public static void main(String[] a){ System.out.println(\"OK\"); } }";
        printResult("Java (comment class trap)", service.testRun(List.of(new TestCaseRequest(null, "", "OK", false, "", 0)), javaCommentTrap, "java"));

        String javaPackageTrap = "package com.student;\npublic class Main { public static void main(String[] a){ System.out.println(\"OK\"); } }";
        printResult("Java (package declaration)", service.testRun(List.of(new TestCaseRequest(null, "", "OK", false, "", 0)), javaPackageTrap, "java"));

        printResult("Java (compile error)", service.testRun(List.of(new TestCaseRequest(null, "", "OK", false, "", 0)), "public class Main { broken }", "java"));
        printResult("Java (runtime NPE)", service.testRun(List.of(new TestCaseRequest(null, "", "OK", false, "", 0)), "public class Main { public static void main(String[] a){ String s=null; System.out.println(s.length()); } }", "java"));

        // 6. Unsupported language
        try {
            printResult("Unsupported lang (rust)", service.testRun(List.of(new TestCaseRequest(null, "", "hi", false, "", 0)), "print('hi')", "rust"));
        } catch (Exception e) {
            System.out.println("[Unsupported lang (rust)         ] EXCEPTION: " + e.getClass().getSimpleName() + ": " + e.getMessage());
        }
    }

    @Test
    public void testAdversarialAndBadScenarios() {
        System.out.println("\n==================== PART B: ADVERSARIAL / BAD SCENARIOS ====================");

        // 1. Infinite loop (TLE)
        printResult("BAD: Python infinite loop", service.testRun(List.of(new TestCaseRequest(null, "", "1", false, "", 0)), "while True:\n  pass", "python"));
        printResult("BAD: JS infinite loop", service.testRun(List.of(new TestCaseRequest(null, "", "1", false, "", 0)), "while(true){}", "javascript"));
        printResult("BAD: C infinite loop", service.testRun(List.of(new TestCaseRequest(null, "", "1", false, "", 0)), "int main(){ while(1){} return 0; }", "c"));

        // 2. Stdout flood (> 64KB pipe deadlock bug check!)
        String pyFlood = "print('A' * 200000)";
        printResult("BAD: Python 200KB stdout flood", service.testRun(List.of(new TestCaseRequest(null, "", "", false, "", 0)), pyFlood, "python"));

        // 3. Stderr flood
        String pyStderrFlood = "import sys\nsys.stderr.write('E' * 200000)\nprint('done')";
        printResult("BAD: Python 200KB stderr flood", service.testRun(List.of(new TestCaseRequest(null, "", "done", false, "", 0)), pyStderrFlood, "python"));

        // 4. Sandbox escape check (SAFE read-only check of cwd & backend application.yml existence)
        String pyEscape = "import os\nprint('CWD=' + os.getcwd() + ' | HAS_APP_YML=' + str(os.path.exists('../../src/main/resources/application.yml') or os.path.exists('src/main/resources/application.yml') or os.path.exists('../src/main/resources/application.yml')) + ' | ENV_COUNT=' + str(len(os.environ)))";
        printResult("SEC: Host FS & Env access", service.runAdhocCode(pyEscape, "python", ""));

        // 5. Waiting for stdin when none given
        printResult("BAD: Stdin EOF handling (Py)", service.testRun(List.of(new TestCaseRequest(null, "", "1", false, "", 0)), "x = input()\nprint(x)", "python"));

        // 6. Unicode / Emoji output
        printResult("EDGE: Unicode output (Py)", service.testRun(List.of(new TestCaseRequest(null, "", "hello-π-✓", false, "", 0)), "import sys; sys.stdout.reconfigure(encoding='utf-8'); print('hello-π-✓')", "python"));

        // 7. Memory spike (safe 150MB allocation in Python to confirm no cgroup/ulimit)
        String pyMem = "a = bytearray(150 * 1024 * 1024)\nprint(len(a))";
        printResult("SEC: 150MB alloc (no mem cap)", service.runAdhocCode(pyMem, "python", ""));
    }

    @Test
    public void testSteppedConcurrencyLoad() throws Exception {
        System.out.println("\n==================== PART C: CONCURRENCY LOAD BENCHMARK ====================");
        runLoadWave("Wave 1: 20 concurrent Python", 20, "python", "a, b = map(int, input().split())\nprint(a + b)", "5 7", "12");
        runLoadWave("Wave 2: 50 concurrent Python", 50, "python", "a, b = map(int, input().split())\nprint(a + b)", "5 7", "12");
        runLoadWave("Wave 3: 20 concurrent C (compile+run)", 20, "c", "#include <stdio.h>\nint main(){int a,b; scanf(\"%d %d\",&a,&b); printf(\"%d\\n\",a+b); return 0;}", "5 7", "12");
        runLoadWave("Wave 4: 20 concurrent Java (compile+run)", 20, "java", "import java.util.*; public class Main { public static void main(String[] a){ Scanner s=new Scanner(System.in); System.out.println(s.nextInt()+s.nextInt()); } }", "5 7", "12");
        runLoadWave("Wave 5: 20 concurrent JS (node)", 20, "javascript", "const fs=require('fs'); const [a,b]=fs.readFileSync(0,'utf8').trim().split(/\\s+/).map(Number); console.log(a+b);", "5 7", "12");
    }

    private void runLoadWave(String label, int concurrency, String lang, String code, String input, String expected) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(concurrency);
        CountDownLatch ready = new CountDownLatch(concurrency);
        CountDownLatch go = new CountDownLatch(1);
        List<Long> latencies = Collections.synchronizedList(new ArrayList<>());
        Map<String, AtomicInteger> statusCounts = new ConcurrentHashMap<>();
        AtomicInteger exceptions = new AtomicInteger(0);

        int threadsBefore = Thread.activeCount();
        long wallStart = System.currentTimeMillis();

        List<Future<?>> futures = new ArrayList<>();
        for (int i = 0; i < concurrency; i++) {
            futures.add(pool.submit(() -> {
                ready.countDown();
                try {
                    go.await();
                    long t0 = System.currentTimeMillis();
                    RunCodeResponse resp = service.testRun(List.of(new TestCaseRequest(null, input, expected, false, "", 0)), code, lang);
                    long dt = System.currentTimeMillis() - t0;
                    latencies.add(dt);
                    statusCounts.computeIfAbsent(resp.status(), k -> new AtomicInteger()).incrementAndGet();
                } catch (Exception e) {
                    exceptions.incrementAndGet();
                    statusCounts.computeIfAbsent("EX:" + e.getClass().getSimpleName(), k -> new AtomicInteger()).incrementAndGet();
                }
            }));
        }

        ready.await(10, TimeUnit.SECONDS);
        go.countDown();
        for (Future<?> f : futures) {
            f.get(90, TimeUnit.SECONDS);
        }
        long wallTotal = System.currentTimeMillis() - wallStart;
        pool.shutdownNow();

        Collections.sort(latencies);
        long p50 = latencies.isEmpty() ? 0 : latencies.get(latencies.size() / 2);
        long p95 = latencies.isEmpty() ? 0 : latencies.get((int) (latencies.size() * 0.95));
        long max = latencies.isEmpty() ? 0 : latencies.get(latencies.size() - 1);
        double rps = wallTotal > 0 ? (concurrency * 1000.0 / wallTotal) : 0;

        System.out.printf("[%s]%n  wall=%dms | throughput=%.2f req/s | p50=%dms p95=%dms max=%dms | statuses=%s | threadsBefore=%d threadsAfter=%d%n",
                label, wallTotal, rps, p50, p95, max, statusCounts, threadsBefore, Thread.activeCount());
    }

    @Test
    public void testAwsCluster60ConcurrentMixed() throws Exception {
        String urls = "http://18.60.232.236:2358,http://16.113.134.62:2358,"
                + "http://13.201.59.22:2358,http://13.235.245.35:2358,"
                + "http://54.88.158.28:2358,http://52.70.159.60:2358";
        CodeExecutionService awsService = new CodeExecutionService(null, null, urls, "proctor-exam-secret-2026", true, 60);

        String[][] samples = {
                {"python", "a, b = map(int, input().split())\nprint(a + b)"},
                {"javascript", "const fs=require('fs'); const [a,b]=fs.readFileSync(0,'utf8').trim().split(/\\s+/).map(Number); console.log(a+b);"},
                {"c", "#include <stdio.h>\nint main(){int a,b; scanf(\"%d %d\",&a,&b); printf(\"%d\\n\",a+b); return 0;}"},
                {"cpp", "#include <iostream>\nusing namespace std;\nint main(){int a,b; cin>>a>>b; cout<<(a+b)<<endl; return 0;}"},
                {"java", "import java.util.*; public class Main { public static void main(String[] a){ Scanner s=new Scanner(System.in); System.out.println(s.nextInt()+s.nextInt()); } }"}
        };

        int concurrency = 60;
        ExecutorService pool = Executors.newFixedThreadPool(concurrency);
        CountDownLatch ready = new CountDownLatch(concurrency);
        CountDownLatch go = new CountDownLatch(1);
        List<Long> latencies = Collections.synchronizedList(new ArrayList<>());
        Map<String, AtomicInteger> statusCounts = new ConcurrentHashMap<>();

        long wallStart = System.currentTimeMillis();
        List<Future<?>> futures = new ArrayList<>();
        for (int i = 0; i < concurrency; i++) {
            final int idx = i;
            futures.add(pool.submit(() -> {
                ready.countDown();
                try {
                    go.await();
                    String[] sample = samples[idx % samples.length];
                    long t0 = System.currentTimeMillis();
                    RunCodeResponse resp = awsService.testRun(
                            List.of(new TestCaseRequest(null, "12 30", "42", false, "", 0)),
                            sample[1], sample[0]);
                    latencies.add(System.currentTimeMillis() - t0);
                    statusCounts.computeIfAbsent(resp.status(), k -> new AtomicInteger()).incrementAndGet();
                } catch (Exception e) {
                    statusCounts.computeIfAbsent("EX:" + e.getClass().getSimpleName(), k -> new AtomicInteger()).incrementAndGet();
                }
            }));
        }

        ready.await(10, TimeUnit.SECONDS);
        go.countDown();
        for (Future<?> f : futures) {
            f.get(60, TimeUnit.SECONDS);
        }
        long wallTotal = System.currentTimeMillis() - wallStart;
        pool.shutdownNow();

        Collections.sort(latencies);
        long p50 = latencies.isEmpty() ? 0 : latencies.get(latencies.size() / 2);
        long p95 = latencies.isEmpty() ? 0 : latencies.get((int) (latencies.size() * 0.95));
        long max = latencies.isEmpty() ? 0 : latencies.get(latencies.size() - 1);
        double rps = wallTotal > 0 ? (concurrency * 1000.0 / wallTotal) : 0;

        System.out.printf("%n[LIVE 6-NODE AWS CLUSTER: 60 CONCURRENT MIXED (Py/JS/C/C++/Java)]%n"
                + "  wall=%dms | throughput=%.2f req/s | p50=%dms p95=%dms max=%dms | statuses=%s%n",
                wallTotal, rps, p50, p95, max, statusCounts);
        org.junit.jupiter.api.Assertions.assertEquals(concurrency,
                statusCounts.getOrDefault("ACCEPTED", new AtomicInteger(0)).get(),
                "All 60 concurrent mixed-language runs across 6 AWS Judge0 servers should pass!");
    }
}
