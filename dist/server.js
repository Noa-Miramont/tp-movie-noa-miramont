import { createServer } from "node:http";
import { pool } from "./Infrastructure/DB.js";
import { MovieRepository } from "./Infrastructure/MovieRepository.js";
import { ScreeningRepository } from "./Infrastructure/ScreeningRepository.js";
import { router } from "./router.js";
import { env } from "./config.js";
const movies = new MovieRepository(pool);
const screenings = new ScreeningRepository(pool);
const server = createServer(async (req, res) => {
    await router(req, res, { pool, movies, screenings });
});
const port = env.PORT ?? 3001;
server.listen(port, () => {
    console.log(`Server listening on http://localhost:${port}`);
});
