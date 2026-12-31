const known = new WeakMap<AudioBuffer, number>();
/** Primer instante con sonido, en segundos: descuenta el silencio que añade el MP3. */
export function onsetOf(buffer: AudioBuffer): number {
  let at = known.get(buffer);
  if (at === undefined) {
    const data = buffer.getChannelData(0);
    let i = 0;
    while (i < data.length && Math.abs(data[i]!) < 0.004) i++;
    at = Math.min(0.08, i / buffer.sampleRate);
    known.set(buffer, at);
  }
  return at;
}
