import { apiErrorResponse, requireAdmin } from "@/lib/auth/roles";
import {
  appendBroadcastLog,
  previewHtml,
  readBroadcastLog,
  resolveRecipients,
  sendDraft,
} from "@/lib/broadcasts/server";
import {
  BROADCAST_AUDIENCES,
  firstName,
  splitParagraphs,
  type BroadcastDraft,
} from "@/lib/broadcasts/templates";

export const runtime = "nodejs";
export const maxDuration = 120;

type Body = {
  mode?: "preview" | "test" | "send";
  draft?: Partial<BroadcastDraft>;
  /** The recipient count the admin confirmed; must still match at send time. */
  confirmCount?: number;
  /** Send even though the same subject went to this audience in the last hour. */
  force?: boolean;
};

function readDraft(input: Partial<BroadcastDraft> | undefined): BroadcastDraft | string {
  const d = input ?? {};
  const audience = BROADCAST_AUDIENCES.find((a) => a === d.audience);
  if (!audience) return "Choose who it's going to.";
  const draft: BroadcastDraft = {
    audience,
    subject: String(d.subject ?? "").trim().slice(0, 160),
    title: String(d.title ?? "").trim().slice(0, 140),
    body: String(d.body ?? "").trim().slice(0, 6000),
    ctaLabel: String(d.ctaLabel ?? "").trim().slice(0, 40),
    ctaUrl: String(d.ctaUrl ?? "").trim().slice(0, 500),
  };
  if (!draft.subject) return "Add a subject line.";
  if (!draft.title) return "Add a heading.";
  if (!splitParagraphs(draft.body).length) return "Write the message.";
  if (draft.ctaUrl && !/^(\/|https:\/\/)/i.test(draft.ctaUrl)) {
    return "The button link should start with / or https://";
  }
  return draft;
}

export async function POST(request: Request) {
  try {
    const ctx = await requireAdmin();
    const body = (await request.json()) as Body;
    const draft = readDraft(body.draft);
    if (typeof draft === "string") return Response.json({ error: draft }, { status: 400 });
    const myName = firstName(ctx.profile.fullName);

    if (body.mode === "preview") {
      return Response.json({ html: previewHtml(draft, myName) });
    }

    if (body.mode === "test") {
      const result = await sendDraft({ ...draft, subject: `[Test] ${draft.subject}` }, [
        { email: ctx.email, name: myName },
      ]);
      if (!result.sent) {
        return Response.json({ error: result.errors[0] ?? "The test email didn't send." }, { status: 502 });
      }
      return Response.json({ ok: true, to: ctx.email });
    }

    if (body.mode !== "send") return Response.json({ error: "Unknown action." }, { status: 400 });

    const recipients = await resolveRecipients(draft.audience);
    if (!recipients.length) return Response.json({ error: "Nobody in that audience yet." }, { status: 400 });
    if (body.confirmCount !== recipients.length) {
      return Response.json(
        {
          error: `The audience changed to ${recipients.length} people. Check the count and confirm again.`,
          count: recipients.length,
        },
        { status: 409 },
      );
    }

    if (!body.force) {
      const hourAgo = Date.now() - 60 * 60 * 1000;
      const recent = (await readBroadcastLog()).find(
        (e) =>
          e.audience === draft.audience &&
          e.subject === draft.subject &&
          e.sent > 0 &&
          new Date(e.sentAt).getTime() > hourAgo,
      );
      if (recent) {
        return Response.json(
          { error: "This exact announcement already went to this audience in the last hour.", duplicate: true },
          { status: 409 },
        );
      }
    }

    const result = await sendDraft(draft, recipients);
    await appendBroadcastLog(
      {
        id: crypto.randomUUID(),
        audience: draft.audience,
        subject: draft.subject,
        sentAt: new Date().toISOString(),
        sentBy: ctx.profile.fullName || ctx.email,
        sent: result.sent,
        failed: result.failed,
      },
      ctx.userId,
    );

    if (!result.sent) {
      return Response.json({ error: result.errors[0] ?? "Nothing was sent." }, { status: 502 });
    }
    return Response.json({ ok: true, sent: result.sent, failed: result.failed, errors: result.errors });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
