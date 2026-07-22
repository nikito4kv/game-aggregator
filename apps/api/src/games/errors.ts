export class NotFoundError extends Error {}

export class UpstreamError extends Error {
  constructor(
    message: string,
    readonly aggregator: string,
    options?: ErrorOptions,
  ) {
    super(message, options)
  }
}
