(() => {
  "use strict";
  const { once, memoize, rateLimit } = window.ClosureKit.helpers;

  async function runAllTests() {
    const results = [];

    function test(name, assertion) {
      try {
        const passed = assertion();
        results.push({ name, passed: Boolean(passed), detail: passed ? "PASS" : "FAIL" });
      } catch (error) {
        results.push({ name, passed: false, detail: `FAIL: ${error.message}` });
      }
    }

    // once() tests
    let onceCount = 0;
    const onceWrapped = once(function (value) { onceCount += 1; return `first:${value}`; });
    test("once: first call executes the original function", () => onceWrapped("A") === "first:A" && onceCount === 1);
    test("once: second call does not execute it again", () => onceWrapped("B") === "first:A" && onceCount === 1);
    test("once: subsequent calls return the stored first result", () => onceWrapped("C") === "first:A");
    let undefinedRuns = 0;
    const undefinedOnce = once(() => { undefinedRuns += 1; });
    test("once: functions returning undefined work correctly", () => {
      undefinedOnce(); undefinedOnce(); undefinedOnce();
      return undefinedRuns === 1 && undefinedOnce() === undefined;
    });
    test("once: different wrapped functions maintain independent states", () => {
      let a = 0, b = 0;
      const first = once(() => ++a);
      const second = once(() => ++b);
      return first() === 1 && first() === 1 && second() === 1 && second() === 1 && a === 1 && b === 1;
    });

    // memoize() tests
    let memoCalls = 0;
    const add = memoize((a, b) => { memoCalls += 1; return a + b; });
    test("memoize: first call calculates the result", () => add(2, 3) === 5 && memoCalls === 1);
    test("memoize: repeated call uses the cache", () => add(2, 3) === 5 && memoCalls === 1);
    test("memoize: different arguments calculate separately", () => add(2, 4) === 6 && memoCalls === 2);
    test("memoize: multiple arguments work correctly", () => add(10, 5) === 15 && memoCalls === 3);
    let ambiguousCalls = 0;
    const ambiguous = memoize((a, b) => { ambiguousCalls += 1; return `${a}|${b}`; });
    test("memoize: ambiguous comma combinations are distinguished", () =>
      ambiguous("A,B", "C") !== ambiguous("A", "B,C") && ambiguousCalls === 2
    );
    let typeCalls = 0;
    const typed = memoize(value => { typeCalls += 1; return typeof value; });
    test("memoize: different data types are handled appropriately", () =>
      typed(1) === "number" && typed("1") === "string" && typed(true) === "boolean" && typeCalls === 3
    );
    test("memoize: different memoized functions maintain independent caches", () => {
      let xCalls = 0, yCalls = 0;
      const x = memoize(n => { xCalls += 1; return n * 2; });
      const y = memoize(n => { yCalls += 1; return n * 3; });
      x(2); x(2); y(2); y(2);
      return xCalls === 1 && yCalls === 1;
    });

    // rateLimit() tests
    let rateCount = 0;
    const limited = rateLimit((value) => { rateCount += 1; return value * 2; }, 100);
    test("rateLimit: first call is accepted", () => {
      const response = limited(3);
      return response.accepted && response.result === 6 && rateCount === 1;
    });
    test("rateLimit: immediate repeated calls are blocked", () => {
      const response = limited(4);
      return !response.accepted && rateCount === 1;
    });
    await new Promise(resolve => setTimeout(resolve, 120));
    test("rateLimit: calls after the interval are accepted", () => {
      const response = limited(5);
      return response.accepted && response.result === 10 && rateCount === 2;
    });
    test("rateLimit: independent wrapped functions maintain separate timing states", () => {
      let a = 0, b = 0;
      const first = rateLimit(() => ++a, 100);
      const second = rateLimit(() => ++b, 100);
      return first().accepted && first().accepted === false && second().accepted && a === 1 && b === 1;
    });
    test("rateLimit: arguments are passed correctly", () => {
      const argumentLimit = rateLimit((a, b) => a + b, 100);
      const response = argumentLimit(7, 8);
      return response.accepted && response.result === 15;
    });

    return results;
  }

  window.ClosureKit.tests = { runAllTests };
})();
