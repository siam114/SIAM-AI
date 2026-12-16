import { env } from './config/env.config.js';
import app from './app.js';
import { startServer } from './utils/serverLifecycle.js';

startServer(app, env.PORT, env.NODE_ENV);
