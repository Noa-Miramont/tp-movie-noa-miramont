import type { IncomingMessage, ServerResponse } from "node:http"
import type { Pool } from "pg"
import type { MovieRepository } from "./Infrastructure/MovieRepository.js"
import type { ScreeningRepository } from "./Infrastructure/ScreeningRepository.js"
import {
  sendJson,
  sendError,
} from "./controllers/http.js"
import {
  listMoviesController,
  getMovieByIdController,
  createMovieController,
  updateOrDeleteMovieController,
} from "./controllers/moviesController.js"
import { getMovieScreeningsController } from "./controllers/screeningsController.js"

type RouterDeps = {
  pool: Pool
  movies: MovieRepository
  screenings: ScreeningRepository
}

export async function router(
  req: IncomingMessage,
  res: ServerResponse,
  deps: RouterDeps
): Promise<void> {
  try {
    const method = req.method ?? "GET"
    const [path] = (req.url ?? "/").split("?", 2)
    const segments = (path ?? "/").split("/").filter(Boolean)

    if (method === "GET" && path === "/health") {
      return sendJson(res, 200, { ok: true })
    }

    if (method === "GET" && path === "/movies") {
      await listMoviesController(req, res, deps)
      return
    }

    if (method === "GET" && segments.length === 2 && segments[0] === "movies") {
      await getMovieByIdController(req, res, deps, segments)
      return
    }

    if (
      method === "GET" &&
      segments.length === 3 &&
      segments[0] === "movies" &&
      (segments[2] === "screenings" || segments[2] === "seances")
    ) {
      await getMovieScreeningsController(req, res, deps, segments)
      return
    }

    if (method === "POST" && path === "/movies") {
      await createMovieController(req, res, deps)
      return
    }

    if ((method === "PUT" || method === "PATCH" || method === "DELETE") && segments.length === 2 && segments[0] === "movies") {
      await updateOrDeleteMovieController(req, res, deps, method, segments)
      return
    }

    sendError(res, 404, "Not found")
  } catch (error) {
    console.error(error)
    sendError(res, 500, "Internal server error")
  }
}
