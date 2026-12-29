# 🏢 HRMS Pro - Enterprise HR Management System

<div align="center">

![Next.js](https://img.shields.io/badge/Next.js-15.0-black?style=for-the-badge&logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React-19.0-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-6.0-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-3.4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-20.0-339933?style=for-the-badge&logo=node.js&logoColor=white)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)
[![Maintenance](https://img.shields.io/badge/Maintained-Yes-green.svg)](https://github.com/TechyCyb3r/worksphere_hrms)

### ⭐ Star us on GitHub — it helps!

</div>

---

## 📋 Table of Contents

- [Overview](#overview)
- [✨ Features](#features)
- [🛠️ Tech Stack](#tech-stack)
- [🚀 Quick Start](#quick-start)
- [📦 Installation](#installation)
- [⚙️ Configuration](#configuration)
- [📁 Project Structure](#project-structure)
- [🎨 Design System](#design-system)
- [🔒 Security](#security)
- [📊 API Documentation](#api-documentation)
- [🧪 Testing](#testing)
- [🚢 Deployment](#deployment)
- [🤝 Contributing](#contributing)
- [📝 License](#license)
- [💬 Support](#support)
- [🗺️ Roadmap](#roadmap)

---

## 🎯 Overview

**HRMS Pro** is a comprehensive, enterprise-grade Human Resource Management System designed to streamline and automate HR operations. Built with modern technologies and best practices, it provides a complete solution for managing employees, attendance, payroll, recruitment, performance, and more.

### 🎯 Key Highlights

- 🚀 **Modern Stack**: Next.js 15 with React 19 and TypeScript
- 🎨 **Premium UI**: Beautiful, responsive design with Tailwind CSS v4
- 🔐 **Enterprise Security**: JWT, HTTP-only cookies, role-based access
- 📱 **Fully Responsive**: Works seamlessly on desktop, tablet, and mobile
- ⚡ **Lightning Fast**: Optimized performance with Next.js App Router
- 🎯 **Production Ready**: Battle-tested architecture with 15+ modules

---

## ✨ Features

### 🔐 Authentication & Authorization
- ✅ Email verification with OTP
- ✅ Secure JWT-based authentication
- ✅ Password reset functionality
- ✅ HTTP-only cookies for enhanced security
- ✅ Role-based access control (Super Admin, Admin, HR, Employee)
- ✅ Password hashing with bcrypt
- ✅ Rate limiting and brute force protection

### 👥 Employee Management
- ✅ Complete employee lifecycle management
- ✅ Auto-generated employee IDs
- ✅ Profile image upload with Cloudinary
- ✅ Department and designation management
- ✅ Salary structure configuration
- ✅ Employee search and filtering
- ✅ Bulk operations support

### 📅 Attendance Management
- ✅ Check-in/Check-out tracking
- ✅ Automatic working hours calculation
- ✅ Late entry and early exit detection
- ✅ Attendance calendar view
- ✅ Attendance reports and analytics
- ✅ Geo-location support (optional)

### 🏖️ Leave Management
- ✅ Multi-type leave system
- ✅ Leave application workflow
- ✅ Manager approval/rejection
- ✅ Leave balance tracking
- ✅ Leave history and reports
- ✅ Calendar integration

### 💰 Payroll Management
- ✅ Automated salary processing
- ✅ Allowances and deductions management
- ✅ Tax calculations
- ✅ Payslip generation
- ✅ PDF download support
- ✅ Salary history tracking

### 📢 Announcements
- ✅ Company-wide announcements
- ✅ Department-specific announcements
- ✅ Priority levels
- ✅ Scheduled publishing
- ✅ Read receipts

### 📋 Task Management
- ✅ Task assignment and tracking
- ✅ Due date management
- ✅ Priority levels
- ✅ Progress tracking
- ✅ Team collaboration

### 🔔 Notifications
- ✅ Real-time notifications
- ✅ Email notifications
- ✅ Push notifications support
- ✅ Notification preferences
- ✅ Mark as read/unread

### 🎯 Recruitment
- ✅ Job posting management
- ✅ Applicant tracking system
- ✅ Resume parsing
- ✅ Interview scheduling
- ✅ Candidate evaluation

### 📈 Performance Management
- ✅ Performance review cycles
- ✅ Goal setting and tracking
- ✅ 360-degree feedback
- ✅ Performance metrics
- ✅ Improvement plans

### 📄 Document Management
- ✅ Secure document storage
- ✅ Cloudinary integration
- ✅ Document categories
- ✅ Access control
- ✅ Version control

### 🎁 Asset Management
- ✅ Asset tracking
- ✅ Assignment history
- ✅ Maintenance scheduling
- ✅ Asset reports

### 📊 Reports & Analytics
- ✅ Comprehensive dashboards
- ✅ Custom reports
- ✅ Data visualization with Recharts
- ✅ Export to PDF/Excel
- ✅ Real-time analytics

### 🎨 Additional Features
- ✅ Holiday calendar management
- ✅ User profile management
- ✅ Settings and preferences
- ✅ Dark/Light theme support
- ✅ Multi-language support (ready)
- ✅ Responsive sidebar navigation
- ✅ Toast notifications with Sonner

---

## 🛠️ Tech Stack

### Frontend
| Technology | Version | Purpose |
|------------|---------|---------|
| **Next.js** | 15.0 | React framework with App Router |
| **React** | 19.0 | UI library |
| **TypeScript** | 5.0 | Type safety |
| **Tailwind CSS** | 3.4 | Utility-first CSS framework |
| **shadcn/ui** | Latest | Premium UI components |
| **Framer Motion** | 11.0 | Animations and transitions |
| **Lucide React** | Latest | Beautiful icons |
| **React Hook Form** | 7.0 | Form management |
| **Zod** | 3.0 | Schema validation |
| **Zustand** | 4.0 | State management |
| **Axios** | 1.6 | HTTP client |
| **Recharts** | 2.0 | Data visualization |
| **TanStack Table** | 8.0 | Table management |
| **Sonner** | 1.0 | Toast notifications |
| **date-fns** | 3.0 | Date manipulation |
| **next-themes** | 0.3 | Theme management |

### Backend
| Technology | Version | Purpose |
|------------|---------|---------|
| **Next.js Route Handlers** | 15.0 | API endpoints |
| **MongoDB** | 6.0 | Database |
| **Mongoose** | 8.0 | MongoDB ODM |
| **JWT** | 9.0 | Authentication |
| **Nodemailer** | 6.0 | Email service |
| **Cloudinary** | 1.0 | File uploads |
| **bcryptjs** | 2.0 | Password hashing |
| **Zod** | 3.0 | Input validation |

---

## 🚀 Quick Start

Get up and running in less than 5 minutes!

### Prerequisites

Before you begin, ensure you have the following installed:
- **Node.js** 18+ ([Download](https://nodejs.org/))
- **MongoDB** ([Download](https://www.mongodb.com/try/download/community))
- **npm** or **pnpm** package manager

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/TechyCyb3r/worksphere_hrms.git
cd worksphere_hrms

# 2. Install dependencies
npm install
# or
pnpm install

# 3. Set up environment variables
cp .env.example .env.local

# 4. Configure your environment (see Configuration section)

# 5. Run the development server
npm run dev
# or
pnpm dev
```

🎉 **Open [http://localhost:3000](http://localhost:3000) in your browser to see HRMS Pro in action!**

---

## ⚙️ Configuration

### Environment Variables

Create a `.env.local` file in the root directory:

```env
# ============================================
# Database Configuration
# ============================================
MONGODB_URI=mongodb://localhost:27017/hrms-pro

# ============================================
# JWT Configuration
# ============================================
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=8h

# ============================================
# Application URLs
# ============================================
NEXT_PUBLIC_API_URL=http://localhost:3000
NEXT_PUBLIC_APP_URL=http://localhost:3000

# ============================================
# Email Configuration (Nodemailer)
# ============================================
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM=HRMS Pro <noreply@hrmspro.com>

# ============================================
# Cloudinary Configuration (File Uploads)
# ============================================
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# ============================================
# OTP Configuration
# ============================================
OTP_EXPIRY_MINUTES=10

# ============================================
# Rate Limiting
# ============================================
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### Email Configuration

#### Gmail Setup
1. Enable 2-factor authentication on your Google account
2. Generate an App Password: [Google App Passwords](https://myaccount.google.com/apppasswords)
3. Use the App Password in `.env.local`

#### Other Email Providers
Update `SMTP_HOST`, `SMTP_PORT`, and `SMTP_SECURE` for your provider:
- **SendGrid**: `smtp.sendgrid.net`, port `587`
- **Mailgun**: `smtp.mailgun.org`, port `587`
- **AWS SES**: `email-smtp.region.amazonaws.com`, port `587`

---

## 📁 Project Structure

```
worksphere_hrms/
├── app/                          # Next.js App Router
│   ├── (auth)/                   # Authentication pages
│   │   ├── login/
│   │   ├── register/
│   │   ├── forgot-password/
│   │   ├── reset-password/
│   │   └── verify-otp/
│   ├── api/                      # API routes
│   │   ├── auth/
│   │   ├── employees/
│   │   ├── departments/
│   │   ├── attendance/
│   │   ├── leaves/
│   │   ├── payroll/
│   │   └── ...
│   ├── dashboard/                # Dashboard pages
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── employees/
│   │   ├── departments/
│   │   └── ...
│   ├── layout.tsx
│   ├── page.tsx
│   └── globals.css
│
├── components/                   # React components
│   ├── auth/                     # Auth components
│   ├── dashboard/                # Dashboard components
│   │   ├── sidebar.tsx
│   │   └── header.tsx
│   └── ui/                       # Reusable UI components
│
├── controllers/                  # API controllers
│   ├── admin/
│   ├── auth/
│   ├── employee/
│   ├── attendance/
│   └── ...
│
├── services/                     # Business logic layer
│   ├── admin/
│   ├── auth/
│   ├── employee/
│   └── ...
│
├── models/                       # MongoDB models
│   ├── User.ts
│   ├── Employee.ts
│   ├── Attendance.ts
│   ├── Leave.ts
│   ├── Payroll.ts
│   └── ...
│
├── schemas/                      # Zod validation schemas
│   ├── auth.schema.ts
│   ├── employee.schema.ts
│   └── ...
│
├── lib/                          # Utilities and configurations
│   ├── mongodb.ts
│   ├── auth.ts
│   ├── jwt.ts
│   ├── nodemailer.ts
│   ├── cloudinary.ts
│   └── utils.ts
│
├── utils/                        # Helper functions
│   ├── format.ts
│   ├── hash.ts
│   ├── pagination.ts
│   └── email/
│
├── constants/                    # App constants
│   ├── app.ts
│   ├── auth.ts
│   ├── navigation.ts
│   └── role.ts
│
├── store/                        # Zustand stores
│   └── auth-store.ts
│
├── types/                        # TypeScript types
│   └── index.ts
│
├── public/                       # Static assets
│   ├── file.svg
│   ├── globe.svg
│   ├── next.svg
│   ├── vercel.svg
│   └── window.svg
│
├── middleware.ts                 # Next.js middleware
├── next.config.ts                # Next.js configuration
├── tailwind.config.ts            # Tailwind configuration
├── tsconfig.json                 # TypeScript configuration
├── package.json
├── README.md
└── SETUP.md
```

---

## 🎨 Design System

### Design Principles
- **Modern & Clean**: Inspired by WordPress admin dashboard
- **Professional**: Light theme with blue accents
- **Responsive**: Mobile-first approach
- **Accessible**: WCAG 2.1 compliant
- **Consistent**: Design tokens and component library

### Color Palette
- **Primary**: Blue (#3B82F6)
- **Secondary**: Gray (#6B7280)
- **Success**: Green (#10B981)
- **Warning**: Yellow (#F59E0B)
- **Danger**: Red (#EF4444)
- **Background**: White & Light Gray

### Typography
- **Font Family**: Inter (Google Fonts)
- **Headings**: Bold, clear hierarchy
- **Body**: Readable, optimized for screens

### Components
- Built with **shadcn/ui** for consistency
- Custom animations with **Framer Motion**
- Toast notifications with **Sonner**
- Data tables with **TanStack Table**
- Charts with **Recharts**

---

## 🔒 Security

### Authentication & Authorization
- ✅ **JWT-based authentication** with secure token handling
- ✅ **HTTP-only cookies** to prevent XSS attacks
- ✅ **Password hashing** with bcrypt (12 rounds)
- ✅ **Role-based access control** (RBAC)
- ✅ **Protected routes** with middleware

### Data Protection
- ✅ **Input validation** with Zod schemas
- ✅ **SQL injection prevention** (Mongoose sanitization)
- ✅ **XSS protection** with React's built-in escaping
- ✅ **CSRF protection** with SameSite cookies
- ✅ **Rate limiting** to prevent brute force attacks

### Best Practices
- ✅ Environment variables for sensitive data
- ✅ Secure headers with Next.js
- ✅ Regular security audits
- ✅ Dependency updates
- ✅ Error handling without data leakage

---

## 📊 API Documentation

### Base URL
```
http://localhost:3000/api
```

### Authentication
All protected endpoints require a valid JWT token in the HTTP-only cookie.

### Main Endpoints

#### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password
- `POST /api/auth/verify-otp` - Verify OTP

#### Employees
- `GET /api/employees` - Get all employees
- `GET /api/employees/:id` - Get employee by ID
- `POST /api/employees` - Create employee
- `PUT /api/employees/:id` - Update employee
- `DELETE /api/employees/:id` - Delete employee

#### Attendance
- `POST /api/attendance/check-in` - Check in
- `POST /api/attendance/check-out` - Check out
- `GET /api/attendance` - Get attendance records
- `GET /api/attendance/summary` - Get attendance summary

#### Leaves
- `GET /api/leaves` - Get all leaves
- `POST /api/leaves` - Apply for leave
- `PUT /api/leaves/:id/approve` - Approve leave
- `PUT /api/leaves/:id/reject` - Reject leave

#### Payroll
- `GET /api/payroll` - Get payroll records
- `POST /api/payroll` - Create payroll
- `GET /api/payroll/:id/slip` - Download payslip

> 📖 **For complete API documentation, visit `/api/docs` when running the server.**

---

## 🧪 Testing

### Run Tests
```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Run E2E tests
npm run test:e2e
```

### Test Coverage
- ✅ Unit tests for controllers and services
- ✅ Integration tests for API endpoints
- ✅ E2E tests for critical user flows
- ✅ Security tests for authentication

---

## 🚢 Deployment

### Deploy to Vercel (Recommended)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/TechyCyb3r/worksphere_hrms)

1. Click the button above
2. Configure environment variables
3. Deploy!

### Deploy to Other Platforms

#### Netlify
```bash
# Build the project
npm run build

# Deploy the .next folder
```

#### AWS / DigitalOcean / Custom Server
```bash
# Build the project
npm run build

# Start the production server
npm start
```

### Environment Variables for Production
```env
NODE_ENV=production
MONGODB_URI=your-production-mongodb-uri
JWT_SECRET=your-super-secure-jwt-secret
# ... other variables
```

---

## 🤝 Contributing

We welcome contributions! Here's how you can help:

### How to Contribute

1. **Fork the repository**
   ```bash
   git clone https://github.com/TechyCyb3r/worksphere_hrms.git
   ```

2. **Create a feature branch**
   ```bash
   git checkout -b feature/amazing-feature
   ```

3. **Commit your changes**
   ```bash
   git add .
   git commit -m 'Add amazing feature'
   ```

4. **Push to the branch**
   ```bash
   git push origin feature/amazing-feature
   ```

5. **Open a Pull Request**

### Contribution Guidelines
- Follow the existing code style
- Write meaningful commit messages
- Add tests for new features
- Update documentation as needed
- Be respectful and constructive

---

## 📝 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details.

```
MIT License

Copyright (c) 2024 HRMS Pro

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.
```

---

## 💬 Support

### Get Help

- 📧 **Email**: support@hrmspro.com
- 🐛 **Issues**: [GitHub Issues](https://github.com/TechyCyb3r/worksphere_hrms/issues)
- 💬 **Discussions**: [GitHub Discussions](https://github.com/TechyCyb3r/worksphere_hrms/discussions)
- 📖 **Documentation**: [Full Documentation](https://hrmspro-docs.vercel.app)

### Community
- ⭐ Star the repository if you find it useful
- 🐦 Follow us on Twitter for updates
- 📢 Join our community for discussions

---

## 🗺️ Roadmap

### Version 1.0 (Current)
- [x] Core HR modules
- [x] Authentication & Authorization
- [x] Employee Management
- [x] Attendance Tracking
- [x] Leave Management
- [x] Payroll System
- [x] Dashboard & Analytics

### Version 1.1 (Upcoming)
- [ ] Advanced reporting with custom reports
- [ ] Mobile app (React Native)
- [ ] API rate limiting per user
- [ ] Advanced analytics with AI insights
- [ ] Multi-company support
- [ ] Integration with third-party tools (Slack, Teams)

### Version 2.0 (Future)
- [ ] Performance management module
- [ ] Recruitment module enhancements
- [ ] Learning Management System (LMS)
- [ ] Employee self-service portal
- [ ] Advanced payroll with tax automation
- [ ] Biometric attendance integration

---

## 🙏 Acknowledgments

- [Next.js](https://nextjs.org/) - The React Framework
- [Tailwind CSS](https://tailwindcss.com/) - Utility-first CSS
- [shadcn/ui](https://ui.shadcn.com/) - Beautiful UI components
- [MongoDB](https://www.mongodb.com/) - Database
- [Vercel](https://vercel.com/) - Deployment platform

---

<div align="center">

### Built with ❤️ by [TechyCyb3r](https://github.com/TechyCyb3r)

**If you found this project helpful, please give it a ⭐!**

[Website](https://techycyb3r.github.io) • [GitHub](https://github.com/TechyCyb3r) • [Twitter](https://twitter.com/techycyb3r)

</div>
