(()=>{
"use strict";
const memoize=window.ClosureKit.helpers.memoize;
const stations=["Mumbai","Pune","Delhi","Jaipur","Goa","Nashik"];
const classes={"Sleeper":1,"AC 3 Tier":1.55,"AC 2 Tier":2.25,"AC First Class":3.1};
const distances={"Mumbai-Pune":149,"Mumbai-Delhi":1400,"Mumbai-Goa":577,"Mumbai-Nashik":167,"Mumbai-Jaipur":1148,"Pune-Delhi":1488,"Pune-Goa":457,"Pune-Nashik":209,"Pune-Jaipur":1135,"Delhi-Jaipur":280,"Delhi-Goa":1874,"Delhi-Nashik":1230,"Jaipur-Goa":1595,"Jaipur-Nashik":1074,"Goa-Nashik":740};
let rawCount=0;
function calculateFareRaw(from,to,travelClass){
  rawCount++;
  const distance=distances[`${from}-${to}`]||distances[`${to}-${from}`];
  if(!distance||!classes[travelClass])throw new Error("Invalid journey details");
  let value=distance*.18*classes[travelClass];
  for(let i=0;i<350000;i++)value+=(i%17)*.000001;
  return Math.round(value-(350000*8*.000001)/2);
}
window.ClosureKit.fare={
  stations,travelClasses:Object.keys(classes),calculateFareRaw,
  memoizedCalculateFare:memoize(calculateFareRaw),
  getRawStats:()=>({executions:rawCount}),resetFareStats:()=>rawCount=0
};
})();
