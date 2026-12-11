// Print the SFX cue tables as JSON (for scripts/measure-av-offset.py).
import { FILES, SFX, VSFX } from '../src/sfx';
const lagOf = (src: string) => Object.values(FILES).find((f) => f.src === src)!.lag;
const out = (l: typeof SFX) => l.map((c) => ({ ...c, lag: lagOf(c.src) }));
process.stdout.write(JSON.stringify({ main: out(SFX), vertical: out(VSFX) }));
