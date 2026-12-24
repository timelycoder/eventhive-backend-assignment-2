export interface ValidationErrorItem {
  field: string;
  message: string;
}

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly errors?: ValidationErrorItem[];

  constructor(
    statusCode: number,
    message: string,
    errors?: ValidationErrorItem[],
  ) {
    super(message);
    this.statusCode = statusCode;
    if (errors !== undefined) {
      this.errors = errors;
    }
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
