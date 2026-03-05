import { z } from "zod";
function sendJson(res, status, data) {
    res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(data));
}
function sendError(res, status, message) {
    sendJson(res, status, { ok: false, error: message });
}
const MovieIdSchema = z.coerce.number().int().positive();
const NullableString = z.string().nullable();
const MoviePayloadSchema = z.object({
    title: z.string().min(1),
    description: NullableString.optional().default(null),
    durationMinutes: z.coerce.number().int().positive(),
    rating: NullableString.optional().default(null),
    releaseDate: NullableString.optional().default(null),
});
const MoviePatchSchema = MoviePayloadSchema.partial();
async function readBody(req) {
    const chunks = [];
    for await (const chunk of req) {
        if (typeof chunk === "string") {
            chunks.push(Buffer.from(chunk));
        }
        else {
            chunks.push(chunk);
        }
    }
    return Buffer.concat(chunks).toString("utf-8");
}
export async function router(req, res, deps) {
    try {
        const { movies, screenings } = deps;
        const method = req.method ?? "GET";
        const [path] = (req.url ?? "/").split("?", 2);
        const segments = (path ?? "/").split("/").filter(Boolean);
        if (method === "GET" && path === "/health") {
            return sendJson(res, 200, { ok: true });
        }
        if (method === "GET" && path === "/movies") {
            const items = await movies.list();
            return sendJson(res, 200, { ok: true, items });
        }
        if (method === "GET" && segments.length === 2 && segments[0] === "movies") {
            const parsedMovieId = MovieIdSchema.safeParse(segments[1]);
            if (!parsedMovieId.success) {
                return sendError(res, 400, "Invalid movie id");
            }
            const movieId = parsedMovieId.data;
            const movie = await movies.getById(movieId);
            if (!movie) {
                return sendError(res, 404, "Movie not found");
            }
            return sendJson(res, 200, { ok: true, item: movie });
        }
        if (method === "GET" &&
            segments.length === 3 &&
            segments[0] === "movies" &&
            (segments[2] === "screenings" || segments[2] === "seances")) {
            const parsedMovieId = MovieIdSchema.safeParse(segments[1]);
            if (!parsedMovieId.success) {
                return sendError(res, 400, "Invalid movie id");
            }
            const movieId = parsedMovieId.data;
            const items = await screenings.listByMovieId(movieId);
            return sendJson(res, 200, { ok: true, items });
        }
        if (method === "POST" && path === "/movies") {
            const rawBody = await readBody(req);
            let jsonBody;
            try {
                jsonBody = rawBody ? JSON.parse(rawBody) : {};
            }
            catch {
                return sendError(res, 400, "Invalid JSON body");
            }
            const parsed = MoviePayloadSchema.safeParse(jsonBody);
            if (!parsed.success) {
                return sendError(res, 400, "Invalid movie payload");
            }
            const created = await movies.create(parsed.data);
            return sendJson(res, 201, { ok: true, item: created });
        }
        if ((method === "PUT" || method === "PATCH" || method === "DELETE") && segments.length === 2 && segments[0] === "movies") {
            const parsedMovieId = MovieIdSchema.safeParse(segments[1]);
            if (!parsedMovieId.success) {
                return sendError(res, 400, "Invalid movie id");
            }
            const movieId = parsedMovieId.data;
            if (method === "DELETE") {
                const deleted = await movies.delete(movieId);
                if (!deleted) {
                    return sendError(res, 404, "Movie not found");
                }
                return sendJson(res, 200, { ok: true });
            }
            const rawBody = await readBody(req);
            let jsonBody;
            try {
                jsonBody = rawBody ? JSON.parse(rawBody) : {};
            }
            catch {
                return sendError(res, 400, "Invalid JSON body");
            }
            if (method === "PUT") {
                const parsed = MoviePayloadSchema.safeParse(jsonBody);
                if (!parsed.success) {
                    return sendError(res, 400, "Invalid movie payload");
                }
                const updated = await movies.updateFull(movieId, parsed.data);
                if (!updated) {
                    return sendError(res, 404, "Movie not found");
                }
                return sendJson(res, 200, { ok: true, item: updated });
            }
            const parsed = MoviePatchSchema.safeParse(jsonBody);
            if (!parsed.success) {
                return sendError(res, 400, "Invalid movie payload");
            }
            const hasFields = Object.keys(parsed.data).length > 0;
            if (!hasFields) {
                return sendError(res, 400, "Empty patch");
            }
            const updated = await movies.updatePartial(movieId, parsed.data);
            if (!updated) {
                return sendError(res, 404, "Movie not found");
            }
            return sendJson(res, 200, { ok: true, item: updated });
        }
        sendError(res, 404, "Not found");
    }
    catch (error) {
        console.error(error);
        sendError(res, 500, "Internal server error");
    }
}
