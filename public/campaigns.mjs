import { parse, suggest, fields, analyse, plan, csv } from "./campaign-math.mjs";

const $ = id => document.getElementById(id);
const show = (id, yes) => { $(id).hidden = !yes; };
const el = (tag, text) => {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
};
const fmt = n => n == null ? "—" : n.toLocaleString("en-US", { maximumFractionDigits: 1 });
const iso = d => d.toISOString().slice(0,10);
const today = new Date();
today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
today.setUTCDate(today.getUTCDate()-1);
let text = "", parsed, campaigns = [], current, page = 0, version = 0, sample = false;
const summary = [
  ["Campaign ID","Campaign name","Goal","Impressions","Start date","End date"],
  ["A01","North Bay Video",1000000,500000,"2026-03-01","2026-03-30"],
  ["A02","Juniper Audio",80000,0,"2026-03-18","2026-03-26"],
  ["A03","Fieldwork Display",120000,110000,"2026-03-01","2026-03-30"],
  ["A04","River CTV",300000,200000,"2026-03-01","2026-03-30"],
];
const daily = [["Campaign ID","Campaign","Booked impressions","Impressions","Start","End","Date"]];
for (let d=14; d<=20; d++) {
  for (const [id,name,target,volume] of [["B01","Juniper Audio",100000,d>18?0:8200],["B02","North Bay Video",240000,11000],["B03","Fieldwork Display",120000,9000]]) {
    daily.push([id,name,target,volume,"2026-03-14","2026-03-30","2026-03-"+d]);
  }
}
function download(rows, filename) {
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv(rows)], {type:"text/csv;charset=utf-8"}));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function error(message = "") {
  $("error").textContent = message;
  show("error", !!message);
  if (message) $("error").scrollIntoView({block:"nearest"});
}
function reset() {
  version++;
  text = "";
  sample = false;
  parsed = current = undefined;
  campaigns = [];
  page = 0;
  for (const id of ["list","fields","preview","stats","numbers"]) $(id).replaceChildren();
  for (const id of ["name","info","description","outcome","action","page"]) $(id).textContent = "";
  for (const node of document.querySelectorAll("input,textarea,select")) {
    if (node.tagName === "SELECT") node.selectedIndex = 0;
    else if (node.type === "checkbox") node.checked = false;
    else node.value = "";
  }
  $("through").value = iso(today);
  show("intake",true);
  for (const id of ["mapping","workspace","clear","detail"]) show(id,false);
  error();
}
$("clear").onclick = reset;
window.addEventListener("pagehide",reset);
reset();

function drawFields() {
  const isDaily = $("type").value === "daily";
  $("fields").replaceChildren();
  const guesses = suggest(parsed.headers);
  for (const [k,[label]] of Object.entries(fields)) {
    if (!isDaily && k === "day") continue;
    const field = el("label",label);
    const select = document.createElement("select");
    select.id = "map-"+k;
    select.add(new Option("Not mapped","-1"));
    parsed.headers.forEach((h,i) => select.add(new Option((i+1)+" · "+h.slice(0,100),String(i))));
    select.value = String(guesses[k]);
    field.append(select);
    $("fields").append(field);
  }
  $("confirm").checked = false;
  $("terms").textContent = isDaily
    ? "I checked the dates and mapping. Each row is one day's delivery, not a running total."
    : "I checked the dates and mapping. Each row gives one campaign's total through the selected day.";
}

function preview(auto = false) {
  error();
  $("preview").replaceChildren();
  $("fields").replaceChildren();
  show("mapping",true);
  show("clear",true);
  $("analyse").disabled = true;
  $("info").textContent = "";
  try {
    const sep = $("delimiter").value;
    parsed = parse(text,sep === "tab" ? "\t" : sep);
    const {headers,data,delimiter} = parsed;
    $("info").textContent = data.length+" records · "+headers.length+" columns · "+
      (delimiter === "\t" ? "Tab" : delimiter === ";" ? "Semicolon" : "Comma")+" separated · Preview";
    for (const [i,row] of [headers,...data.slice(0,3)].entries()) {
      const tr = document.createElement("tr");
      row.forEach((v,j) => tr.append(el(i ? "td" : "th",(i ? "" : (j+1)+" · ")+v.slice(0,100))));
      $("preview").append(tr);
    }
    if (auto) $("type").value = suggest(headers).day >= 0 ? "daily" : "summary";
    drawFields();
    $("analyse").disabled = false;
  } catch (e) { parsed = undefined; error(e.message); }
}
$("delimiter").onchange = () => preview();
$("type").onchange = () => { if (parsed) drawFields(); };
$("mapping").onchange = e => { if (e.target !== $("confirm")) $("confirm").checked = false; };
for (const [id,rows] of [["sample",summary],["daily",daily]]) {
  $(id).onclick = () => {
    reset();
    sample = true;
    text = csv(rows);
    $("through").value = "2026-03-20";
    preview(true);
    $("mapping").scrollIntoView({block:"start"});
  };
}
$("template").onclick = () => download(summary,"example-campaigns.csv");
async function openFile(file) {
  if (!file) return;
  reset();
  const token = version;
  if (file.size > 2000000) return error("File exceeds 2 MB. Split it by campaign.");
  try {
    const contents = await file.text();
    if (version !== token) return;
    text = contents;
    preview(true);
  } catch { if (version === token) error("Could not read the file."); }
}
$("file").onchange = e => openFile(e.target.files[0]);
$("drop").ondragover = e => e.preventDefault();
$("drop").ondrop = e => { e.preventDefault(); openFile(e.dataTransfer.files[0]); };

function options() {
  return { through:$("through").value, daily:$("type").value==="daily", order:$("dates").value, grouping:$("group").value };
}
$("analyse").onclick = () => {
  error();
  if (!parsed || !$("confirm").checked) return error("Review the data and confirm the report type first.");
  const map = Object.fromEntries(Object.keys(fields).map(k => [k,Number($("map-"+k)?.value ?? -1)]));
  const opt = options();
  try {
    campaigns = analyse(parsed.data,map,opt).map(c => ({...c, reviewed:false, notes:"", capacity:String(Math.floor(c.rate)), extra:"0"}));
  } catch (e) { return error(e.message); }
  $("description").textContent = (sample ? "Fictional example" : "Local report")+" · Through "+opt.through+
    (opt.daily ? " · Up to 7 recent days" : " · Flight-to-date average");
  $("search").value = "";
  $("open").checked = false;
  page = 0;
  show("workspace",true);
  show("intake",false);
  render(campaigns[0]);
  window.scrollTo(0,0);
};
$("back").onclick = () => {
  if (campaigns.some(c=>c.notes || c.reviewed || c.edited) && !window.confirm("Editing the mapping clears reviews, notes and plans. Continue?")) return;
  show("workspace",false);
  show("intake",true);
  $("confirm").checked = false;
  $("mapping").scrollIntoView();
};

function render(selected) {
  const query = $("search").value.toLowerCase().trim();
  const filtered = campaigns.filter(c => (!$("open").checked || !c.reviewed) &&
    (c.name+" "+c.id).toLowerCase().includes(query));
  const pages = Math.ceil(filtered.length/8);
  page = Math.max(0,Math.min(page,pages-1));
  const visible = filtered.slice(page*8,page*8+8);
  current = visible.includes(selected) ? selected : visible[0];
  $("prev").disabled = !page;
  $("next").disabled = page+1 >= pages;
  $("page").textContent = pages ? (page+1)+" / "+pages : "No matches";
  $("stats").replaceChildren();
  for (const [label,n] of [["Campaigns",campaigns.length],["Urgent",campaigns.filter(c=>c.priority===0).length],
    ["At risk",campaigns.filter(c=>c.priority===1).length],["Reviewed",campaigns.filter(c=>c.reviewed).length]]) {
    const div = el("div",label);
    div.append(el("strong",fmt(n)));
    $("stats").append(div);
  }
  $("list").replaceChildren();
  visible.forEach(c => {
    const button = el("button","");
    button.className = "campaign";
    button.setAttribute("aria-pressed",String(c===current));
    const label = el("strong",c.name);
    const badge = el("span",c.status);
    badge.dataset.level = c.priority;
    button.append(label,badge,el("small",(c.reviewed ? "Reviewed · " : "")+c.id+" · "+fmt(c.delivered)+" / "+fmt(c.booked)));
    button.onclick = () => {
      render(c);
      if (matchMedia("(max-width:820px)").matches) $("detail").scrollIntoView();
    };
    $("list").append(button);
  });
  const c = current;
  show("detail",!!c);
  if (!c) return;
  $("name").textContent = c.name+" · "+c.id;
  $("action").textContent = c.status+" — "+c.action;
  $("numbers").replaceChildren();
  for (const [k,v] of [["Remaining",c.remaining],["Flight days left",c.days],["Observed / day",c.window ? c.rate : null],
    ["Required / day",c.required],["Projected total",c.projected],["Projected shortfall",c.projected===null ? null : Math.max(0,c.booked-c.projected)]]) {
    const entry = el("div","");
    entry.append(el("dt",k),el("dd",fmt(v)));
    $("numbers").append(entry);
  }
  $("review").checked = c.reviewed;
  $("notes").value = c.notes;
  for (const k of ["capacity","extra"]) $(k).value = c[k];
  show("planner",c.remaining>0 && c.days>0);
  updatePlan();
}
function updatePlan() {
  error();
  const c = current;
  try {
    $("outcome").removeAttribute("role");
    c.plan = plan(c,$("capacity").valueAsNumber,$("extra").valueAsNumber);
    const {gap,extension,required} = c.plan;
    $("outcome").textContent = (gap ? fmt(gap)+" impressions still short." : "Target fits the assumed capacity.")+
      " Need "+fmt(required)+"/day. "+(extension === null ? "Zero capacity cannot recover delivery." :
      "Minimum extension from original end: "+fmt(extension)+" days.");
  } catch(e) { c.plan = null; $("outcome").setAttribute("role","alert"); $("outcome").textContent = e.message; }
}
for (const k of ["capacity","extra"]) $(k).oninput = () => {
  current[k] = $(k).value;
  current.edited = true;
  updatePlan();
};
$("notes").oninput = () => { current.notes = $("notes").value; };
$("review").onchange = () => { current.reviewed = $("review").checked; render(current); };
$("prev").onclick = () => { page--; render(); };
$("next").onclick = () => { page++; render(); };
$("search").oninput = $("open").onchange = () => { page = 0; render(); };
$("export").onclick = () => {
  const invalid = campaigns.find(c => c.edited && !c.plan);
  if (invalid) return error("Correct the recovery inputs for "+invalid.name+" before exporting.");
  error();
  download([["Through","ID","Campaign","Status","Next action","Goal","Delivered","Days left","Observed daily","Required daily","Projected total","Reviewed","Notes","Scenario capacity","Extra days","Scenario shortfall","Minimum extension"],
    ...campaigns.map(c => [options().through,c.id,c.name,c.status,c.action,c.booked,c.delivered,c.days,c.window?c.rate:null,c.required,c.projected,
      c.reviewed?"Yes":"No",c.notes,...(c.edited ? [Number(c.capacity),Number(c.extra),c.plan.gap,c.plan.extension] : ["","","",""])])],
    "campaign-actions-"+options().through+".csv");
};
