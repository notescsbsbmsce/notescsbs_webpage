// Shared course code aliases used by both the MCP server and the web Study intent parser.
export const aliases = {
  "21AI55": ["erp", "enterprise resource planning"],
  "21CS53": ["java", "java programming"],
  "21CS41": ["dbms", "database management", "database management systems"],
  "21CS31": ["dsa", "data structures", "data structures and algorithms"],
  "21CS32": ["os", "operating systems"],
  "21CS33": ["coa", "computer organization", "computer organization and architecture"],
  "21CS51": ["se", "software engineering"],
  "21CS52": ["cn", "computer networks"],
  "21CS54": ["fsd", "full stack", "full stack development"],
  "21CSL34": ["unix", "usp", "unix shell programming"],
  "21CS42": ["daa", "ada", "design and analysis of algorithms"],
  "21CS43": ["flat", "formal languages", "automata"],
  "21CS561": ["ai", "artificial intelligence"],
  "21AI64": ["ml", "machine learning"],
  "21AI651": ["genai", "generative ai"],
};

const normalize = (value) =>
  (value || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export function aliasListFor(subject) {
  const code = String(subject?.code || "").toUpperCase();
  return aliases[code] || [];
}

export function subjectMatchesQuery(subject, rawQuery, semester) {
  if (semester && subject.semesters?.order !== semester) return false;
  const q = normalize(rawQuery);
  if (!q) return true;
  const name = normalize(subject.name);
  const code = normalize(subject.code);
  if (code === q) return true;
  if (name.includes(q)) return true;

  const subjectAliases = aliasListFor(subject).map(normalize);
  if (subjectAliases.some((a) => a === q || (q.length >= 3 && a.includes(q)))) {
    return true;
  }

  const initials = name
    .split(" ")
    .filter((w) => w && !["of", "with", "and", "the", "for", "in"].includes(w))
    .map((w) => w[0])
    .join("");
  const compactQ = q.replaceAll(" ", "");
  return compactQ.length >= 2 && initials.startsWith(compactQ);
}
