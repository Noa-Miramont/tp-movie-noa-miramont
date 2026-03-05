import { db } from "./drizzle.js";
import { movies } from "./schema.js";
import { eq } from "drizzle-orm";
export class MovieRepository {
    _pool;
    constructor(_pool) {
        this._pool = _pool;
    }
    async list() {
        const rows = await db.select().from(movies).orderBy(movies.id);
        return rows.map(mapMovieRow);
    }
    async getById(id) {
        const [row] = await db.select().from(movies).where(eq(movies.id, id));
        if (!row)
            return null;
        return mapMovieRow(row);
    }
    async create(input) {
        const [row] = await db
            .insert(movies)
            .values({
            title: input.title,
            description: input.description ?? null,
            durationMinutes: input.durationMinutes,
            rating: input.rating ?? null,
            releaseDate: input.releaseDate ?? null,
        })
            .returning();
        return mapMovieRow(row);
    }
    async updateFull(id, input) {
        const [row] = await db
            .update(movies)
            .set({
            title: input.title,
            description: input.description ?? null,
            durationMinutes: input.durationMinutes,
            rating: input.rating ?? null,
            releaseDate: input.releaseDate ?? null,
        })
            .where(eq(movies.id, id))
            .returning();
        if (!row)
            return null;
        return mapMovieRow(row);
    }
    async updatePartial(id, input) {
        const updates = {};
        if (input.title !== undefined)
            updates.title = input.title;
        if (input.description !== undefined)
            updates.description = input.description;
        if (input.durationMinutes !== undefined)
            updates.durationMinutes = input.durationMinutes;
        if (input.rating !== undefined)
            updates.rating = input.rating;
        if (input.releaseDate !== undefined)
            updates.releaseDate = input.releaseDate;
        if (Object.keys(updates).length === 0) {
            const current = await this.getById(id);
            return current;
        }
        const [row] = await db
            .update(movies)
            .set(updates)
            .where(eq(movies.id, id))
            .returning();
        if (!row)
            return null;
        return mapMovieRow(row);
    }
    async delete(id) {
        const deleted = await db.delete(movies).where(eq(movies.id, id)).returning({ id: movies.id });
        return deleted.length > 0;
    }
}
function mapMovieRow(row) {
    const rawRelease = row.releaseDate;
    const releaseDate = rawRelease && typeof rawRelease === "object" && "toISOString" in rawRelease
        ? rawRelease.toISOString().slice(0, 10)
        : rawRelease;
    return {
        id: row.id,
        title: row.title,
        description: row.description,
        durationMinutes: row.durationMinutes,
        rating: row.rating,
        releaseDate,
    };
}
