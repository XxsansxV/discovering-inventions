/**
 * Port of Python difflib.SequenceMatcher.get_matching_blocks() with no junk and autojunk=False.
 * Kept bit-for-bit compatible so word alignment matches the batch converter (REFACTOR_NOTES Appendix A).
 */
export type MatchBlock = { a: number; b: number; size: number };

export const matchingBlocks = (a: readonly string[], b: readonly string[]): MatchBlock[] => {
  const b2j = new Map<string, number[]>();
  b.forEach((item, j) => {
    const list = b2j.get(item);
    if (list) list.push(j);
    else b2j.set(item, [j]);
  });

  const longest = (alo: number, ahi: number, blo: number, bhi: number): MatchBlock => {
    let besti = alo;
    let bestj = blo;
    let bestsize = 0;
    let j2len = new Map<number, number>();
    for (let i = alo; i < ahi; i++) {
      const next = new Map<number, number>();
      for (const j of b2j.get(a[i]) ?? []) {
        if (j < blo) continue;
        if (j >= bhi) break;
        const k = (j2len.get(j - 1) ?? 0) + 1;
        next.set(j, k);
        if (k > bestsize) {
          besti = i - k + 1;
          bestj = j - k + 1;
          bestsize = k;
        }
      }
      j2len = next;
    }
    return { a: besti, b: bestj, size: bestsize };
  };

  const blocks: MatchBlock[] = [];
  const queue: Array<[number, number, number, number]> = [[0, a.length, 0, b.length]];
  while (queue.length > 0) {
    const [alo, ahi, blo, bhi] = queue.pop()!;
    const m = longest(alo, ahi, blo, bhi);
    if (m.size > 0) {
      blocks.push(m);
      if (alo < m.a && blo < m.b) queue.push([alo, m.a, blo, m.b]);
      if (m.a + m.size < ahi && m.b + m.size < bhi) queue.push([m.a + m.size, ahi, m.b + m.size, bhi]);
    }
  }
  blocks.sort((x, y) => x.a - y.a || x.b - y.b);
  // Collapse adjacent blocks, as difflib does.
  const out: MatchBlock[] = [];
  for (const m of blocks) {
    const last = out[out.length - 1];
    if (last && last.a + last.size === m.a && last.b + last.size === m.b) last.size += m.size;
    else out.push({ ...m });
  }
  return out;
};
