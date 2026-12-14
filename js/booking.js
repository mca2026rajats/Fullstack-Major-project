(() => {
  "use strict";
  const { once } = window.ClosureKit.helpers;

  let bookingExecutionCount = 0;

  function createBooking(passengerName, from, to, travelClass) {
    bookingExecutionCount += 1;
    return `BK${Date.now().toString().slice(-7)} - ${passengerName}, ${from} → ${to}, ${travelClass}`;
  }

  const protectedBooking = once(createBooking);

  window.ClosureKit.booking = {
    createBooking: protectedBooking,
    getExecutionCount: () => bookingExecutionCount,
    resetExecutionCount: () => { bookingExecutionCount = 0; }
  };
})();
