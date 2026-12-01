/**
 * Generates a gentle, valid WAV audio data URI for demo voice notes so
 * HTML5 <audio> playback, duration, and seeking work reliably offline.
 */
export function createDemoToneDataUri(
  frequencies: number[],
  durationSec: number
): string {
  const sampleRate = 8000;
  const numSamples = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, "RIFF");
  view.setUint32(4, 36 + numSamples * 2, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, "data");
  view.setUint32(40, numSamples * 2, true);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const progress = i / numSamples;
    const envelope =
      Math.min(1, t / 0.35) * Math.min(1, (durationSec - t) / 0.5);
    const segmentIndex = Math.min(
      frequencies.length - 1,
      Math.floor(progress * frequencies.length)
    );
    const freq = frequencies[segmentIndex] ?? 261.63;
    const sampleValue =
      (Math.sin(2 * Math.PI * freq * t) * 0.55 +
        Math.sin(2 * Math.PI * (freq * 1.5) * t) * 0.25) *
      envelope *
      0.28;
    const int16 = Math.max(-1, Math.min(1, sampleValue)) * 32767;
    view.setInt16(44 + i * 2, int16, true);
  }

  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return `data:audio/wav;base64,${btoa(binary)}`;
}
