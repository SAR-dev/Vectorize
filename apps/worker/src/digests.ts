import type { Env } from "@app/config";
import { listDueFilterSubscriptions, listIssues, markFilterSubscriptionSent } from "@app/core";
import type { Database } from "@app/db";
import { createTransport, type Transporter } from "nodemailer";

let transporter: Transporter | null = null;

export async function sendFilterDigests(db: Database, env: Env, now = new Date()): Promise<number> {
  const due = await listDueFilterSubscriptions(db, now);
  let sent = 0;

  for (const subscription of due) {
    try {
      const result = await listIssues(db, {
        projectId: subscription.projectId,
        actorId: subscription.userId,
        instanceAdmin: false,
        query: subscription.query || undefined,
        limit: 10,
      });
      const japanese = subscription.locale === "ja";
      const label = `[${subscription.projectKey}] ${subscription.filterName}`;
      const subject = japanese
        ? `${label} — 新着 ${result.items.length} 件`
        : `${label} — ${result.items.length} issue(s)`;
      const lines = result.items.map(
        (issue) => `- ${issue.key} ${issue.title} (${issue.status.name})`,
      );
      const url = `${env.APP_URL}/p/${subscription.projectKey}/list?query=${encodeURIComponent(
        subscription.query,
      )}`;
      const text = japanese
        ? `${subscription.name ?? subscription.email} さん\n\n${label} の最新結果です。\n\n${lines.join(
            "\n",
          )}\n\n一覧: ${url}`
        : `${subscription.name ?? subscription.email},\n\nLatest results for ${label}.\n\n${lines.join(
            "\n",
          )}\n\nView: ${url}`;

      if (env.MAIL_DEV_LOG) {
        console.info(`[mail:digest] to=${subscription.email}\nSubject: ${subject}\n\n${text}`);
      } else {
        if (!env.SMTP_URL) {
          console.error("[mail:digest] SMTP_URL is required when MAIL_DEV_LOG is false");
          continue;
        }
        if (!transporter) {
          transporter = createTransport(env.SMTP_URL);
        }
        await transporter.sendMail({ from: env.MAIL_FROM, to: subscription.email, subject, text });
      }

      await markFilterSubscriptionSent(db, subscription.subscriptionId, now);
      sent += 1;
    } catch (error) {
      console.error(`[mail:digest] failed for ${subscription.email}`, error);
    }
  }

  return sent;
}
