import { mentionRegex } from "./mentions";

// Shows comment text with @names highlighted
export default function MentionText({ text, members }) {
  const regex = mentionRegex(members);
  if (!regex) return <>{text}</>;

  // split() with a capture group puts the matched names at odd positions
  return (
    <>
      {text.split(regex).map((part, i) =>
        i % 2 === 1 ? (
          <span key={i} className="font-medium text-blue-600 dark:text-blue-400">
            @{part}
          </span>
        ) : (
          part
        )
      )}
    </>
  );
}