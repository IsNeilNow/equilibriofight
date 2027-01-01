import { expect, it } from 'vitest';
import { unpack } from '../arte';

it('un tomo sale entero, byte por byte, aunque se descodifique a trozos', async () => {
  for (const size of [0, 1, 2, 3, 5 * 1024 * 1024 + 1]) {
    const bytes = Uint8Array.from({ length: size }, (_, i) => (i * 31 + (i >> 8)) & 255);
    let text = '';
    for (let at = 0; at < size; at += 8192) text += String.fromCharCode(...bytes.subarray(at, at + 8192));
    const back = await unpack(btoa(text));
    expect(back.length).toBe(size);
    expect(back.every((value, i) => value === bytes[i])).toBe(true);
  }
});
