// One Web Audio context shared by beeps, voice clips and music. Browsers only
// let it start inside a tap, so sessions open it from their Start button.
let ctx: AudioContext | null = null;

export function audioContext(): AudioContext {
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  ctx ??= new AC();
  // 'suspended', or iOS's 'interrupted' after a call or app switch.
  if (ctx.state !== 'running') void ctx.resume().catch(() => undefined);
  return ctx;
}

export async function loadAudio(url: string): Promise<AudioBuffer> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`audio ${res.status}`);
  return audioContext().decodeAudioData(await res.arrayBuffer());
}
