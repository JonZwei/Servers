import express, { type Express, type Request, type Response } from "express";
import { handlerReadiness, handlerCreateChirp, handlerNewUser, handlerAllChirps, handlerOneChirp, handlerLogin } from "./api/handlers.js";
import { handlerMetrics, handlerReset } from "./admin/handlers.js";
import { middlewareLogResponses, middlewareMetricsInc, middlewareErrorHandler } from "./api/middleware.js"
import postgres from "postgres";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { drizzle } from "drizzle-orm/postgres-js";
import { config } from "./config.js";

const migrationClient = postgres(config.db.url, { max: 1 });
await migrate(drizzle(migrationClient), config.db.migrationConfig);

const app: Express = express();
app.use(express.json());

app.get("/api/healthz", handlerReadiness);
app.get("/admin/metrics", handlerMetrics);
app.get("/api/chirps", handlerAllChirps);
app.get("/api/chirps/:chirpId", handlerOneChirp);

app.post("/admin/reset", handlerReset);
app.post("/api/chirps", handlerCreateChirp);
app.post("/api/users", handlerNewUser);
app.post("/api/login", handlerLogin);


app.use(middlewareLogResponses);

app.use("/app", middlewareMetricsInc, express.static("./src/app"));

app.use(middlewareErrorHandler);

app.listen(config.api.port, () => {
    console.log(`Server is running at http://localhost:${config.api.port}`);
});
