declare global {
  namespace Express {
    // Extend the Request interface to include the user property
    interface Request {
      user?: {
        id: string;
        email: string;
        sessionId: string;
        [key: string]: unknown;
      };
    }
  }
}

// This export is needed to make this file a module
export {};
