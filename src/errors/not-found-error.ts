import { ToolError } from '#errors/tool-error'

/** Kakava has nothing at the address asked (HTTP 404). */
export class NotFoundError extends ToolError {
  override name = 'NotFoundError'
  constructor() {
    super('kakava.lt has nothing at that address (HTTP 404)')
  }
}
