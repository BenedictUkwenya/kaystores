import { after } from "next/server";

/**
 * Send an email (or other side job) after the response, without making the
 * caller wait, and keep the serverless function alive until it finishes.
 * A bare `void promise` can be cut off once the response is sent on Vercel,
 * so the email silently never goes. Outside a request (scripts, tests) it
 * just runs.
 */
export function runAfterResponse(task: () => Promise<unknown>, label = "after-response") {
  const run = () =>
    task().catch((err) => {
      console.error(`[${label}]`, err);
    });
  try {
    after(run);
  } catch {
    void run();
  }
}
