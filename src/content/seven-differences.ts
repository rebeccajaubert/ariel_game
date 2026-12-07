// Coordinates are measured against the full sheet, including its margins.
export const differences = [
  [[29.5, 15.9], [29.4, 63.1]], // Car silhouette on the sign
  [[45.3, 16.4], [44.4, 65.2]], // Driver’s eyes
  [[54.4, 24.3], [53.6, 73.1]], // Hand inside the curve of the tail
  [[36.3, 30.8], [35.7, 79.2]], // Side mirror
  [[85.5, 23.1], [85.1, 71.5]], // Horse’s mouth
  [[79.5, 36.7], [79.0, 85.5]], // Writing on the paper
  [[86.1, 33.4], [86.3, 82.6]], // Mouth of the person beside the car
  [[63.7, 11.9], [63.0, 60.3]], // Point on the fence next to the pillar
  [[73.4, 20.4], [72.8, 69.4]], // Loop in the horse’s harness
  [[82.1, 19.7], [81.5, 68.2]], // Strap on the horse’s cheek
  [[6.1, 42.7], [5.6, 91.0]], // Detail under the rear bumper
] as const

export const requiredDifferences = 7
