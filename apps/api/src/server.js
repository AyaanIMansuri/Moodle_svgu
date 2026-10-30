import { createApp } from './app.js';
import { repository, pool } from './repository.js';
import { config } from './config.js';
const app = createApp({ repo: repository, config });
const server = app.listen(config.port, '127.0.0.1', () => console.log(`EduLearn API: http://127.0.0.1:${config.port}`));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(async () => { await pool.end(); process.exit(0); }));
