export const AUTH = {
  OTP_LENGTH: 6,
  OTP_EXPIRY_SECONDS: 30,
  OTP_RESEND_AFTER: 30,
  MAX_OTP_ATTEMPTS: 5,

  PASSWORD: {
    MIN_LENGTH: 12,
    MAX_LENGTH: 50,
  },

  JWT: {
    ACCESS_TOKEN_EXPIRES_IN: "8h",
    REFRESH_TOKEN_EXPIRES_IN: "30d",
  },

  COOKIE: {
    ACCESS_TOKEN: "accessToken",
    REFRESH_TOKEN: "refreshToken",
  },

  ROLES: {
    SUPER_ADMIN: "SUPER_ADMIN",
    ADMIN: "ADMIN",
    HR: "HR",
    MANAGER: "MANAGER",
    EMPLOYEE: "EMPLOYEE",
  },
} as const;
