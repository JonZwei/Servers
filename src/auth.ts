import argon2 from "argon2";
import jwt, { TokenExpiredError, type JwtPayload } from "jsonwebtoken";
import { BadRequestError, UnauthorizedError } from "./api/errors.js";
import { get } from

    type payload = Pick<JwtPayload, "iss" | "sub" | "iat" | "exp">;

export function makeJWT(userID: string, expiresIn: number, secret: string): string {
    const iat: number = Math.floor(Date.now() / 1000);
    const exp: number = iat + expiresIn;

    const pl: payload = { iss: "chirpy", sub: `${userID}`, iat, exp };

    return jwt.sign(pl, secret, { algorithm: "HS256" });
}

export function validateJWT(token: string, secret: string): string {
    let decoded: payload;
    try {
        decoded = jwt.verify(token, secret) as JwtPayload;
    } catch {
        throw new UnauthorizedError("Invalid token");
    }
    if (decoded.iss !== "chirpy") {
        throw new UnauthorizedError("Invalid source");
    }
    if (!decoded.sub || typeof decoded.sub !== "string") {
        throw new UnauthorizedError("Invalid payload");
    }
    return decoded.sub;
}

export async function hashPassword(password: string): Promise<string> {
    return argon2.hash(password);
}

export async function checkPasswordHash(password: string, hash: string): Promise<boolean> {
    try {
        return await argon2.verify(hash, password);
    } catch {
        return false;
    }
}

export function getBearerToken(req: Request): string {
    const auth = req.headers.get('Authorization');
    if (!auth) {
        throw new BadRequestError("No Authorization header");
    }

    return auth;
}

export function extractBearerToken(authorization: string | undefined): string {
    if (!authorization) {
        throw new BadRequestError("Nothing to extract");
    }
    let possible: string[] = authorization.trim().split(/\s+/);

    if (possible[0] === "Bearer" && possible[1]) {
        return possible[1];
    } else {
        throw new BadRequestError("Not a Bearer");
    }
}