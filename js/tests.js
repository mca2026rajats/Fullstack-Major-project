(()=>{
"use strict";
const {once,memoize,rateLimit}=window.ClosureKit.helpers;
async function runAllTests(){
  const results=[];
  const test=(name,fn)=>{try{results.push({name,passed:Boolean(fn())})}catch(e){results.push({name,passed:false})}};
  let n=0;const o=once(v=>{n++;return"first:"+v});
  test("once: first call executes",()=>o("A")==="first:A"&&n===1);
  test("once: second call does not execute",()=>o("B")==="first:A"&&n===1);
  test("once: later calls return first result",()=>o("C")==="first:A");
  let u=0;const uo=once(()=>{u++;});
  test("once: undefined result works",()=>{uo();uo();return u===1&&uo()===undefined});
  test("once: wrapped functions are independent",()=>{let a=0,b=0;const x=once(()=>++a),y=once(()=>++b);return x()==1&&y()==1&&x()==1&&y()==1&&a===1&&b===1});

  let mc=0;const m=memoize((a,b)=>{mc++;return a+b});
  test("memoize: first call calculates",()=>m(2,3)==5&&mc===1);
  test("memoize: repeated call uses cache",()=>m(2,3)==5&&mc===1);
  test("memoize: different arguments calculate",()=>m(2,4)==6&&mc===2);
  test("memoize: multiple arguments work",()=>m(10,5)==15&&mc===3);
  let ac=0;const amb=memoize((a,b)=>{ac++;return a+b});
  test("memoize: ambiguous keys are distinct",()=>amb("A,B","C")!==amb("A","B,C")&&ac===2);
  let tc=0;const typed=memoize(v=>{tc++;return typeof v});
  test("memoize: data types are distinct",()=>typed(1)==="number"&&typed("1")==="string"&&typed(true)==="boolean"&&tc===3);
  test("memoize: caches are independent",()=>{let x=0,y=0;const a=memoize(n=>{x++;return n*2}),b=memoize(n=>{y++;return n*3});a(2);a(2);b(2);b(2);return x===1&&y===1});

  let rc=0;const r=rateLimit(v=>{rc++;return v*2},100);
  test("rateLimit: first call accepted",()=>{const p=r(3);return p.accepted&&p.result===6&&rc===1});
  test("rateLimit: immediate call blocked",()=>!r(4).accepted&&rc===1);
  await new Promise(resolve=>setTimeout(resolve,120));
  test("rateLimit: interval call accepted",()=>{const p=r(5);return p.accepted&&p.result===10&&rc===2});
  test("rateLimit: timing states are independent",()=>{let a=0,b=0;const x=rateLimit(()=>++a,100),y=rateLimit(()=>++b,100);return x().accepted&&y().accepted&&!x().accepted&&a===1&&b===1});
  test("rateLimit: arguments are passed",()=>{const x=rateLimit((a,b)=>a+b,100);const p=x(7,8);return p.accepted&&p.result===15});
  return results;
}
window.ClosureKit.tests={runAllTests};
})();
