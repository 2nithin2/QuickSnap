/**
 * EchoWish Decision OS - Premium, Ultra-Modern UI Sound Effects (Synthesized via Web Audio API)
 */

let audioCtx = null;

function getAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

/**
 * Play a high-end, subtle haptic-like tap (wooden/metallic click)
 */
export function playTapSound() {
  try {
    const ctx = getAudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    
    // Fast frequency sweep starting high for a crisp, clean haptic "tick"
    osc.frequency.setValueAtTime(2400, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.02);

    // Ultra-short envelope to sound like a click rather than a beep
    gain.gain.setValueAtTime(0.04, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.02);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.02);
  } catch (error) {
    console.warn('Audio play failed:', error);
  }
}

/**
 * Play an airy, luxurious double-harmony chime (e.g., E5 + B5 perfect fifth)
 * with a soft attack and warm decay (like a modern smart speaker chime).
 */
export function playSuccessChime() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    
    // Play two notes simultaneously for a rich, atmospheric harmony (E5 and B5)
    const frequencies = [659.25, 987.77]; 
    
    frequencies.forEach((freq, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      // Lowpass filter to keep it warm and organic
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2000, now);

      // Soft envelope: slight attack (fade-in) to avoid clicks, long warm fade-out
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.07, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.8);
    });
  } catch (error) {
    console.warn('Audio play failed:', error);
  }
}

/**
 * Play a subtle "double-tick" warning sound rather than a loud alarm
 */
export function playAlertSound() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    // Two quick, low-frequency clicks spaced 0.06s apart (like a physical haptic alert)
    const clicks = [0, 0.06];
    
    clicks.forEach((delay) => {
      const time = now + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      // Low frequency click
      osc.frequency.setValueAtTime(220, time);
      osc.frequency.exponentialRampToValueAtTime(80, time + 0.025);

      gain.gain.setValueAtTime(0.05, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.025);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(time);
      osc.stop(time + 0.025);
    });
  } catch (error) {
    console.warn('Audio play failed:', error);
  }
}
