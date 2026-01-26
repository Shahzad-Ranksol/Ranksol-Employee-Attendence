# Nimble Attendance App

## Overview

This project contains two independent applications for employee attendance tracking:

1. **nimble-server** - Express.js API backend (deploy to Vercel, Railway, Render, etc.)
2. **nimble-client** - React Native/Expo mobile app (build with EAS for Play Store)

## Project Structure

```
/
├── nimble-server/          # Backend API
│   ├── src/
│   │   ├── index.ts        # Express server entry
│   │   ├── routes.ts       # API endpoints
│   │   ├── storage.ts      # Database operations
│   │   ├── db.ts           # Database connection
│   │   └── shared/schema.ts # Drizzle schema
│   ├── package.json
│   ├── tsconfig.json
│   ├── drizzle.config.ts
│   └── .env.example
│
├── nimble-client/          # Mobile App
│   ├── App.tsx
│   ├── components/
│   ├── screens/
│   ├── navigation/
│   ├── lib/
│   ├── assets/
│   ├── app.json
│   ├── eas.json
│   ├── package.json
│   └── .env.example
│
├── database_schema.sql     # SQL schema for Neon database
└── design_guidelines.md    # UI design guidelines
```

## Deployment

### Server (nimble-server)
```bash
cd nimble-server
npm install
cp .env.example .env
# Edit .env with your Neon database URL
npm run dev
```

Deploy to Vercel:
```bash
vercel --prod
```

### Client (nimble-client)
```bash
cd nimble-client
npm install
cp .env.example .env
# Edit .env with your deployed server URL
npm start
```

Build APK:
```bash
eas build --platform android
```

## Environment Variables

### nimble-server/.env
```
EXTERNAL_DATABASE_URL=postgresql://...@neon.tech/neondb
SESSION_SECRET=your-secret
PORT=5000
```

### nimble-client/.env
```
EXPO_PUBLIC_API_URL=https://your-server.vercel.app
```

## Database

Connected to Neon PostgreSQL. Admin account:
- Email: admin@ranksol.com
- PIN: 2026
