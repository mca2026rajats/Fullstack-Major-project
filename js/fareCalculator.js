(() => {
  "use strict";
  const { memoize } = window.ClosureKit.helpers;

  const stations = ["Mumbai", "Pune", "Delhi", "Jaipur", "Goa", "Nashik"];
  const classMultipliers = {
    "Sleeper": 1,
    "AC 3 Tier": 1.55,
    "AC 2 Tier": 2.25,
    "AC First Class": 3.1
  };

  const routeDistances = {
    "Mumbai-Pune": 149, "Mumbai-Delhi": 1400, "Mumbai-Goa": 577,
    "Mumbai-Nashik": 167, "Mumbai-Jaipur": 1148,
    "Pune-Delhi": 1488, "Pune-Goa": 457, "Pune-Nashik": 209,
    "Pune-Jaipur": 1135, "Delhi-Jaipur": 280, "Delhi-Goa": 1874,
    "Delhi-Nashik": 1230, "Jaipur-Goa": 1595, "Jaipur-Nashik": 1074,
    "Goa-Nashik": 740
  };

  let rawExecutionCount = 0;

  function calculateFareRaw(from, to, travelClass) {
    rawExecutionCount += 1;
    if (!routeDistances[`${from}-${to}`] && !routeDistances[`${to}-${from}`]) {
      throw new Error("No fare route is available for this journey.");
    }
    if (!classMultipliers[travelClass]) {
      throw new Error("Please select a valid travel class.");
    }

    const distance = routeDistances[`${from}-${to}`] || routeDistances[`${to}-${from}`];
    let value = distance * 0.18 * classMultipliers[travelClass];

    // Deliberately expensive enough to demonstrate memoization in browser performance tools.
    for (let i = 0; i < 350000; i += 1) {
      value += ((i % 17) * 0.000001);
    }
    value -= (350000 * 8 * 0.000001) / 2;
    return Math.round(value);
  }

  const memoizedCalculateFare = memoize(calculateFareRaw);

  function getRawStats() {
    return { executions: rawExecutionCount };
  }

  function resetFareStats() {
    rawExecutionCount = 0;
  }

  window.ClosureKit.fare = {
    stations,
    travelClasses: Object.keys(classMultipliers),
    calculateFareRaw,
    memoizedCalculateFare,
    getRawStats,
    resetFareStats
  };
})();
