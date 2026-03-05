import type { Movie } from "../Domain/Movie.js"
import { db } from "./drizzle.js"
import { movies } from "./schema.js"
import { eq } from "drizzle-orm"

export class MovieRepository {
  constructor(private readonly _pool: unknown) {}

  async list(): Promise<Movie[]> {
    const rows = await db.select().from(movies).orderBy(movies.id)

    return rows.map(mapMovieRow)
  }

  async getById(id: number): Promise<Movie | null> {
    const [row] = await db.select().from(movies).where(eq(movies.id, id))
    if (!row) return null
    return mapMovieRow(row)
  }

  async create(input: {
    title: string
    description: string | null | undefined
    durationMinutes: number
    rating: string | null | undefined
    releaseDate: string | null | undefined
  }): Promise<Movie> {
    const [row] = await db
      .insert(movies)
      .values({
        title: input.title,
        description: input.description ?? null,
        durationMinutes: input.durationMinutes,
        rating: input.rating ?? null,
        releaseDate: input.releaseDate ?? null,
      })
      .returning()

    return mapMovieRow(row)
  }

  async updateFull(
    id: number,
    input: {
      title: string
      description: string | null | undefined
      durationMinutes: number
      rating: string | null | undefined
      releaseDate: string | null | undefined
    }
  ): Promise<Movie | null> {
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
      .returning()

    if (!row) return null
    return mapMovieRow(row)
  }

  async updatePartial(
    id: number,
    input: {
      title?: string
      description?: string | null
      durationMinutes?: number
      rating?: string | null
      releaseDate?: string | null
    }
  ): Promise<Movie | null> {
    const updates: {
      title?: string
      description?: string | null
      durationMinutes?: number
      rating?: string | null
      releaseDate?: string | null
    } = {}

    if (input.title !== undefined) updates.title = input.title
    if (input.description !== undefined) updates.description = input.description
    if (input.durationMinutes !== undefined) updates.durationMinutes = input.durationMinutes
    if (input.rating !== undefined) updates.rating = input.rating
    if (input.releaseDate !== undefined) updates.releaseDate = input.releaseDate

    if (Object.keys(updates).length === 0) {
      const current = await this.getById(id)
      return current
    }

    const [row] = await db
      .update(movies)
      .set(updates)
      .where(eq(movies.id, id))
      .returning()

    if (!row) return null
    return mapMovieRow(row)
  }

  async delete(id: number): Promise<boolean> {
    const deleted = await db.delete(movies).where(eq(movies.id, id)).returning({ id: movies.id })
    return deleted.length > 0
  }
}

type MovieRow = typeof movies.$inferSelect

function mapMovieRow(row: MovieRow): Movie {
  const rawRelease = row.releaseDate
  const releaseDate =
    rawRelease && typeof rawRelease === "object" && "toISOString" in rawRelease
      ? (rawRelease as Date).toISOString().slice(0, 10)
      : (rawRelease as string | null)

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    durationMinutes: row.durationMinutes,
    rating: row.rating,
    releaseDate,
  }
}

