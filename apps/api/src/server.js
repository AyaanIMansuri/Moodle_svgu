import { createApp } from './app.js';
import { repository, pool } from './repository.js';
import { config } from './config.js';
const app = createApp({ repo: repository, config });
const host = process.env.HOST || (config.production ? '0.0.0.0' : '127.0.0.1');
const server = app.listen(config.port, host, () => console.log(`EduLearn API: http://${host}:${config.port}`));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(async () => { await pool.end(); process.exit(0); }));
