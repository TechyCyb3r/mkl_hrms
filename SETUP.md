# HRMS Pro - Setup Guide

## Quick Start

### 1. Install Dependencies
```bash
npm install
# or
pnpm install
```

### 2. Setup MongoDB

#### Option A: Local MongoDB
1. Install MongoDB from https://www.mongodb.com/try/download/community
2. Start MongoDB service:
   - Windows: MongoDB should start automatically as a service
   - Mac: `brew services start mongodb-community`
   - Linux: `sudo systemctl start mongod`

3. Verify MongoDB is running:
   ```bash
   mongosh
   ```
   You should see a MongoDB shell prompt.

#### Option B: MongoDB Atlas (Cloud)
1. Create account at https://www.mongodb.com/atlas
2. Create a new cluster
3. Get your connection string
4. Update `.env.local` with your Atlas URI:
   ```env
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/hrms-pro
   ```

### 3. Configure Environment Variables

Edit `.env.local` file:

```env
# Database (REQUIRED)
MONGODB_URI=mongodb://localhost:27017/hrms-pro

# JWT (REQUIRED - Change in production)
JWT_SECRET=hrms-pro-super-secret-key-2024-change-in-production
JWT_EXPIRES_IN=8h

# Server (REQUIRED)
NEXT_PUBLIC_API_URL=http://localhost:3000
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Email (OPTIONAL - For OTP and password reset)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM=HRMS Pro <noreply@hrmspro.com>

# Cloudinary (OPTIONAL - For file uploads)
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# OTP (OPTIONAL)
OTP_EXPIRY_MINUTES=10

# Rate Limiting (OPTIONAL)
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Payroll automation (REQUIRED in production)
CRON_SECRET=use-a-long-random-secret
```

### 4. Create the Initial Super Admin

Before starting the app, run the one-time setup command from the project directory:

```bash
pnpm setup:super-admin
```

The command securely prompts for the Super Admin name, email, and password (the password is not echoed). It stores a bcrypt password hash in MongoDB and creates the initial account only once. If this database contains the old seeded `admin@worksphere.com` Super Admin, the command replaces that account's credentials with the ones you enter. No fixed default Super Admin password is created automatically.

Use the entered email and password to sign in after setup. Keep the password private; it is not written to `.env.local` or printed by the command.


Vercel runs the monthly payroll job on the first day of each month. It creates the previous month's slips from weekday attendance and approved paid leave. Set the same `CRON_SECRET` in Vercel environment variables. Monthly base is annual salary / 12, prorated by payable working days (present day = 1, half day = 0.5, approved paid leave = 1); the configured monthly bonus is prorated the same way, and the attendance bonus is paid only when all working days are covered. Employees without attendance data are skipped so incomplete setup does not silently create zero-pay slips. Automatic tax, provident fund, and insurance deductions remain zero until company-specific deduction policies are configured.

### 5. Test Database Connection

Visit: http://localhost:3000/api/test

**Expected Success Response:**
```json
{
  "success": true,
  "message": "MongoDB Connected Successfully",
  "database": "hrms",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

**If you get an error:**
- Make sure MongoDB is running
- Check your MONGODB_URI in `.env.local`
- Verify MongoDB is accessible on the specified port

### 6. Run Development Server

```bash
npm run dev
# or
pnpm dev
```

Open http://localhost:3000 in your browser.

## Troubleshooting

### MongoDB Connection Issues

**Error: "MongoDB Connection Failed"**

1. **Check if MongoDB is running:**
   ```bash
   # Windows
   tasklist | findstr mongod
   
   # Mac/Linux
   ps aux | grep mongod
   ```

2. **Start MongoDB:**
   ```bash
   # Windows (if installed as service)
   net start MongoDB
   
   # Mac
   brew services start mongodb-community
   
   # Linux
   sudo systemctl start mongod
   ```

3. **Test MongoDB connection:**
   ```bash
   mongosh
   ```
   If this doesn't work, MongoDB is not running properly.

### Registration 400 Error

If registration returns 400 Bad Request:

1. **Password Requirements:**
   - Minimum 6 characters
   - No special requirements (just length)

2. **Check browser console** for detailed error messages

3. **Verify all fields are filled:**
   - First Name (min 2 characters)
   - Last Name (min 2 characters)
   - Email (valid email format)
   - Password (min 6 characters)
   - Confirm Password (must match password)

### Email Not Sending

If OTP or password reset emails are not sending:

1. **Check email configuration in `.env.local`**
2. **For Gmail:**
   - Enable 2-factor authentication
   - Generate an App Password
   - Use the App Password in SMTP_PASS
3. **Check console logs** - emails are logged when SMTP is not configured

### Port Already in Use

If port 3000 is already in use:

```bash
# Use a different port
npm run dev -- -p 3001
# or
pnpm dev -- -p 3001
```

## Project Structure

```
hrms-pro/
├── app/
│   ├── (auth)/              # Authentication pages
│   ├── api/                 # API routes
│   ├── dashboard/           # Dashboard pages
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── dashboard/           # Dashboard components
│   └── ui/                  # Reusable UI components
├── controllers/             # API controllers
├── services/                # Business logic
├── models/                  # MongoDB models
├── schemas/                 # Zod validation schemas
├── lib/                     # Utilities
├── utils/                   # Helper functions
├── .env.local               # Environment variables
└── .env.example             # Environment template
```

## Features

- ✅ User Registration with Email Verification (OTP)
- ✅ Secure Login with JWT
- ✅ Password Reset via Email
- ✅ Employee Management
- ✅ Department Management
- ✅ Attendance Tracking
- ✅ Leave Management
- ✅ Payroll Management
- ✅ And many more...

## Support

For issues or questions:
- Check the README.md
- Review console logs for errors
- Ensure all environment variables are set correctly
- Verify MongoDB is running

## Next Steps

1. ✅ Test database connection at `/api/test`
2. ✅ Register a new user
3. ✅ Verify email (check console if email not configured)
4. ✅ Login and access dashboard
5. ✅ Explore all modules
