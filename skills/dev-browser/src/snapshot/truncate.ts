/**
 * Utilities for limiting the size of ARIA snapshots so that they don't
 * consume excessive LLM context window.
 */

/**
 * Truncate an ARIA snapshot at a line boundary so that the result never
 * exceeds `maxLength` characters.  A summary comment is appended indicating
 * how many lines were omitted, so the LLM knows the snapshot was cut short.
 *
 * If `snapshot` is already within `maxLength` it is returned unchanged.
 */
export function truncateSnapshot(snapshot: string, maxLength: number): string {
  if (snapshot.length <= maxLength) return snapshot;

  const lines = snapshot.split("\n");

  // Greedily include lines, stopping when the next line plus its truncation
  // notice would push us over the limit.
  let accumulated = 0;
  let cutIndex = 0;

  for (let i = 0; i < lines.length; i++) {
    const lineLength = (lines[i]!.length) + 1; // +1 for the trailing newline

    const omittedAfterThis = lines.length - (i + 1);
    const prospectiveNotice = buildNotice(omittedAfterThis, maxLength);
    // +1 accounts for the newline that will precede the notice
    const totalIfIncluded = accumulated + lineLength + 1 + prospectiveNotice.length;

    if (totalIfIncluded > maxLength) {
      // Including this line would overflow – stop here.
      break;
    }

    accumulated += lineLength;
    cutIndex = i + 1;
  }

  const omittedLines = lines.length - cutIndex;
  const notice = buildNotice(omittedLines, maxLength);
  const result = lines.slice(0, cutIndex).join("\n") + "\n" + notice;

  // Safety valve: if the notice alone is longer than maxLength (very small
  // limits), hard-truncate the result so the contract is always respected.
  if (result.length > maxLength) {
    return result.slice(0, maxLength);
  }

  return result;
}

function buildNotice(omittedLines: number, maxLength: number): string {
  return `# ... ${omittedLines} more line${omittedLines === 1 ? "" : "s"} omitted (snapshot truncated at ${maxLength} chars)`;
}
