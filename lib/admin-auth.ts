import jwt from "jsonwebtoken";

const ADMIN_AUTH_COOKIE = "admin_token";

type AdminTokenPayload = {
  sub: string;
  username: string;
  role: "ADMIN" | "USER";
};

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET no esta configurado");
  }

  return secret;
}

export function signAdminToken(payload: AdminTokenPayload) {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: "12h" });
}

export function verifyAdminToken(token: string) {
  try {
    return jwt.verify(token, getJwtSecret()) as AdminTokenPayload;
  } catch {
    return null;
  }
}

export { ADMIN_AUTH_COOKIE };
