// 《任意门》Life Live · t 为原 MP3 的播放秒数。所有取样均与播放方向、帧率无关。
(() => {
  'use strict';
  const rate = 83 / 60;
  const held = 1.01 + 272 / rate;
  function beat(t) {
    // 每 4 拍一小节。最后一次合奏前的延长音和鼓花按实际落点插值。
    if (t < held) return (t - 1.01) * rate;
    if (t < 199.23) return 272 + (t - held) / (199.23 - held);
    if (t < 200.22) return 273 + (t - 199.23) / 0.99;
    if (t < 201.10) return 274 + (t - 200.22) / 0.88;
    if (t < 201.77) return 275 + (t - 201.10) / 0.67;
    return 276 + (t - 201.77) * rate;
  }
  // Only the miniature musicians use the beat grid. The stage is fixed.
  window.Rhythm = Object.freeze({beat});
})();
