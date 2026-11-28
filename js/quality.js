/* ===== RENDER RESOLUTION (automatic, no setting) =====
   PC: sharpest picture (rendered at up to 2x and smoothed down, so it looks crisp even on a plain Full HD screen).
   Phone: the device's own pixel density, capped at 2x and never below 1.5x, so it stays sharp.
   If the device cannot keep up, the resolution steps down gradually (PC to 1x, phone to 1.5x). */
const QUAL={
 mobile:(matchMedia('(pointer:coarse)').matches||/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)),
 step:0,
 cap(){const d=devicePixelRatio||1,m=this.mobile,top=m?Math.min(d,2):Math.min(Math.max(d,1.5),2),floor=m?Math.min(d,1.5):1;return Math.max(floor,top-this.step*.5)},
 drop(){const before=this.cap();this.step++;if(this.cap()<before){if(window.applyQuality)applyQuality();return true}this.step--;return false}
};
