(() => {
  "use strict";
  const helpers = window.ClosureKit.helpers;
  const fareApi = window.ClosureKit.fare;
  const bookingApi = window.ClosureKit.booking;
  const rateLimiter = window.ClosureKit.rateLimiter;

  const fareForm = document.getElementById("fare-form");
  const fromSelect = document.getElementById("from-station");
  const toSelect = document.getElementById("to-station");
  const classSelect = document.getElementById("travel-class");
  const calculateButton = document.getElementById("calculate-button");
  const farePrice = document.getElementById("fare-price");
  const cacheStatus = document.getElementById("cache-status");
  const bookingForm = document.getElementById("booking-form");
  const passengerName = document.getElementById("passenger-name");
  const bookingRoute = document.getElementById("booking-route");
  const bookingClass = document.getElementById("booking-class");
  const bookingStatus = document.getElementById("booking-status");
  const toast = document.getElementById("toast");
  let toastTimer;

  let fareRequestCount = 0;
  let cacheHitCount = 0;

  function populateStations() {
    fareApi.stations.forEach(station => {
      fromSelect.add(new Option(station, station));
      toSelect.add(new Option(station, station));
    });
  }

  function showToast(message, type = "") {
    toast.textContent = message;
    toast.className = `toast show ${type}`.trim();
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.className = "toast"; }, 2800);
  }

  function updateBookingSummary() {
    bookingRoute.textContent =
      fromSelect.value && toSelect.value ? `${fromSelect.value} → ${toSelect.value}` : "Select stations";
    bookingClass.textContent = classSelect.value || "Select class";
  }

  function validateJourney() {
    if (!fromSelect.value || !toSelect.value || !classSelect.value) {
      showToast("Please complete all journey details.", "error");
      return false;
    }
    if (fromSelect.value === toSelect.value) {
      showToast("Origin and destination must be different.", "error");
      return false;
    }
    return true;
  }

  fareForm.addEventListener("submit", event => {
    event.preventDefault();
    if (!validateJourney()) return;

    const args = [fromSelect.value, toSelect.value, classSelect.value];
    calculateButton.classList.add("loading");
    calculateButton.disabled = true;

    setTimeout(() => {
      const keyAlreadyExists = fareApi.memoizedCalculateFare.has(...args);
      const fare = fareApi.memoizedCalculateFare(...args);
      fareRequestCount += 1;
      if (keyAlreadyExists) cacheHitCount += 1;

      farePrice.textContent = `₹ ${fare.toLocaleString("en-IN")}`;
      cacheStatus.textContent = keyAlreadyExists ? "From cache" : "Fresh calculation";
      cacheStatus.className = `cache-badge ${keyAlreadyExists ? "cached" : "fresh"}`;
      updateBookingSummary();
      calculateButton.classList.remove("loading");
      calculateButton.disabled = false;
      document.getElementById("total-requests").textContent = fareRequestCount;
      document.getElementById("actual-calculations").textContent =
        fareApi.memoizedCalculateFare.getStats().executions;
      document.getElementById("cache-hits").textContent = cacheHitCount;
      showToast(keyAlreadyExists ? "Fare loaded from cache." : "Fare calculated successfully.", "success");
    }, 350);
  });

  document.getElementById("swap-stations").addEventListener("click", () => {
    const oldFrom = fromSelect.value;
    fromSelect.value = toSelect.value;
    toSelect.value = oldFrom;
  });
  [fromSelect, toSelect, classSelect].forEach(control =>
    control.addEventListener("change", updateBookingSummary)
  );

  bookingForm.addEventListener("submit", event => {
    event.preventDefault();
    if (!validateJourney()) return;
    if (!passengerName.value.trim()) {
      showToast("Please enter the passenger name.", "error");
      passengerName.focus();
      return;
    }

    const bookingResult = bookingApi.createBooking(
      passengerName.value.trim(), fromSelect.value, toSelect.value, classSelect.value
    );
    const count = bookingApi.getExecutionCount();
    document.getElementById("booking-count").textContent = count;
    bookingStatus.className = "booking-status success";
    bookingStatus.innerHTML = `<span class="status-dot"></span><p>${count === 1 ? "Booking confirmed" : "Already booked"} — ${bookingResult}</p>`;
    showToast(count === 1 ? "Ticket booked successfully." : "This ticket is already booked.", "success");
  });

  document.getElementById("rate-demo-button").addEventListener("click", () => {
    let accepted = 0;
    let blocked = 0;
    console.clear();
    console.log("RATE LIMIT TEST: rapid calls");

    for (let i = 1; i <= 5; i += 1) {
      const response = rateLimiter.limitedRequest(`Request-${i}`);
      if (response.accepted) {
        accepted += 1;
        console.log(`[ACCEPTED] ${response.result}`);
      } else {
        blocked += 1;
        console.log("[BLOCKED] Please wait before trying again.");
      }
    }

    setTimeout(() => {
      const response = rateLimiter.limitedRequest("Request-after-interval");
      if (response.accepted) {
        accepted += 1;
        console.log(`[ACCEPTED] ${response.result}`);
      }
      document.getElementById("rate-count").textContent = `${accepted} / ${blocked}`;
      bookingStatus.className = "booking-status success";
      bookingStatus.innerHTML =
        `<span class="status-dot"></span><p>Rate limit: ${accepted} accepted, ${blocked} blocked</p>`;
      showToast(`Rapid demo complete: ${accepted} accepted, ${blocked} blocked.`);
    }, 1100);
  });

  function runPerformanceDemo() {
    const preparedCalls = [
      ["Mumbai", "Pune", "Sleeper"],
      ["Mumbai", "Delhi", "AC 3 Tier"],
      ["Pune", "Goa", "AC 2 Tier"],
      ["Delhi", "Jaipur", "AC 2 Tier"],
      ["Mumbai", "Nashik", "Sleeper"],
      ["Mumbai", "Pune", "AC 3 Tier"],
      ["Pune", "Goa", "Sleeper"],
      ["Mumbai", "Delhi", "AC First Class"],
      ["Delhi", "Jaipur", "Sleeper"],
      ["Mumbai", "Nashik", "AC 2 Tier"],
      ["Mumbai", "Pune", "Sleeper"],
      ["Mumbai", "Delhi", "AC 3 Tier"],
      ["Pune", "Goa", "AC 2 Tier"],
      ["Delhi", "Jaipur", "AC 2 Tier"],
      ["Mumbai", "Nashik", "Sleeper"],
      ["Mumbai", "Pune", "AC 3 Tier"],
      ["Pune", "Goa", "Sleeper"],
      ["Mumbai", "Delhi", "AC First Class"],
      ["Delhi", "Jaipur", "Sleeper"],
      ["Mumbai", "Nashik", "AC 2 Tier"]
    ];

    const withoutStart = performance.now();
    fareApi.resetFareStats();
    preparedCalls.forEach(args => fareApi.calculateFareRaw(...args));
    const withoutTime = performance.now() - withoutStart;
    const withoutCalculations = fareApi.getRawStats().executions;

    fareApi.resetFareStats();
    fareApi.memoizedCalculateFare.clear();
    const withStart = performance.now();
    preparedCalls.forEach(args => fareApi.memoizedCalculateFare(...args));
    const withTime = performance.now() - withStart;

    const memoStats = fareApi.memoizedCalculateFare.getStats();
    const timeSaved = withoutTime - withTime;

    document.getElementById("total-requests").textContent = preparedCalls.length;
    document.getElementById("actual-calculations").textContent = memoStats.executions;
    document.getElementById("cache-hits").textContent = memoStats.cacheHits;
    document.getElementById("time-without").textContent = `${withoutTime.toFixed(2)} ms`;
    document.getElementById("time-with").textContent = `${withTime.toFixed(2)} ms`;
    document.getElementById("time-saved").textContent = `${timeSaved.toFixed(2)} ms`;

    console.log("FARE CALCULATION COMPARISON");
    console.table([
      { Metric: "Total Calls", "Without Memoize": preparedCalls.length, "With Memoize": preparedCalls.length },
      { Metric: "Actual Calculations", "Without Memoize": withoutCalculations, "With Memoize": memoStats.executions },
      { Metric: "Cache Hits", "Without Memoize": 0, "With Memoize": memoStats.cacheHits },
      { Metric: "Execution Time", "Without Memoize": `${withoutTime.toFixed(2)} ms`, "With Memoize": `${withTime.toFixed(2)} ms` },
      { Metric: "Time Saved", "Without Memoize": "-", "With Memoize": `${timeSaved.toFixed(2)} ms` }
    ]);
  }

  document.getElementById("run-tests").addEventListener("click", async () => {
    const button = document.getElementById("run-tests");
    button.disabled = true;
    const results = await window.ClosureKit.tests.runAllTests();
    const passed = results.filter(result => result.passed).length;
    const failed = results.length - passed;
    const summary = document.getElementById("test-summary");
    const output = document.getElementById("test-results");

    summary.className = `test-summary ${failed === 0 ? "success" : "failure"}`;
    summary.textContent = `${passed} passed · ${failed} failed · ${results.length} total`;
    output.textContent = results.map(result =>
      `[${result.passed ? "PASS" : "FAIL"}] ${result.name}`
    ).join("\n");

    results.forEach(result => {
      console.log(`${result.passed ? "PASS" : "FAIL"} ${result.name}`);
    });
    console.log(`TEST SUMMARY: ${passed} passed, ${failed} failed`);
    runPerformanceDemo();
    button.disabled = false;
  });

  populateStations();
  updateBookingSummary();
  runPerformanceDemo();
})();
