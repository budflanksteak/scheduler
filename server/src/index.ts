import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { API_PREFIX } from '@worker-scheduler/shared';
import { errorHandler } from './middleware/errorHandler.js';
import { authRouter } from './routes/auth.js';
import { employeeRouter } from './routes/employees.js';
import { departmentRouter } from './routes/departments.js';
import { teamRouter } from './routes/teams.js';
import { qualificationRouter } from './routes/qualifications.js';
import { jobRouter } from './routes/jobs.js';
import { assignmentRouter } from './routes/assignments.js';
import { scheduleRouter } from './routes/schedule.js';
import { autoScheduleRouter } from './routes/autoSchedule.js';
import { validationRouter } from './routes/validation.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());
app.use(cookieParser());

// Health check
app.get(`${API_PREFIX}/health`, (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use(`${API_PREFIX}/auth`, authRouter);
app.use(`${API_PREFIX}/employees`, employeeRouter);
app.use(`${API_PREFIX}/departments`, departmentRouter);
app.use(`${API_PREFIX}/teams`, teamRouter);
app.use(`${API_PREFIX}/qualifications`, qualificationRouter);
app.use(`${API_PREFIX}/jobs`, jobRouter);
app.use(`${API_PREFIX}/assignments`, assignmentRouter);
app.use(`${API_PREFIX}/schedule`, scheduleRouter);
app.use(`${API_PREFIX}/auto-schedule`, autoScheduleRouter);
app.use(`${API_PREFIX}/validate`, validationRouter);

// Error handler
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

export default app;
