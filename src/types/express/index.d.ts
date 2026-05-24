declare global {
  namespace Express {
    interface Request {
      user?: {
        id?: string;
        email?: string | null;
        role?: string;
        subscription?: Record<string, unknown> | null;
        profile?: Record<string, unknown> | null;
        [key: string]: unknown;
      };
    }
  }
}

export {};
