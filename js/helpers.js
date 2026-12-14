(() => {
"use strict";
const key=(args,seen=new WeakMap())=>`[${args.map(v=>{
  if(v===null)return"null";
  if(typeof v==="object"){
    if(seen.has(v))return"object:Circular";
    seen.set(v,true);
    if(Array.isArray(v))return`array:[${v.map(x=>key([x],seen)).join(",")}]`;
    if(v instanceof Date)return`date:${v.toISOString()}`;
    return`object:{${Object.keys(v).sort().map(k=>`${k}:${typeof v[k]}:${String(v[k])}`).join(",")}}`;
  }
  return`${typeof v}:${String(v)}`;
}).join("|")}]`;

function once(fn){
  let run=false,result;
  return function(...args){if(!run){run=true;result=fn.apply(this,args)}return result};
}
function memoize(fn){
  const cache=new Map(); let executions=0,hits=0;
  const wrapped=function(...args){
    const k=key(args); if(cache.has(k)){hits++;return cache.get(k)}
    executions++; const result=fn.apply(this,args); cache.set(k,result); return result;
  };
  wrapped.getStats=()=>({executions,cacheHits:hits,cacheSize:cache.size});
  wrapped.clear=()=>{cache.clear();executions=0;hits=0};
  wrapped.has=(...args)=>cache.has(key(args));
  return wrapped;
}
function rateLimit(fn,ms){
  let last=null,accepted=0,blocked=0;
  const wrapped=function(...args){
    const now=Date.now();
    if(last===null||now-last>=ms){
      last=now;accepted++;return{accepted:true,blocked:false,result:fn.apply(this,args)};
    }
    blocked++;return{accepted:false,blocked:true,result:undefined};
  };
  wrapped.getStats=()=>({accepted,blocked});
  wrapped.reset=()=>{last=null;accepted=0;blocked=0};
  return wrapped;
}
window.ClosureKit={...window.ClosureKit,helpers:{once,memoize,rateLimit,key}};
})();
