# Nimble Attendance - Server

Express.js API server for the Nimble Attendance mobile app.

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment:**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` with your database credentials:
   ```
   EXTERNAL_DATABASE_URL=postgresql://user:password@host/database?sslmode=require
   SESSION_SECRET=your-random-secret
   PORT=5000
   ALLOWED_ORIGINS=http://localhost:8081,https://your-app.com
   ```

3. **Run the server:**
   ```bash
   npm run dev
   ```

## Deploy to Vercel

1. **Install Vercel CLI:**
   ```bash
   npm install -g vercel
   ```

2. **Create `vercel.json`:**
   ```json
   {
     "version": 2,
     "builds": [
       { "src": "src/index.ts", "use": "@vercel/node" }
     ],
     "routes": [
       { "src": "/(.*)", "dest": "src/index.ts" }
     ]
   }
   ```

3. **Deploy:**
   ```bash
   vercel --prod
   ```

4. **Set environment variables in Vercel:**
   - Go to your Vercel project settings
   - Add `EXTERNAL_DATABASE_URL` and `SESSION_SECRET`

## Deploy to Railway/Render

1. Push your code to GitHub
2. Connect your repository to Railway/Render
3. Set environment variables in the dashboard
4. Deploy!

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/employees` | GET | Get all employees |
| `/api/employees/:id` | GET | Get employee by ID |
| `/api/employees` | POST | Create employee |
| `/api/auth/login` | POST | Login with email & PIN |
| `/api/attendance` | GET | Get attendance records |
| `/api/attendance/checkin` | POST | Check in |
| `/api/attendance/checkout/:id` | POST | Check out |
| `/api/leave-requests` | GET/POST | Leave requests |
| `/api/wfh-requests` | GET/POST | WFH requests |
| `/api/office-settings` | GET/POST | Office location settings |
| `/api/reports/attendance` | GET | Attendance report |

## Database Schema

Run database migrations:
```bash
npm run db:push
```
