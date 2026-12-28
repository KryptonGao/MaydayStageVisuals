// Vocal entrances and releases, in seconds on the original MP3.
// Each row ends with the time to clear the two columns for the instrumental.
(() => {
  const times = [
    14.90, 18.10, 21.59, 28.07, 31.95, 35.43, 41.19, 49.35, 55.01, 63.28, 69.72,
    80.81, 84.16, 87.66, 94.08, 98.03, 101.41, 107.20, 115.46, 121.06, 129.26, 135.90,
    162.85, 170.98, 176.72, 184.95, 190.64, 198.92, 207.05
  ];
  if (times.length !== window.lines.length) throw Error('Timing mismatch');
  window.exportLines = window.lines.map(([,text],i) => [times[i],text.trim()]);
})();
