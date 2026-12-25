import { spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
// PATH'te yoksa winget'in kurduğu yere bakar
function bul() {
  if (process.env.FFMPEG) return process.env.FFMPEG;
  const kok = join(process.env.LOCALAPPDATA ?? '', 'Microsoft/WinGet/Packages');
  if (existsSync(kok)) for (const p of readdirSync(kok).filter((x) => x.startsWith('Gyan.FFmpeg'))) for (const s of readdirSync(join(kok, p))) { const y = join(kok, p, s, 'bin/ffmpeg.exe'); if (existsSync(y)) return y; }
  return 'ffmpeg';
}
export const ffmpeg = (args) => new Promise((tamam, hata) => {
  const p = spawn(bul(), ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['ignore', 'inherit', 'inherit'] });
  p.on('error', hata); p.on('exit', (k) => (k ? hata(new Error('ffmpeg ' + k)) : tamam()));
});
