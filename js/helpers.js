(() => {
  "use strict";

  function serializeArgument(value, seen = new WeakMap()) {
    if (value === null) return "null";
    if (typeof value === "undefined") return "undefined";
    if (typeof value === "string") return `string:${JSON.stringify(value)}`;
    if (typeof value === "number") return `number:${Object.is(value, -0) ? "-0" : String(value)}`;
    if (typeof value === "boolean") return `boolean:${value}`;
    if (typeof value === "bigint") return `bigint:${value.toString()}`;
    if (typeof value === "symbol") return `symbol:${String(value.description)}`;
    if (typeof value === "function") return `function:${value.name || "anonymous"}`;

    if (typeof value === "object") {
      if (seen.has(value)) return "object:[Circular]";
      seen.set(value, true);
      if (Array.isArray(value)) {
        return `array:[${value.map(item => serializeArgument(item, seen)).join(",")}]`;
      }
      if (value instanceof Date) return `date:${value.toISOString()}`;
      const entries = Object.keys(value).sort().map(key =>
        `${JSON.stringify(key)}:${serializeArgument(value[key], seen)}`
      );
      seen.delete(value);
      return `object:{${entries.join(",")}}`;
    }
    return `${typeof value}:${String(value)}`;
  }

  function createArgumentKey(args) {
    if (args.length === 0) return "[]";
    return `[${args.map(arg => serializeArgument(arg)).join("|")}]`;
  }

  function once(fn) {
    if (typeof fn !== "function") throw new TypeError("once() expects a function");
    let hasRun = false;
    let firstResult;
    return function (...args) {
      if (!hasRun) {
        hasRun = true;
        firstResult = fn.apply(this, args);
      }
      return firstResult;
    };
  }

  function memoize(fn) {
    if (typeof fn !== "function") throw new TypeError("memoize() expects a function");
    const cache = new Map();
    let executions = 0;
    let cacheHits = 0;

    const memoized = function (...args) {
      const key = createArgumentKey(args);
      if (cache.has(key)) {
        cacheHits += 1;
        return cache.get(key);
      }
      executions += 1;
      const result = fn.apply(this, args);
      cache.set(key, result);
      return result;
    };

    memoized.getStats = () => ({
      executions,
      cacheHits,
      cacheSize: cache.size
    });
    memoized.clear = () => {
      cache.clear();
      executions = 0;
      cacheHits = 0;
    };
    memoized.has = (...args) => cache.has(createArgumentKey(args));
    return memoized;
  }

  function rateLimit(fn, ms) {
    if (typeof fn !== "function") throw new TypeError("rateLimit() expects a function");
    if (!Number.isFinite(ms) || ms < 0) throw new TypeError("rateLimit() expects a non-negative interval");
    let lastAcceptedTime = null;
    let accepted = 0;
    let blocked = 0;

    const limited = function (...args) {
      const now = Date.now();
      if (lastAcceptedTime === null || now - lastAcceptedTime >= ms) {
        lastAcceptedTime = now;
        accepted += 1;
        return { accepted: true, result: fn.apply(this, args), blocked: false };
      }
      blocked += 1;
      return { accepted: false, result: undefined, blocked: true };
    };

    limited.getStats = () => ({ accepted, blocked });
    limited.reset = () => {
      lastAcceptedTime = null;
      accepted = 0;
      blocked = 0;
    };
    return limited;
  }

  window.ClosureKit = window.ClosureKit || {};
  window.ClosureKit.helpers = { once, memoize, rateLimit, createArgumentKey };
})();
