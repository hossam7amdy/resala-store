export type PaymobRawError = {
  readonly type?: string
  readonly code?: string
  readonly statusCode?: number
  readonly detail?: string | Error
  readonly raw?: unknown
  [key: string]: unknown
}

abstract class PaymobError extends Error {
  readonly raw: unknown
  readonly type?: string
  readonly code?: string
  readonly statusCode?: number
  readonly detail?: string | Error

  constructor(message: string, raw?: unknown) {
    super(message)
    const err = (
      typeof raw === 'object' && raw !== null ? raw : {}
    ) as PaymobRawError
    this.type = typeof err.type === 'string' ? err.type : this.constructor.name
    this.raw = raw
    this.code = typeof err.code === 'string' ? err.code : undefined
    this.detail =
      typeof err.detail === 'string' || err.detail instanceof Error
        ? err.detail
        : raw instanceof Error
          ? raw
          : undefined
    this.statusCode =
      typeof err.statusCode === 'number' ? err.statusCode : undefined
  }
}

export class PaymobAPIError extends PaymobError {}

export class ConfigurationError extends PaymobError {}

export class ValidationError extends PaymobError {}
