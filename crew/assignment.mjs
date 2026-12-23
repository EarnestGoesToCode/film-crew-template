// Validate concurrent assignments before starting OpenCode. A status line on
// a ticket is the reservation, including when a review is sent back.
import { readdirSync, readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
export function ticketFiles(ticket) {
  const section = (ticket.split(/^## Files this ticket may touch.*$/m)[1] || '').split(/^(?:## |Read first)/m)[0];
  return [...section.matchAll(/^- `?([^\s`]+)/gm)].map(m => posix.normalize(m[1]));
}

export function assignment(dir, worker, id) {
  const files = readdirSync(dir).filter(name => /^T-\d{3}-.*\.md$/.test(name));
  const matches = files.filter(name => name.startsWith(id+'-'));
  if (matches.length !== 1) throw new Error('Expected exactly one ticket for '+id);
  const read = name => readFileSync(join(dir,name),'utf8');
  const ticket = read(matches[0]);
  const expected = 'Status: in progress ('+worker+')';
  if (ticket.split('\n')[0].trim() !== expected) throw new Error(id+' needs '+expected);
  const allowed = ticketFiles(ticket);
  if (!allowed.length || allowed.some(f => f.startsWith('/') || f==='..' || f.startsWith('../')))
    throw new Error('List exact project files in '+matches[0]);
  for (const name of files) {
    if (name===matches[0]) continue;
    const other=read(name);
    if (!/^Status: (in progress|review)/.test(other)) continue;
    if (other.split('\n')[0].trim()===expected) throw new Error(worker+' already owns '+name);
    const overlap=ticketFiles(other).filter(f => allowed.includes(f));
    if (overlap.length) throw new Error(name+' also reserves '+overlap.join(', '));
  }
  return {ticket,allowed};
}
