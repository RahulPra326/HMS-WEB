/** The envelope every HMS endpoint returns. */
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T | null;
  errors: ApiErrorItem[];
  traceId?: string | null;
}

export interface ApiErrorItem {
  code: string;
  message: string;
  field?: string | null;
}

export interface PagedResult<T> {
  items: T[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
  totalPages?: number;
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
}

/** A failed API call, normalised from the envelope, a gateway error or a network failure. */
export class ApiProblem extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly errors: ApiErrorItem[] = [],
    readonly traceId: string | null = null,
  ) {
    super(message);
    this.name = 'ApiProblem';
  }

  /** Validation errors keyed by field name (camelCase), for showing next to form controls. */
  fieldErrors(): Record<string, string> {
    const result: Record<string, string> = {};
    for (const e of this.errors) {
      if (e.field) {
        const key = e.field.charAt(0).toLowerCase() + e.field.slice(1);
        result[key] ??= e.message;
      }
    }
    return result;
  }

  get isConcurrencyConflict(): boolean {
    return this.status === 409 && this.errors.some((e) => /concurrency|rowversion|modified/i.test(e.code + e.message));
  }
}

export type QueryValue = string | number | boolean | null | undefined;
