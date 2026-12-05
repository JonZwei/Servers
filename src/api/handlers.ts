import express, { NextFunction, type Express, type Request, type Response } from "express";
import { BadRequestError, NotFoundError, UnauthorizedError } from "./errors.js";
import { createUser, getUserByEmail } from "../db/queries/users.js";
import { allChirps, createChirp, oneChirp } from "../db/queries/chirps.js";
import { User } from "../db/schema.js";
import { hasOwnEntityKind } from "drizzle-orm";
import { checkPasswordHash, hashPassword } from "../auth.js";
import { PassThrough } from "node:stream";

type UserResponse = Omit<User, "hashedPassword">;

export async function handlerReadiness(req: Request, res: Response, next: NextFunction) {
    res.set("Content-Type", "text/plain; charset=utf-8");
    res.send("OK");
}

export async function handlerCreateChirp(req: Request, res: Response, next: NextFunction) {

    const input = req.body;
    
    if (typeof input?.body !== "string") {
        throw new BadRequestError("Chirp is not a string");
    }
    if (input?.body.length > 140) {
        throw new BadRequestError("Chirp is too long. Max length is 140");
    }
    if (typeof input?.userId != "string" || input?.userId === "") {
        throw new BadRequestError("No User");
    }
    const chirp = await createChirp({ body: cleanChirp(input.body), userId: input?.userId });

    respondWithJSON(res, 201, { 
        id: chirp.id, 
        createdAt: chirp.createdAt, 
        updatedAt: chirp.updatedAt, 
        body: chirp.body, 
        userId: chirp.userId
    });
}   

export async function handlerNewUser(req: Request, res: Response, next: NextFunction) {
    const email = req.body?.email;
    const pw = req.body?.password;

    if (typeof email !== "string" || email === "") {
        throw new BadRequestError("Missing email");
    }
    if (typeof pw !== "string" || pw === "") {
        throw new BadRequestError("Missing password");
    } 
    const user = await createUser({ email, hashedPassword: await hashPassword(pw)  });

    if (!user) {
        throw new BadRequestError("User already exists");
    }
    respondWithJSON(res, 201, {
        id: user.id,
        email: user.email,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
    });
}

export async function handlerAllChirps(req: Request, res: Response, next: NextFunction) {
    const chirps = await allChirps();

    respondWithJSON(res, 200, chirps);
}

export async function handlerOneChirp(req: Request, res: Response, next: NextFunction) {
    const chirpId = req.params.chirpId;
    if (typeof chirpId !== "string") {
        throw new BadRequestError("Invalid chirp ID");
    }
    const chirp = await oneChirp(chirpId);

    if (!chirp) {
        throw new NotFoundError("No chirp found");
    }
    respondWithJSON(res, 200, chirp);
}

export async function handlerLogin(req: Request, res: Response, next: NextFunction) {
    const email = req.body?.email;
    const pw = req.body?.password;
    const user = await getUserByEmail(email);
    const correct_pw = await checkPasswordHash(pw, user.hashedPassword);
    if (!user || !correct_pw) {
        throw new UnauthorizedError("incorrect email or password");
    }
    respondWithJSON(res, 200, {
        id: user.id,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        email: user.email
    })
}

function respondWithJSON(res: Response, code: number, payload: object) {
    res.header("Content-Type", "application/json");
    res.status(code).send(JSON.stringify(payload));
}

const profaneWords = new Set(["kerfuffle", "sharbert", "fornax"]);

function cleanChirp(text: string): string {
    return text
        .split(" ")
        .map((word) => (profaneWords.has(word.toLowerCase()) ? "****" : word))
        .join(" ");
}



