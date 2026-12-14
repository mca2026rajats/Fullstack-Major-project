(() => {
  "use strict";
  const { rateLimit } = window.ClosureKit.helpers;

  function processRateLimitedRequest(requestName) {
    return `Booking request processed: ${requestName}`;
  }

  const limitedRequest = rateLimit(processRateLimitedRequest, 1000);

  window.ClosureKit.rateLimiter = { limitedRequest };
})();
