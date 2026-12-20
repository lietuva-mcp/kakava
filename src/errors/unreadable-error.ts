import { ToolError } from '#errors/tool-error'

/** An answer these tools cannot read: an empty list in its place would claim nothing was found. */
export class UnreadableError extends ToolError {
  override name = 'UnreadableError'
  constructor() {
    super(
      'kakava.lt answered with something these tools cannot read; Kakava may have changed its API',
    )
  }
}
