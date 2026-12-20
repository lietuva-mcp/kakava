import { ToolError } from '#errors/tool-error'

/** Kakava has no event by the id asked: removed, or a wrong id or link. */
export class EventNotFoundError extends ToolError {
  override name = 'EventNotFoundError'
  constructor(id: number) {
    super(`kakava.lt has no event ${id}: it was removed, or the id or link is wrong`)
  }
}
