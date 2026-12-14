/**
 * Pulls the first JSON object or array out of a model reply, tolerating <think> blocks, code fences,
 * chatter around it, trailing commas, and a reply that was cut off before the JSON closed.
 */
export function extractJson<T = unknown>(text: string): T {
  let s = text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)(```|$)/i);
  if (fence && /[{[]/.test(fence[1])) s = fence[1].trim();
  const start = s.search(/[{[]/);
  if (start < 0) throw new Error("Balasan model tidak berisi JSON.");

  const stack: string[] = [];
  let inStr = false, esc = false, end = -1;
  for (let i = start; i < s.length; i++) {
    const c = s[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === "{" || c === "[") stack.push(c === "{" ? "}" : "]");
    else if (c === "}" || c === "]") {
      stack.pop();
      if (stack.length === 0) { end = i; break; }
    }
  }
  const clean = (b: string) => b.replace(/,\s*([}\]])/g, "$1");
  if (end > 0) return JSON.parse(clean(s.slice(start, end + 1))) as T;
  return JSON.parse(repairTruncated(s.slice(start), inStr, stack)) as T;
}

/** Closes a JSON text that stopped mid-way: ends the open string, drops a dangling key or comma, closes brackets. */
function repairTruncated(body: string, inStr: boolean, stack: string[]) {
  let b = body;
  if (inStr) b = b.replace(/\\$/, "") + '"';
  b = b.replace(/\s+$/, "");
  // `"key":` with no value, or `"key"` alone inside an object, or a trailing comma
  for (let i = 0; i < 3; i++) {
    const before = b;
    b = b.replace(/,\s*$/, "").replace(/[{,]\s*"[^"]*"\s*:?\s*$/, (m) => (m.startsWith("{") ? "{" : ""));
    b = b.replace(/:\s*$/, ": null");
    if (b === before) break;
  }
  return b.replace(/,\s*([}\]])/g, "$1") + stack.reverse().join("");
}
