const REQUIRED = ["MONGO_URI", "JWT_SECRET"];

const WEAK_SECRET_MARKERS = ["change_this", "change_me", "dev_secret", "secret_please_change"];

/**
 * Fails fast with a readable message instead of a confusing runtime crash.
 * In production it also refuses weak/development JWT secrets.
 */
export const validateEnv = () => {
  const missing = REQUIRED.filter((key) => !process.env[key]);
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }

  const secret = process.env.JWT_SECRET;
  const weak = WEAK_SECRET_MARKERS.some((marker) => secret.includes(marker));

  if (process.env.NODE_ENV === "production") {
    if (secret.length < 32 || weak) {
      throw new Error(
        "JWT_SECRET is too weak for production. Use a random string of at least 32 characters."
      );
    }
  } else if (secret.length < 32 || weak) {
    console.warn("[env] Development JWT_SECRET detected. Change it before deploying.");
  }

  if (process.env.NODE_ENV === "production" && !process.env.CLIENT_URL) {
    console.warn("[env] CLIENT_URL is not set. Falling back to http://localhost:5173 for CORS.");
  }
};
