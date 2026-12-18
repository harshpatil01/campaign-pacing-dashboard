import test from "node:test";
import assert from "node:assert/strict";
import { analyse, parse, suggest, dayNumber, plan, csv } from "../public/campaign-math.mjs";

const header = "Campaign,Goal,Impressions,Start,End";
const example = "Video,1000000,500000,2026-03-01,2026-03-30";
const daily = header+",Date\n";
const dates = ["2026-03-01","2026-03-02","2026-03-03"];
function run(text, overrides={}) {
  const {headers,data} = parse(text);
  return analyse(data,suggest(headers),{through:"2026-03-20",grouping:",",order:"DMY",daily:false,...overrides});
}
const flight = (totals) => daily+totals.map((v,i)=>example.replace("500000",v)+","+dates[i]).join("\n");
const opt = {through:dates[2],daily:true};
test("summary uses inclusive dates and lifetime average",()=>{
  const [c] = run(header+"\n"+example);
  assert.deepEqual([c.days,c.rate,c.required,c.projected,c.status],[10,25000,50000,750000,"At risk"]);
  assert.deepEqual(plan(c,45000,0),{required:50000,gap:50000,extension:2});
  assert.equal(plan(c,45000,2).gap,0);
  assert.equal(plan(c,0,2).extension,null);
  assert.throws(()=>plan(c,NaN,1));
  assert.throws(()=>plan(c,50000,-1));
});
test("German headers, BOM and thousands",()=>{
  const [c] = run("\ufeffKampagne;Gebuchte Impressionen;Auslieferungen;Startdatum;Enddatum\r\nA;10.000;2.300;01.03.2026;31.03.2026",{grouping:"."});
  assert.equal(c.delivered,2300);
});
test("quoted delimiters, newlines, quotes and tab files",()=>{
  assert.equal(parse('ID,Name\n1,"A, ""B""\nvideo"').data[0][1],'A, "B"\nvideo');
  assert.equal(parse('a\tb\n1\t2').delimiter,"\t");
  assert.throws(()=>parse('a,b\n1,"x'));
  assert.throws(()=>parse('a,b\n1,2,3'));
});
test("reject invalid dates, reversed dates and ambiguous numbers",()=>{
  assert.throws(()=>dayNumber("2026-02-29"));
  assert.equal(dayNumber("03/20/2026","MDY"),dayNumber("2026-03-20"));
  for (const bad of ["-1","1.5","50,000","", "9e6"]) assert.throws(()=>run(header+"\n"+example.replace("500000",bad)));
  assert.throws(()=>run(header+"\n"+example.replace("03-01","03-31")));
});
test("no double counting of goals or duplicate records",()=>{
  const [c]=run(flight([50,100,150]),opt);
  assert.equal(c.booked,1000000);
  assert.equal(c.delivered,300);
  assert.throws(()=>run(header+"\n"+example+"\n"+example),/Repeated/);
  assert.throws(()=>run(flight([1,2,3]).replace(dates[2],dates[1]),opt),/Repeated/);
  assert.throws(()=>run(flight([1,2,3]).replace("1000000","900000"),opt),/Conflicting/);
  assert.throws(()=>run(flight([1,2]),opt),/Missing days/);
});
test("zero days differ from missing days",()=>{
  assert.equal(run(flight([100,0,0]),opt)[0].status,"No delivery");
  assert.equal(run(flight([100,0,1]),opt)[0].status,"At risk");
});
test("last seven daily increments determine forecast",()=>{
  const rows=Array.from({length:8},(_,i)=>example.replace("500000",i?"100":"7000")+",2026-03-0"+(i+1));
  assert.equal(run(daily+rows.reverse().join("\n"),{daily:true,through:"2026-03-08"})[0].rate,100);
});
test("campaign boundaries and priority",()=>{
  const s=header+"\n"+example;
  assert.equal(run(s,{through:"2026-03-30"})[0].status,"Ended short");
  assert.equal(run(s.replace("500000","0"),{through:"2026-02-28"})[0].status,"Upcoming");
  assert.equal(run(s.replace("500000","1100000"))[0].status,"Goal met");
  assert.equal(run(s+"\n"+example.replace("Video","Other").replace("500000","0"))[0].name,"Other");
});
test("spreadsheet formula prefixes are neutralised on export",()=>{
  assert.equal(csv([["=3+2","A,B",'a"b'," @foo"]]),'"\'=3+2","A,B","a""b","\' @foo"');
});
