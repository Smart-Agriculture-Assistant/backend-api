import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import { env } from './config/env.js';
import routes from './modules/index.js';
import { language } from './common/middleware/language.js';
import { notFound } from './common/middleware/notFound.js';
import { errorHandler } from './common/middleware/errorHandler.js';

const app = express();

app.set('trust proxy', env.trustProxy);

app.use(helmet());
app.use(cors());
app.use(language);
app.use(express.json({ limit: '1mb' }));
if (!env.isTest) app.use(morgan(env.isProduction ? 'combined' : 'dev'));

app.use('/api/v1', routes);

app.use(notFound);
app.use(errorHandler);

export default app;
