// Browser-only campaign math. Dates are whole UTC days, including both flight endpoints.
export const fields = {
  id: ["Campaign ID", "campaign id", "campaignid", "kampagnen id", "id"],
  name: ["Campaign name", "name", "campaign", "campaign name", "kampagne", "kampagnenname"],
  booked: ["Booked impressions", "goal", "booked impressions", "booked volume", "target impressions", "contracted volume", "gebuchte impressionen"],
  delivered: ["Delivered impressions", "delivered", "impressions", "delivered impressions", "delivered imps", "imps served", "impressionen", "auslieferungen", "imps"],
  start: ["Flight start", "start", "start date", "flight start", "startdatum", "campaign start date"],
  end: ["Flight end", "end", "end date", "flight end", "enddatum", "campaign end date"],
  day: ["Delivery date", "date", "day", "delivery date", "datum", "report date"],
};
export function suggest(headers) {
  const clean = headers.map(h => h.trim().toLowerCase().replace(/[_\s.-]+/g, " "));
  return Object.fromEntries(Object.entries(fields).map(([key, [, ...aliases]]) => {
    const matches = clean.flatMap((h, i) => aliases.includes(h) ? [i] : []);
    return [key, matches.length === 1 ? matches[0] : -1];
  }));
}

function requireThat(condition, message) {
  if (!condition) throw new Error(message);
}

export function parse(text, delimiter = "") {
  text = text.replace(/^\uFEFF/, "");
  requireThat(text.length <= 2000000 && !/[\u0000\uFFFD]/.test(text), "Use a UTF-8 file of up to 2 MB.");
  if (!delimiter) {
    const first = text.trimStart().split(/[\r\n]/, 1)[0].replace(/"(?:[^"]|"")*"/g, "");
    delimiter = [",", ";", "\t"].sort((a,b) => first.split(b).length - first.split(a).length)[0];
  }
  const rows = [];
  let row = [], value = "", quoted = false, closed = false, cells = 0;
  for (let i = 0; i <= text.length; i++) {
    const ch = text[i] ?? "\n";
    if (quoted) {
      if (ch !== '"') value += ch;
      else if (text[i+1] === '"') { value += '"'; i++; }
      else { quoted = false; closed = true; }
      continue;
    }
    if (ch === delimiter || ch === "\r" || ch === "\n") {
      requireThat(++cells <= 250000 && row.length < 100, "Limit the report to 100 columns and 250,000 cells.");
      row.push(value.trim());
      value = "";
      closed = false;
      if (ch !== delimiter) {
        if (row.some(Boolean)) rows.push(row);
        row = [];
        if (ch === "\r" && text[i+1] === "\n") i++;
      }
    } else if (ch === '"' && !value && !closed) quoted = true;
    else {
      requireThat(!closed && ch !== '"', "Invalid quoting near record " + (rows.length + 1) + ".");
      value += ch;
    }
  }
  requireThat(!quoted, "Unclosed quoted value.");
  const [headers, ...data] = rows;
  requireThat(headers?.length >= 2 && data.length, "Check the separator. Include a header and at least one data row.");
  requireThat(data.length <= 20000, "Use up to 20,000 data records.");
  const bad = data.findIndex(r => r.length !== headers.length);
  requireThat(bad === -1, "Record " + (bad + 2) + " has the wrong column count. Check separators and quoting.");
  return { headers, data, delimiter };
}

export function dayNumber(raw, order = "DMY") {
  let parts = raw.split(/[-./]/);
  requireThat(parts.length === 3, "Use a full calendar date.");
  if (parts[0].length !== 4) {
    if (order === "MDY") parts = [parts[2], parts[0], parts[1]];
    else parts.reverse();
  }
  requireThat(/^\d{4}-\d{1,2}-\d{1,2}$/.test(parts.join("-")), "Use a date such as 2026-03-15.");
  const [y,m,d] = parts.map(Number);
  const t = Date.UTC(y,m-1,d);
  const date = new Date(t);
  requireThat(date.getUTCFullYear() === y && date.getUTCMonth() === m-1 && date.getUTCDate() === d, "Invalid calendar date.");
  return t / 86400000;
}

function count(raw, grouping) {
  const value = raw.replace(/[\u00A0\u202F]/g," ");
  const parts = value.split(grouping);
  const grouped = /^[0-9]{1,3}$/.test(parts[0]) && parts.slice(1).every(p => /^\d{3}$/.test(p));
  const n = Number(parts.join(""));
  requireThat((/^\d+$/.test(value) || grouped) && Number.isSafeInteger(n) && n <= 1e12,
    "Expected whole impressions (0–1 trillion). Check the thousands separator.");
  return n;
}

export function analyse(rows, map, options) {
  const { daily, grouping, order } = options;
  const cutoff = dayNumber(options.through);
  requireThat(map.id >= 0 || map.name >= 0, "Map a campaign ID or a unique campaign name.");
  const used = Object.entries(map).filter(([k,v]) => v >= 0 && (daily || k !== "day")).map(([,v]) => v);
  requireThat(new Set(used).size === used.length, "Map each column only once.");
  for (const key of ["booked","delivered","start","end",...(daily ? ["day"] : [])]) {
    requireThat(map[key] >= 0, "Map " + fields[key][0] + ".");
  }
  const groups = new Map(), errors = [];
  for (const [i,row] of rows.entries()) {
    const get = k => row[map[k]] ?? "";
    try {
      const id = map.id >= 0 ? get("id") : get("name");
      const name = get("name") || id;
      requireThat(id && id.length <= 200 && name.length <= 240, "Supply a short nonempty campaign identifier.");
      const start = dayNumber(get("start"), order), end = dayNumber(get("end"), order);
      requireThat(start <= end, "Flight ends before its start.");
      const booked = count(get("booked"), grouping), delivered = count(get("delivered"), grouping);
      requireThat(booked > 0, "Booked impressions must be positive.");
      const day = daily ? dayNumber(get("day"), order) : cutoff;
      requireThat(!daily || (day >= start && day <= end && day <= cutoff), "Delivery date outside flight or after reporting cutoff.");
      requireThat(cutoff >= start || !delivered, "Delivery before the flight starts.");
      const group = groups.get(id) ?? { id, name, start, end, booked, days: new Map() };
      requireThat(group.name === name && group.start === start && group.end === end && group.booked === booked,
        "Conflicting campaign details. Check IDs, target and flight dates.");
      requireThat(!group.days.has(day), daily ? "Repeated campaign and day. Combine placements first." : "Repeated campaign. Check report type or combine placements.");
      group.days.set(day, delivered);
      groups.set(id, group);
    } catch (e) { errors.push("Record " + (i + 2) + " · " + e.message); }
    if (errors.length >= 8) break;
  }
  requireThat(!errors.length, errors.join("\n"));
  const result = [];
  for (const g of groups.values()) {
    const elapsed = Math.max(0, Math.min(g.end,cutoff) - g.start + 1);
    requireThat(!daily || g.days.size === elapsed, g.id + " · Missing days. Include every flight day through the cutoff, including explicit zeroes.");
    const delivered = [...g.days.values()].reduce((a,b) => a+b,0);
    requireThat(Number.isSafeInteger(delivered), "Campaign total exceeds the supported range.");
    const days = g.end - g.start + 1 - elapsed;
    const window = daily ? Math.min(7,elapsed) : elapsed;
    let recent = delivered;
    if (daily) {
      recent = 0;
      for (let i=0; i<window; i++) recent += g.days.get(Math.min(g.end, cutoff)-i);
    }
    const rate = window ? recent/window : 0;
    const remaining = Math.max(0, g.booked-delivered);
    const required = days ? Math.ceil(remaining/days) : null;
    const projected = elapsed ? Math.floor(delivered + rate * days) : null;
    const stalled = daily && elapsed >= 2 && g.days.get(cutoff) === 0 && g.days.get(cutoff-1) === 0;
    const [priority,status,action] =
      !elapsed ? [4,"Upcoming","Confirm launch dates and creative readiness."] :
      !remaining ? [5,"Goal met","Check delivery caps and reconcile final totals."] :
      !days ? [0,"Ended short","Reconcile the gap and discuss a makegood."] :
      stalled || !delivered ? [0,"No delivery","Check activation, tracking and creative approval."] :
      projected < g.booked ? [1,"At risk","Check inventory and targeting before adjusting delivery."] :
      projected > g.booked*1.1 ? [2,"Overpacing","Review frequency and delivery caps."] :
      [3,"On track","Monitor the next complete reporting day."];
    result.push({ id:g.id, name:g.name, booked:g.booked, delivered, remaining, days, required,
      rate, window, projected, priority, status, action });
  }
  return result.sort((a,b) => a.priority-b.priority || a.days-b.days || b.remaining-a.remaining);
}

export function plan(c, capacity, extra) {
  requireThat(Number.isInteger(capacity) && capacity >= 0 && capacity <= 1e12 &&
    Number.isInteger(extra) && extra >= 0 && extra <= 365, "Enter a whole daily capacity up to 1 trillion and 0–365 extra days.");
  const days = c.days + extra;
  const gap = Math.max(0, c.remaining - capacity*days);
  const extension = !c.remaining ? 0 : capacity ? Math.max(0,Math.ceil(c.remaining/capacity)-c.days) : null;
  return { gap, extension, required: days ? Math.ceil(c.remaining/days) : null };
}

export function csv(rows) {
  return rows.map(row => row.map(cell => {
    const s = String(cell ?? "");
    const safe = typeof cell === "string" && /^[\s\u0000-\u001f]*[=+@\-＝＋＠－]/u.test(s) ? "'" + s : s;
    return '"' + safe.replaceAll('"','""') + '"';
  }).join(",")).join("\r\n");
}
