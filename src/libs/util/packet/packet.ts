import { Crypto, Util } from "../..";
import * as express from 'express';

const _Crypto = new Crypto.Crypto;

function getRequestData(_req: express.Request): string {
    const body: any = _req.body ?? {};

    if (typeof body === "string") {
        return body;
    }

    const candidates = [
        body.data,
        body.requestData,
        body.payload,
        _req.query?.data,
        _req.query?.requestData,
    ];

    const value = candidates.find((x: unknown) => typeof x === "string" && x.length > 0);
    if (!value) {
        throw new Error("Encrypted packet field 'data' is missing");
    }

    return String(value);
}

export function sendPacket(
    _res: express.Response,
    _body: object,
    _status: number,
    _message: string,
) {
    const key = (_res.locals?.kcrCryptoKey ?? "current") as Crypto.PacketCryptoKey;
    const _encryptedBody = _Crypto.encryptPacket(JSON.stringify(_body), key);

    const _returnPacket: Util.requestPacketBody = {
        responseCode: _status,
        responseData: _encryptedBody,
        responseMessage: _message,
        responseVersion: 1
    };

    _res.type("application/json").send(JSON.stringify(_returnPacket));
    return _returnPacket;
}

export function sendError(_res: express.Response, _message: string) {
    const key = (_res.locals?.kcrCryptoKey ?? "current") as Crypto.PacketCryptoKey;
    const _encryptedBody = _Crypto.encryptPacket(JSON.stringify({}), key);

    const _returnPacket: Util.requestPacketBody = {
        responseCode: 503,
        responseData: _encryptedBody,
        responseMessage: _message,
        responseVersion: 1
    };

    _res.type("application/json").send(JSON.stringify(_returnPacket));
    return _returnPacket;
}

export function parsePacket(_req: express.Request) {
    const cacheKey = "__kcrParsedPacket";
    const cached = (_req as any)[cacheKey];
    if (cached) {
        return cached.data;
    }

    const raw = getRequestData(_req);
    const result = _Crypto.tryDecryptPacket(raw);
    const parsed = JSON.parse(result.text);

    (_req as any)[cacheKey] = result;
    // Express assigns req.res, so propagate the detected protocol to the
    // response. Every encrypted response then uses the matching 1.47/10.01 key.
    const response = (_req as any).res as express.Response | undefined;
    if (response?.locals) {
        response.locals.kcrCryptoKey = result.key;
    }

    return parsed;
}
