// Where an arrow or the D-pad leads in a grid of n cells in rows of cols: along the row or the column, round to the other end. The last row may be shorter than the others.
export function step(dir, i, n, cols) {
  const x = i % cols, row = i - x, wide = Math.min(cols, n - row), tall = Math.ceil((n - x) / cols), y = row / cols;
  if (dir === 'left' || dir === 'right') return row + ((x + (dir === 'left' ? wide - 1 : 1)) % wide);
  return x + ((y + (dir === 'up' ? tall - 1 : 1)) % tall) * cols;
}
