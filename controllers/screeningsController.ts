import type { IncomingMessage, ServerResponse } from "node:http"
import { sendJson, sendError } from "./http.js"
import type { MovieControllerDeps } from "./moviesController.js"
import { MovieIdSchema } from "./movieValidation.js"

export async function getMovieScreeningsController(
  _req: IncomingMessage,
  res: ServerResponse,
  deps: MovieControllerDeps,
  segments: string[]
): Promise<void> {
  const parsedMovieId = MovieIdSchema.safeParse(segments[1])
  if (!parsedMovieId.success) {
    return sendError(res, 400, "Invalid movie id")
  }
  const movieId = parsedMovieId.data

  const items = await deps.screenings.listByMovieId(movieId)
  sendJson(res, 200, { ok: true, items })
}

