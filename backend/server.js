import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';

import authRoutes from './routes/authRoutes.js';
import resumeRoutes from './routes/resumeRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import atsRoutes from './routes/atsRoutes.js';
import templateRoutes from './routes/templateRoutes.js';
import { checkAtsServiceHealth } from './services/atsService.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:4000';

app.disable('x-powered-by');
app.set('trust proxy', 1);

// Whitelist local development and production origins
const rawOrigins = [
    'http://localhost:4000',
    'http://127.0.0.1:4000',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'https://aiceevee.vercel.app',
    FRONTEND_URL
];

const allowedOrigins = rawOrigins.filter(Boolean).map(o => o.replace(/\/$/, ''));

app.use(cors({
    origin: function (origin, callback) {
        if (!origin) return callback(null, true); // Allow server-to-server or tools like Postman
        const normalized = origin.replace(/\/$/, '');
        if (allowedOrigins.includes(normalized)) {
            return callback(null, true);
        }
        console.warn(`[CORS Warning] Request from origin ${origin} was not in whitelist`);
        return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    optionsSuccessStatus: 200
}));

app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
});

app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());

// CSRF Protection & Strict Origin Validation for state-changing requests
app.use((req, res, next) => {
    const method = req.method.toUpperCase();
    const isStateChanging = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);
    if (!isStateChanging) return next();

    const origin = req.headers.origin;
    const referer = req.headers.referer;
    const hasAuthCookie = Boolean(req.cookies?.access_token);
    const hasBearer = Boolean(req.headers.authorization && req.headers.authorization.startsWith('Bearer '));

    if (origin) {
        const normalized = origin.replace(/\/$/, '');
        if (!allowedOrigins.includes(normalized)) {
            console.warn(`[CSRF Block] Blocked ${method} ${req.path} from untrusted origin: ${origin}`);
            return res.status(403).json({ error: 'CSRF verification failed: Untrusted origin' });
        }
    } else if (hasAuthCookie && !hasBearer) {
        // Cookie-authenticated state-changing request with no Origin header
        if (referer) {
            try {
                const refererOrigin = new URL(referer).origin.replace(/\/$/, '');
                if (!allowedOrigins.includes(refererOrigin)) {
                    console.warn(`[CSRF Block] Blocked ${method} ${req.path} from untrusted referer: ${referer}`);
                    return res.status(403).json({ error: 'CSRF verification failed: Untrusted referer' });
                }
            } catch {
                return res.status(403).json({ error: 'CSRF verification failed: Malformed referer' });
            }
        } else {
            console.warn(`[CSRF Block] Blocked cookie-authenticated ${method} ${req.path} with missing Origin/Referer`);
            return res.status(403).json({ error: 'CSRF verification failed: Missing origin header' });
        }
    }

    next();
});

// Health check
app.get('/', (req, res) => {
    res.status(200).json({ status: 'ok', message: 'Local Backend Server Running' });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/resumes', resumeRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/ats', atsRoutes);
app.use('/api/templates', templateRoutes);

if (!process.env.VERCEL) {
    const server = app.listen(PORT, () => {
        console.log(`🚀 Local Backend listening on http://localhost:${PORT}`);
        console.log(`🔒 CORS allowing frontend on ${FRONTEND_URL}`);

        // Not a hard dependency check (the backend still starts fine without
        // it) — just a visible startup signal so a down ATS microservice
        // doesn't stay silently unnoticed until someone hits the feature.
        checkAtsServiceHealth().then((available) => {
            if (available) {
                console.log('✅ ATS analysis service (Python) is reachable');
            } else {
                console.warn('⚠️  ATS analysis service (Python) is NOT reachable — ATS checks will fail until it is started (see ats-service/)');
            }
        });
    });

    server.on('error', (error) => {
        if (error.code === 'EADDRINUSE') {
            console.error(`❌ Port ${PORT} is already in use. Kill the process using port ${PORT} or stop the other terminal instance.`);
            process.exit(1);
        } else {
            console.error('❌ Server error:', error);
        }
    });
}

export default app;