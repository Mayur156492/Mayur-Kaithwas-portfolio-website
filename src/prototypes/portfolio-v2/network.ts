// Two fictional snapshots share a layout so changes can be compared in place.
export const nodes = [
  [-2.55, -1.15, 0], [-1.55, -1.7, 1], [-.6, -.94, 0],
  [-2.56, .42, 1], [-1.25, .37, 0], [-.5, 1.54, 1],
  [.45, -1.56, 1], [1.42, -1.2, 0], [2.48, -.55, 1],
  [1.32, .38, 1], [2.38, 1.24, 0], [.35, .89, 0],
] as const;

export const connections = [
  [0, 1], [0, 3], [1, 2], [1, 4], [2, 6], [2, 11],
  [3, 4], [4, 5], [4, 11], [5, 11], [6, 7], [7, 8],
  [7, 9], [8, 9], [9, 10], [9, 11], [8, 10],
] as const;

export const newConnection = connections.length - 1;
export const changedNodes = new Set<number>([7, 8, 9, 10]);
