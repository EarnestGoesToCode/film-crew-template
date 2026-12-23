#!/usr/bin/env node
// Older checkouts also exposed this command at the project root.
import { pathToFileURL } from 'node:url';
import { main } from './crew/stats.mjs';
export * from './crew/stats.mjs';
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
