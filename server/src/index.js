import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectDB } from './db.js';
import { initSocketHandlers } from './socket/handlers.js';
import { startCronJobs } from './cron/nightBefore.js';

// Routes
import authRoutes from './routes/auth.js';
import groupRoutes from './routes/groups.js';
import assignmentRoutes from './routes/assignments.js';
import messageRoutes from './routes/messages.js';
import aiRoutes from './routes/ai.js';
import attendanceRoutes from './routes/attendance.js';
import examRoutes from './routes/exams.js';
import gradeRoutes from './routes/grades.js';
import stickyNoteRoutes from './routes/stickynotes.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const httpServer = createServer(app);

// Allow Vite dev server on any local port (5173, 5174, 5175...)
const allowedOrigins = [
  process.env.CLIENT_URL || 'http://localhost:5173',
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://localhost:5000',
];

const io = new Server(httpServer, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Middleware
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, Postman)
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`CORS blocked: ${origin}`));
    }
  },
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: { error: 'Too many requests, please try again later.' },
});
app.use('/api/', limiter);

// Attach io to req so routes can emit events
app.use((req, _res, next) => {
  req.io = io;
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/groups', assignmentRoutes);
app.use('/api/groups', messageRoutes);
app.use('/api/groups', attendanceRoutes);
app.use('/api/groups', examRoutes);
app.use('/api/groups', stickyNoteRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/grades', gradeRoutes);

// Socket.io handlers
initSocketHandlers(io);

// 404 handler for APIs
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Serve frontend static files in production
const clientDistPath = path.join(__dirname, '../../client/dist');
app.use(express.static(clientDistPath));

// React routing fallback for non-API routes
app.get('*', (req, res) => {
  res.sendFile(path.join(clientDistPath, 'index.html'));
});

// Error handler
app.use((err, req, res, _next) => {
  console.error('Error:', err.message);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();
  httpServer.listen(PORT, () => {
    console.log(`\n🚀 ClassSync server running on http://localhost:${PORT}`);
    console.log(`🔌 Socket.io ready`);
    startCronJobs();
    console.log(`⏰ Cron job scheduled (9 PM daily)\n`);
  });
};

startServer();
