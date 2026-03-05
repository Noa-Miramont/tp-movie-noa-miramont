import type { IncomingMessage, ServerResponse } from "node:http"
import type { MovieRepository } from "../Infrastructure/MovieRepository.js"
import type { ScreeningRepository } from "../Infrastructure/ScreeningRepository.js"
import { sendJson, sendError, readBody } from "./http.js"
import { MovieIdSchema, MoviePayloadSchema, MoviePatchSchema } from "./movieValidation.js"

export type MovieControllerDeps = {
  movies: MovieRepository
  screenings: ScreeningRepository
}

export async function listMoviesController(
  _req: IncomingMessage,
  res: ServerResponse,
  deps: MovieControllerDeps
): Promise<void> {
  const items = await deps.movies.list()
  sendJson(res, 200, { ok: true, items })
}

export async function getMovieByIdController(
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

  const movie = await deps.movies.getById(movieId)
  if (!movie) {
    return sendError(res, 404, "Movie not found")
  }

  sendJson(res, 200, { ok: true, item: movie })
}

export async function createMovieController(
  req: IncomingMessage,
  res: ServerResponse,
  deps: MovieControllerDeps
): Promise<void> {
  const rawBody = await readBody(req)
  let jsonBody: unknown

  try {
    jsonBody = rawBody ? JSON.parse(rawBody) : {}
  } catch {
    return sendError(res, 400, "Invalid JSON body")
  }

  const parsed = MoviePayloadSchema.safeParse(jsonBody)
  if (!parsed.success) {
    return sendError(res, 400, "Invalid movie payload")
  }

  const created = await deps.movies.create(parsed.data)
  sendJson(res, 201, { ok: true, item: created })
}

export async function updateOrDeleteMovieController(
  req: IncomingMessage,
  res: ServerResponse,
  deps: MovieControllerDeps,
  method: string,
  segments: string[]
): Promise<void> {
  const parsedMovieId = MovieIdSchema.safeParse(segments[1])
  if (!parsedMovieId.success) {
    return sendError(res, 400, "Invalid movie id")
  }
  const movieId = parsedMovieId.data

  if (method === "DELETE") {
    const deleted = await deps.movies.delete(movieId)
    if (!deleted) {
      return sendError(res, 404, "Movie not found")
    }
    return sendJson(res, 200, { ok: true })
  }

  const rawBody = await readBody(req)
  let jsonBody: unknown

  try {
    jsonBody = rawBody ? JSON.parse(rawBody) : {}
  } catch {
    return sendError(res, 400, "Invalid JSON body")
  }

  if (method === "PUT") {
    const parsed = MoviePayloadSchema.safeParse(jsonBody)
    if (!parsed.success) {
      return sendError(res, 400, "Invalid movie payload")
    }

    const updated = await deps.movies.updateFull(movieId, parsed.data)
    if (!updated) {
      return sendError(res, 404, "Movie not found")
    }

    return sendJson(res, 200, { ok: true, item: updated })
  }

  const parsed = MoviePatchSchema.safeParse(jsonBody)
  if (!parsed.success) {
    return sendError(res, 400, "Invalid movie payload")
  }

  const hasFields = Object.keys(parsed.data).length > 0
  if (!hasFields) {
    return sendError(res, 400, "Empty patch")
  }

  const updated = await deps.movies.updatePartial(movieId, parsed.data)
  if (!updated) {
    return sendError(res, 404, "Movie not found")
  }

  sendJson(res, 200, { ok: true, item: updated })
}

