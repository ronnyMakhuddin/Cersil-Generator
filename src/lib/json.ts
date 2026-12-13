/** Pulls the first JSON object or array out of a model reply, tolerating code fences, chatter and trailing commas. */
export function extractJson<T = unknown>(text: string): T {
  let s = text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) s = fence[1].trim();
  const start = s.search(/[{[]/);
  if (start < 0) throw new Error("Balasan model tidak berisi JSON.");
  const open = s[start];
  const close = open === "{" ? "}" : "]";
  let depth = 0, inStr = false, esc = false, end = -1;
  for (let i = start; i < s.length; i++) {
    const c = s[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === open || c === (open === "{" ? "[" : "{")) depth++;
    else if (c === close || c === (close === "}" ? "]" : "}")) {
      depth--;
      if (depth === 0) { end = i; break; }
    }
  }
  const body = (end > 0 ? s.slice(start, end + 1) : s.slice(start)).replace(/,\s*([}\]])/g, "$1");
  return JSON.parse(body) as T;
}
