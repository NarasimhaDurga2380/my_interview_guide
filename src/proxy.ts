import { auth } from "@/lib/auth/server";

/// Next.js 16 renamed middleware.ts to proxy.ts. Every page/API route requires a session; requireAdmin() further gates writes to the "admin" role.
export default auth.middleware({
  loginUrl: "/auth/sign-in",
});

export const config = {
  matcher: [
    // Everything except the auth pages/API, framework assets, and install metadata/icons.
    "/((?!auth|api/auth|_next/static|_next/image|favicon\\.ico|manifest\\.webmanifest|interview-guide-192\\.png|interview-guide-512\\.png|interview-guide-maskable\\.png|interview-guide-apple\\.png).*)",
  ],
};
