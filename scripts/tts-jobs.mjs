// Prints every line the app can speak as JSON: [{ key, text }]. Used by `npm run tts`.
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { allLines } = await server.ssrLoadModule('/src/voice/lines.ts');
const { clipKey } = await server.ssrLoadModule('/src/voice/clips.ts');
process.stdout.write(JSON.stringify(allLines().map((text) => ({ key: clipKey(text), text }))));
await server.close();
