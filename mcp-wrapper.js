#!/usr/bin/env node
// Wrapper around `dab start --mcp-stdio` that patches the null `instructions`
// field in the MCP initialize response. DAB 1.7.92 sends "instructions":null
// which fails Claude Code's strict Zod validation expecting a string.

const { spawn } = require('child_process');

const args = process.argv.slice(2);
const child = spawn('dab', args, {
  stdio: ['pipe', 'pipe', 'inherit'],
});

process.stdin.pipe(child.stdin);

let buffer = '';

child.stdout.on('data', (chunk) => {
  buffer += chunk.toString();
  const lines = buffer.split('\n');
  buffer = lines.pop(); // keep incomplete last line

  for (const line of lines) {
    process.stdout.write(patchLine(line) + '\n');
  }
});

child.stdout.on('end', () => {
  if (buffer) process.stdout.write(patchLine(buffer));
});

child.on('exit', (code) => process.exit(code ?? 0));

function patchLine(line) {
  // DAB 1.7.92 bug: sends null for fields that must be objects or strings
  return line
    .replace(/"instructions":null/g, '"instructions":""')
    .replace(/"annotations":null/g, '"annotations":{}')
    .replace(/"_meta":null/g, '"_meta":{}');
}
