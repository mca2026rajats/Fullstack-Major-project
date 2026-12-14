(() => {
"use strict";
const fare=window.ClosureKit.fare, booking=window.ClosureKit.booking, limited=window.ClosureKit.rateLimiter.limitedRequest;
const $=id=>document.getElementById(id);
const from=$("from-station"), to=$("to-station"), travelClass=$("travel-class");
let toastTimer, fareRequests=0, cacheHits=0;

const toast=(message,type="")=>{
  $("toast").textContent=message;
  $("toast").className=`toast show ${type}`;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>{$("toast").className="toast"},2800);
};
const updateSummary=()=>{
  $("booking-route").textContent=from.value&&to.value?`${from.value} → ${to.value}`:"Select stations";
  $("booking-class").textContent=travelClass.value||"Select class";
};
const valid=()=>{
  if(!from.value||!to.value||!travelClass.value){toast("Please complete all journey details.","error");return false}
  if(from.value===to.value){toast("Origin and destination must be different.","error");return false}
  return true;
};

fare.stations.forEach(s=>{from.add(new Option(s,s));to.add(new Option(s,s))});
[from,to,travelClass].forEach(x=>x.addEventListener("change",updateSummary));
$("swap-stations").onclick=()=>[from.value,to.value]=[to.value,from.value];

$("fare-form").onsubmit=e=>{
  e.preventDefault(); if(!valid())return;
  const args=[from.value,to.value,travelClass.value], button=$("calculate-button");
  button.classList.add("loading"); button.disabled=true;
  setTimeout(()=>{
    const hit=fare.memoizedCalculateFare.has(...args);
    const price=fare.memoizedCalculateFare(...args);
    fareRequests++; if(hit)cacheHits++;
    $("fare-price").textContent=`₹ ${price.toLocaleString("en-IN")}`;
    $("cache-status").textContent=hit?"From cache":"Fresh calculation";
    $("cache-status").className=`cache-badge ${hit?"cached":"fresh"}`;
    $("total-requests").textContent=fareRequests;
    $("actual-calculations").textContent=fare.memoizedCalculateFare.getStats().executions;
    $("cache-hits").textContent=cacheHits;
    button.classList.remove("loading"); button.disabled=false;
    updateSummary(); toast(hit?"Fare loaded from cache.":"Fare calculated successfully.","success");
  },350);
};

$("booking-form").onsubmit=e=>{
  e.preventDefault(); if(!valid())return;
  const name=$("passenger-name").value.trim();
  if(!name){toast("Please enter the passenger name.","error");$("passenger-name").focus();return}
  const result=booking.createBooking(name,from.value,to.value,travelClass.value), count=booking.getExecutionCount();
  $("booking-count").textContent=count;
  $("booking-status").className="booking-status success";
  $("booking-status").innerHTML=`<span class="status-dot"></span><p>${count===1?"Booking confirmed":"Already booked"} — ${result}</p>`;
  toast(count===1?"Ticket booked successfully.":"This ticket is already booked.","success");
};

$("rate-demo-button").onclick=()=>{
  let accepted=0, blocked=0; console.clear(); console.log("RATE LIMIT TEST: rapid calls");
  for(let i=1;i<=5;i++){
    const r=limited(`Request-${i}`);
    r.accepted?(accepted++,console.log(`[ACCEPTED] ${r.result}`)):(blocked++,console.log("[BLOCKED] Please wait before trying again."));
  }
  setTimeout(()=>{
    const r=limited("Request-after-interval"); if(r.accepted){accepted++;console.log(`[ACCEPTED] ${r.result}`)}
    $("rate-count").textContent=`${accepted} / ${blocked}`;
    $("booking-status").className="booking-status success";
    $("booking-status").innerHTML=`<span class="status-dot"></span><p>Rate limit: ${accepted} accepted, ${blocked} blocked</p>`;
  },1100);
};

function performanceDemo(){
  const ten=[
    ["Mumbai","Pune","Sleeper"],["Mumbai","Delhi","AC 3 Tier"],["Pune","Goa","AC 2 Tier"],
    ["Delhi","Jaipur","AC 2 Tier"],["Mumbai","Nashik","Sleeper"],["Mumbai","Pune","AC 3 Tier"],
    ["Pune","Goa","Sleeper"],["Mumbai","Delhi","AC First Class"],["Delhi","Jaipur","Sleeper"],["Mumbai","Nashik","AC 2 Tier"]
  ];
  const calls=ten.concat(ten);
  fare.resetFareStats();
  let start=performance.now(); calls.forEach(a=>fare.calculateFareRaw(...a)); let rawTime=performance.now()-start;
  const rawCount=fare.getRawStats().executions;
  fare.memoizedCalculateFare.clear(); start=performance.now();
  calls.forEach(a=>fare.memoizedCalculateFare(...a)); let memoTime=performance.now()-start;
  const m=fare.memoizedCalculateFare.getStats(), saved=rawTime-memoTime;
  $("total-requests").textContent=calls.length;
  $("actual-calculations").textContent=m.executions;
  $("cache-hits").textContent=m.cacheHits;
  $("time-without").textContent=`${rawTime.toFixed(2)} ms`;
  $("time-with").textContent=`${memoTime.toFixed(2)} ms`;
  $("time-saved").textContent=`${saved.toFixed(2)} ms`;
  console.log("FARE CALCULATION COMPARISON");
  console.table([
    {Metric:"Total Calls","Without Memoize":20,"With Memoize":20},
    {Metric:"Actual Calculations","Without Memoize":rawCount,"With Memoize":m.executions},
    {Metric:"Cache Hits","Without Memoize":0,"With Memoize":m.cacheHits},
    {Metric:"Execution Time","Without Memoize":`${rawTime.toFixed(2)} ms`,"With Memoize":`${memoTime.toFixed(2)} ms`},
    {Metric:"Time Saved","Without Memoize":"-","With Memoize":`${saved.toFixed(2)} ms`}
  ]);
}

$("run-tests").onclick=async()=>{
  $("run-tests").disabled=true;
  const results=await window.ClosureKit.tests.runAllTests(), passed=results.filter(r=>r.passed).length, failed=results.length-passed;
  $("test-summary").className=`test-summary ${failed?"failure":"success"}`;
  $("test-summary").textContent=`${passed} passed · ${failed} failed · ${results.length} total`;
  $("test-results").textContent=results.map(r=>`[${r.passed?"PASS":"FAIL"}] ${r.name}`).join("\n");
  results.forEach(r=>console.log(`[${r.passed?"PASS":"FAIL"}] ${r.name}`));
  console.log(`TEST SUMMARY: ${passed} passed, ${failed} failed`);
  performanceDemo(); $("run-tests").disabled=false;
};

updateSummary(); performanceDemo();
})();
