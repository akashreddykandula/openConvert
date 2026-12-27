import type { Options } from '../../types';

export type MediaKind = 'audio' | 'extract' | 'mp4-to-webm' | 'gif' | 'compress-video';

export function buildArgs(kind: MediaKind, input: string, options: Options): { args: string[]; ext: string; mime: string } {
  const audio = (format: string) => format === 'wav'
    ? { args: ['-i', input, '-vn', '-c:a', 'pcm_s16le', 'out.wav'], ext: 'wav', mime: 'audio/wav' }
    : { args: ['-i', input, '-vn', '-c:a', 'libmp3lame', '-b:a', `${Number(options.bitrate ?? 192)}k`, 'out.mp3'], ext: 'mp3', mime: 'audio/mpeg' };
  if (kind === 'audio' || kind === 'extract') return audio(String(options.format ?? 'mp3'));
  if (kind === 'mp4-to-webm') {
    return {
      args: ['-i', input, '-c:v', 'libvpx', '-crf', String(options.crf ?? 12), '-b:v', '1M', '-deadline', 'realtime', '-cpu-used', '5', '-c:a', 'libvorbis', 'out.webm'],
      ext: 'webm', mime: 'video/webm',
    };
  }
  if (kind === 'gif') {
    const filter = `fps=${Number(options.fps)},scale='min(${Number(options.width)},iw)':-2:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse`;
    return {
      args: ['-ss', String(Number(options.start) || 0), '-t', String(Number(options.duration) || 5), '-i', input, '-vf', filter, '-loop', '0', 'out.gif'],
      ext: 'gif', mime: 'image/gif',
    };
  }
  return {
    args: ['-i', input, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', String(options.crf ?? 30), '-pix_fmt', 'yuv420p', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:a', 'aac', '-b:a', '128k', 'out.mp4'],
    ext: 'mp4', mime: 'video/mp4',
  };
}
