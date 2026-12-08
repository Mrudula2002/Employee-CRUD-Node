
import { randomUUID } from "crypto";
import type { Request, Response, NextFunction } from "express";

const requestId = (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    const id = randomUUID();

    res.setHeader("X-Request-ID", id);

    res.locals.requestId = id;

    next();
};

export default requestId;
