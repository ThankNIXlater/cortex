export interface AgentIdentity {
    id: string;
    publicKey: string;
    createdAt: string;
    fingerprint: string;
    name: string;
    version: string;
}
export declare function getIdentityPath(): string;
export declare function loadOrCreateIdentity(): AgentIdentity;
export declare function signMessage(message: string): string | null;
export declare function verifyMessage(message: string, signature: string, publicKey: string): boolean;
//# sourceMappingURL=identity.d.ts.map