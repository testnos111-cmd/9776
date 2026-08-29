export type PacketCryptoKey = "current" | "legacy";

/**
 * CookieRun packet cipher compatibility.
 *
 * Current server/client key is kept as the default. 1.47 clients use the
 * legacy key that is embedded in their libgame.so, so requests are detected
 * and responses are encrypted with the same key.
 */
export class Crypto {
    public readonly keys: Record<PacketCryptoKey, string> = {
        current: "abf!wkwkdwhgdk!slsters@#$",
        legacy: "dev!Wkwkdwhgdk!sisters@#$",
    };

    public _key: string = this.keys.current;

    private xor(arg: string, key: string): Uint8Array {
        const cipherBuffer = Buffer.from(arg, "base64");
        const output = new Uint8Array(cipherBuffer.length);
        let cnt = 0;

        for (let i = 0; i < cipherBuffer.length; i++) {
            output[i] = cipherBuffer[i] ^ key.charCodeAt(cnt);
            cnt = (cnt + 1) % key.length;
        }

        return output;
    }

    private decodeBase64Text(arg: string, key: string): string {
        const bytes = this.xor(arg, key);
        return new TextDecoder().decode(bytes);
    }

    decryptPacket(arg: string, key: PacketCryptoKey | string = "current") {
        const resolvedKey = key === "current" || key === "legacy" ? this.keys[key] : key;
        return this.decodeBase64Text(arg, resolvedKey);
    }

    /**
     * Try both known protocol generations and only accept a candidate that is
     * valid JSON. This lets mixed 1.47/10.01 clients share the same server.
     */
    tryDecryptPacket(arg: string): { text: string; key: PacketCryptoKey } {
        const candidates: Array<[PacketCryptoKey, string]> = [
            ["current", this.keys.current],
            ["legacy", this.keys.legacy],
        ];

        let lastError: unknown = undefined;

        for (const [name, key] of candidates) {
            try {
                const text = this.decodeBase64Text(arg, key);
                JSON.parse(text);
                return { text, key: name };
            } catch (err) {
                lastError = err;
            }
        }

        throw new Error(`Unable to decrypt packet with supported protocol keys: ${String(lastError)}`);
    }

    encryptPacket(arg: string, key: PacketCryptoKey | string = "current") {
        const resolvedKey = key === "current" || key === "legacy" ? this.keys[key] : key;
        const encoder = new TextEncoder();
        const plainBytes = encoder.encode(arg);
        const cipher = Buffer.allocUnsafe(plainBytes.length);

        let cnt = 0;
        for (let i = 0; i < plainBytes.length; i++) {
            cipher[i] = plainBytes[i] ^ resolvedKey.charCodeAt(cnt);
            cnt = (cnt + 1) % resolvedKey.length;
        }

        return cipher.toString("base64")
            .replace(/\+/gi, "-")
            .replace(/\//gi, "_");
    }
}
