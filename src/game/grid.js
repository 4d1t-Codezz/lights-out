// Where an arrow or the D-pad leads in a grid of n cells in rows of cols: along the row or the column, round to the other end. The last row may be shorter than the others.
export function step(dir, i, n, cols) {
  const x = i % cols, row = i - x, wide = Math.min(cols, n - row), tall = Math.ceil((n - x) / cols), y = row / cols;
  if (dir === 'left' || dir === 'right') return row + ((x + (dir === 'left' ? wide - 1 : 1)) % wide);
  return x + ((y + (dir === 'up' ? tall - 1 : 1)) % tall) * cols;
}

// The same for a page of lines with different numbers of items, each line a list of item numbers. null: a line of one has nowhere to go sideways, so left and right are free to change its value.
export function walk(dir, i, lines) {
  const y = lines.findIndex((l) => l.includes(i)), line = lines[y], x = line.indexOf(i);
  if (dir === 'left' || dir === 'right') return line.length < 2 ? null : line[(x + (dir === 'left' ? line.length - 1 : 1)) % line.length];
  const to = lines[(y + (dir === 'up' ? lines.length - 1 : 1)) % lines.length]; return to[Math.floor(((x + 0.5) / line.length) * to.length - 1e-6)]; // halfway between two items: the left one
}
