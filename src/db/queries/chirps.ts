import { chirps, NewChirp, Chirp } from "../schema.js";
import { db } from "../index.js";
import { asc, eq } from "drizzle-orm";

export async function createChirp(chirp: NewChirp) {
    const [result] = await db.insert(chirps).values(chirp).returning();
    return result;
}

export async function allChirps(): Promise<Chirp[]> {
    const result = await db.select().from(chirps).orderBy(asc(chirps.createdAt));
    return result;
}

export async function oneChirp(chirpId: string): Promise<Chirp> {
    const [result] = await db.select().from(chirps).where(eq(chirps.id,chirpId));
    return result;
}