export type OperationPayload = Record<string, unknown>;

export function createUuid(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex.slice(6, 8).join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10).join("")}`;
}

function canonicalPayload(payload: OperationPayload): string {
  return JSON.stringify(payload, Object.keys(payload).sort());
}

export class OperationKeyManager {
  private key: string | null = null;
  private payloadKey: string | null = null;

  constructor(private readonly uuid: () => string = createUuid) {}

  keyFor(payload: OperationPayload): string {
    const nextPayloadKey = canonicalPayload(payload);
    if (this.key && this.payloadKey === nextPayloadKey) return this.key;
    this.key = this.uuid();
    this.payloadKey = nextPayloadKey;
    return this.key;
  }

  reset(): void {
    this.key = null;
    this.payloadKey = null;
  }
}
