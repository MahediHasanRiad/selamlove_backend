import HTTP_STATUS from 'http-status-codes';
import { ZodError } from 'zod';

export interface IErrorResponse {
  message: string;
  statusCode: number;
  status: string;
  serializeErrors(): IError;
}

export interface IError {
  message: string;
  statusCode: number;
  status: string;
}

export interface IFieldError {
  field: string;
  message: string;
}

export interface IValidationErrorPayload {
  formErrors: string[];
  fieldErrors: IFieldError[];
}

// ─── Zod Message Cleaner ─────────────────────────────────────────────────────

const ZOD_MESSAGE_MAP: Record<string, string> = {
  'expected string, received undefined': 'is required',
  'expected number, received undefined': 'is required',
  'expected boolean, received undefined': 'is required',
  'expected array, received undefined': 'is required',
  'expected object, received undefined': 'is required',
  'Invalid email': 'must be a valid email address',
  'Invalid url': 'must be a valid URL',
  'Invalid uuid': 'must be a valid ID',
  'String must contain at least': 'is too short',
  'String must contain at most': 'is too long',
  'Number must be greater than': 'is too small',
  'Number must be less than': 'is too large',
};

function formatFieldLabel(field: string): string {
  return field
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (char) => char.toUpperCase())
    .trim();
}

function cleanZodMessage(field: string, message: string): string {
  for (const [pattern, replacement] of Object.entries(ZOD_MESSAGE_MAP)) {
    if (message.includes(pattern)) {
      const label = formatFieldLabel(field);
      return `${label} ${replacement}`;
    }
  }

  // Strip raw "Invalid input:" prefix if nothing matched
  const cleaned = message.replace(/^Invalid input:\s*/i, '').trim();

  // If the cleaned message doesn't mention the field, prepend the label
  const label = formatFieldLabel(field);
  return cleaned.toLowerCase().startsWith(label.toLowerCase()) ? cleaned : `${label}: ${cleaned}`;
}

// ─── Base Abstract Error ──────────────────────────────────────────────────────

export abstract class CustomError extends Error {
  abstract statusCode: number;
  abstract status: string;

  constructor(message: string) {
    super(message);
    Object.setPrototypeOf(this, new.target.prototype); // Restore prototype chain
  }

  serializeErrors(): IError {
    return {
      message: this.message,
      status: this.status,
      statusCode: this.statusCode,
    };
  }
}

// ─── HTTP Errors ──────────────────────────────────────────────────────────────

export class BadRequestError extends CustomError {
  statusCode = HTTP_STATUS.BAD_REQUEST;
  status = 'error';

  constructor(message: string) {
    super(message);
  }
}

export class NotFoundError extends CustomError {
  statusCode = HTTP_STATUS.NOT_FOUND;
  status = 'error';

  constructor(message: string) {
    super(message);
  }
}

export class NotAuthorizedError extends CustomError {
  statusCode = HTTP_STATUS.UNAUTHORIZED;
  status = 'error';

  constructor(message: string) {
    super(message);
  }
}

export class ForbiddenError extends CustomError {
  statusCode = HTTP_STATUS.FORBIDDEN;
  status = 'error';

  constructor(message: string) {
    super(message);
  }
}

export class FileTooLargeError extends CustomError {
  statusCode = HTTP_STATUS.REQUEST_TOO_LONG;
  status = 'error';

  constructor(message: string) {
    super(message);
  }
}

export class ServerError extends CustomError {
  statusCode = HTTP_STATUS.SERVICE_UNAVAILABLE;
  status = 'error';

  constructor(message: string) {
    super(message);
  }
}

// ─── Zod Validation Error ─────────────────────────────────────────────────────

export class ZodValidationError extends CustomError {
  statusCode = HTTP_STATUS.BAD_REQUEST;
  status = 'error';
  public errors: IValidationErrorPayload;

  constructor(error: string | ZodError) {
    super(typeof error === 'string' ? error : 'Validation failed');
    Object.setPrototypeOf(this, new.target.prototype);

    if (error instanceof ZodError) {
      const flattened = error.flatten();

      const formErrors: string[] = flattened.formErrors.map((msg) =>
        msg.includes('expected object, received undefined')
          ? 'Request body is missing or malformed'
          : msg,
      );

      const fieldErrors: IFieldError[] = Object.entries(
        flattened.fieldErrors as Record<string, string[] | undefined>,
      ).flatMap(([field, messages]) =>
        (messages ?? []).map((msg) => ({
          field,
          message: cleanZodMessage(field, msg),
        })),
      );

      this.errors = { formErrors, fieldErrors };
    } else {
      this.errors = {
        formErrors: [error],
        fieldErrors: [],
      };
    }
  }

  serializeErrors(): IError & { errors: IValidationErrorPayload } {
    return {
      message: this.message,
      status: this.status,
      statusCode: this.statusCode,
      errors: this.errors,
    };
  }
}
