import {legacyDatabase} from './helpers.js';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
process.env.DB_PATH=join(mkdtempSync(join(tmpdir(),'ex15-ui-')),'legacy.db');
legacyDatabase(process.env.DB_PATH);
process.env.PORT='5195';
await import('../server/index.js');
