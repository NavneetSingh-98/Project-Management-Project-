const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Matches "@Full Name" for any member. Longest names come first.
export function mentionRegex(members) {
  const names = members
    .map((m) => m.name)
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map(escapeRegex);

  if (names.length === 0) return null;

  return new RegExp(
    `(?<![\\p{L}\\p{N}_])@(${names.join("|")})(?![\\p{L}\\p{N}_])`,
    "gu"
  );
}

// IDs of the members mentioned in the text
export function getMentionIds(text, members) {
  const regex = mentionRegex(members);
  if (!regex) return [];

  const found = new Set([...text.matchAll(regex)].map((match) => match[1]));
  return members.filter((m) => found.has(m.name)).map((m) => m.id);
}