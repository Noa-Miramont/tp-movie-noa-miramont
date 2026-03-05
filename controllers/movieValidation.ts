import { z } from "zod"

const NullableString = z.string().nullable()

export const MovieIdSchema = z.coerce.number().int().positive()

export const MoviePayloadSchema = z.object({
  title: z.string().min(1),
  description: NullableString.optional().default(null),
  durationMinutes: z.coerce.number().int().positive(),
  rating: NullableString.optional().default(null),
  releaseDate: NullableString.optional().default(null),
})

export const MoviePatchSchema = MoviePayloadSchema.partial()

