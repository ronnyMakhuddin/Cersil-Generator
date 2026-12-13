import { NextResponse, type NextRequest } from "next/server";

/** Optional lock: set APP_PASSWORD in Vercel to put the whole app behind a browser password prompt. */
export function proxy(req: NextRequest) {
  const pass = process.env.APP_PASSWORD;
  if (!pass) return NextResponse.next();
  const auth = req.headers.get("authorization") || "";
  if (auth.startsWith("Basic ")) {
    const [, pw] = atob(auth.slice(6)).split(":");
    if (pw === pass) return NextResponse.next();
  }
  return new NextResponse("Butuh kata sandi", { status: 401, headers: { "WWW-Authenticate": 'Basic realm="Cersil Generator"' } });
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|sakuga/).*)"] };
