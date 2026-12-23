#!/usr/bin/env node
// Always preview the current production, never an example's private models.
import { spawnSync } from 'node:child_process';
const result = spawnSync(process.execPath,['render.js','--stills'],{cwd:new URL('../',import.meta.url),stdio:'inherit'});
process.exitCode = result.status ?? 1;
