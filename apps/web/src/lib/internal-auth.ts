export function verifyInternalRequest(req: Request): boolean {
    const auth = req.headers.get("authorization");
    const secret = process.env.INTERNAL_API_SECRET;

    if (!secret) return false;

    return auth === `Bearer ${secret}`;
}

export function verifyCronRequest(req: Request): boolean {
    const auth = req.headers.get("authorization");
    const secret = process.env.CRON_SECRET;

    if (!secret) return false;

    return auth === `Bearer ${secret}`;
}
