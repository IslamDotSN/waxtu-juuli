import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const serveBin = require.resolve('serve/build/main.js');
const port = process.env.PORT || '3000';

const child = spawn(process.execPath, [serveBin, 'out', '--listen', `tcp://0.0.0.0:${port}`], {
  stdio: 'inherit',
});

child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code ?? 1);
});
