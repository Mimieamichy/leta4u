import "server-only";

export function verifySameOrigin(request: Request): boolean {
  const originHeader = request.headers.get("origin");
  const hostHeader =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const protoHeader = request.headers.get("x-forwarded-proto");

  if (!originHeader) {
    // Same-origin browser fetch/form requests include Origin; reject if missing on state-changing API calls
    return false;
  }

  try {
    const originUrl = new URL(originHeader);
    const requestUrl = new URL(request.url);
    const expectedHost = hostHeader ?? requestUrl.host;
    const expectedProto = protoHeader
      ? `${protoHeader.split(",")[0].trim()}:`
      : requestUrl.protocol;

    return (
      originUrl.host === expectedHost &&
      (process.env.NODE_ENV !== "production" ||
        originUrl.protocol === expectedProto)
    );
  } catch {
    return false;
  }
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}
