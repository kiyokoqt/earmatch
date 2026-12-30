import { hz } from "./model.mjs";
let ctx, source, level, file, noise;
export function stop() {
  if (source) {
    source.stop();
    source.disconnect();
    source = null;
  }
}
export function volume(v) {
  if (level) level.gain.setTargetAtTime(v, ctx.currentTime, 0.015);
}
function init() {
  ctx ??= new AudioContext();
  return ctx.resume();
}
let loadVersion = 0;
export async function load(f) {
  const version = ++loadVersion;
  stop();
  if (!f) {
    file = null;
    return;
  }
  file = null;
  if (f.size > 40e6) throw Error("Choose an audio file under 40 MB.");
  await init();
  const decoded = await ctx.decodeAudioData(await f.arrayBuffer());
  if (version !== loadVersion) return false;
  file = decoded;
  return true;
}
function pink() {
  const b = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
  const a = b.getChannelData(0),
    rows = Array(14).fill(0);
  for (let i = 0; i < a.length; i++) {
    for (let k = 0; k < 14; k++)
      if (i % (1 << k) === 0) rows[k] = Math.random() - 0.5;
    a[i] = (rows.reduce((s, v) => s + v, 0) + Math.random() - 0.5) / 8;
  }
  return b;
}
let token = 0;
export function cancel() {
  token++;
  stop();
}
export async function play(gains, v, ir) {
  const id = ++token;
  stop();
  await init();
  if (id !== token) return;
  noise ??= pink();
  source = ctx.createBufferSource();
  source.buffer = ir ? noise : file || noise;
  source.loop = true;
  let node = source;
  for (let i = 0; i < gains.length; i++) {
    if (!gains[i]) continue;
    const f = ctx.createBiquadFilter();
    f.type = "peaking";
    f.frequency.value = hz[i];
    f.Q.value = 1.4;
    f.gain.value = gains[i];
    node.connect(f);
    node = f;
  }
  if (ir) {
    const conv = ctx.createConvolver();
    // Preserve left/right differences. Browser auto-normalization makes short HRIRs extremely quiet.
    conv.normalize = false;
    const channels = [ir.getChannelData(0), ir.getChannelData(1)];
    const energy = channels.map((a) => a.reduce((s, x) => s + x * x, 0));
    const scale = 1 / Math.sqrt(Math.max(...energy, 1e-9));
    for (const a of channels) for (let i = 0; i < a.length; i++) a[i] *= scale;
    conv.buffer = ir;
    node.connect(conv);
    node = conv;
  }
  level = ctx.createGain();
  level.gain.value = 0;
  node.connect(level);
  level.connect(ctx.destination);
  volume(v);
  source.start();
}
export async function demo(bytes, direction, v) {
  const id = ++token;
  stop();
  await init();
  // Decode a standalone 200-frame segment at the playback device's sample rate.
  const segment = bytes.slice(0, 844),
    view = new DataView(segment);
  view.setUint32(4, 836, true);
  view.setUint32(40, 800, true);
  new Uint8Array(segment, 44).set(
    new Uint8Array(bytes, 44 + direction * 800, 800),
  );
  const ir = await ctx.decodeAudioData(segment);
  if (id === token) await play([], v, ir);
}
