export interface AppErrorOptions {
  code?: string;
  status?: number;
  meta?: Record<string, unknown>;
  cause?: unknown;
}

export class AppException extends Error {
  public readonly code?: string;
  public readonly status?: number;
  public readonly meta?: Record<string, unknown>;
  override readonly cause?: unknown;
  public readonly isOperational = true;

  constructor(message: string, opts: AppErrorOptions = {}) {
    // Node supports Error options { cause } on newer runtimes — keep a copy on the instance too.
    super(message, { cause: opts.cause as Error | undefined });
    this.name = this.constructor.name;
    this.code = opts.code;
    this.status = opts.status;
    this.meta = opts.meta;
    this.cause = opts.cause;
    // maintain proper prototype chain
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
