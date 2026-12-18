import { spawn } from "node:child_process";

// Tests must never use a developer's production environment or provider keys.
const child = spawn(process.execPath, ["--test", ...process.argv.slice(2)], {
  stdio: "inherit",
  env: {
    ...process.env,
    NODE_ENV: "test",
    JWT_ACCESS_SECRET: "test-only-local-secret",
    GROQ_API_KEY: "test-only",
    DEEPGRAM_API_KEY: "test-only",
    MONGODB_URI: "",
    GMAIL_USER: "",
    GMAIL_CLIENT_ID: "",
    GMAIL_CLIENT_SECRET: "",
    GMAIL_REFRESH_TOKEN: "",
    CLOUDINARY_CLOUD_NAME: "",
    CLOUDINARY_API_KEY: "",
    CLOUDINARY_API_SECRET: "",
  },
});
child.on("error", () => { process.exitCode = 1; });
child.on("exit", (code) => { process.exitCode = code ?? 1; });
