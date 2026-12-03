import type { Env } from "@app/config";
import type { OutgoingEmail } from "@app/core";
import { createTransport, type Transporter } from "nodemailer";

let transporter: Transporter | null = null;

function getTransporter(smtpUrl: string): Transporter {
  if (!transporter) {
    transporter = createTransport(smtpUrl);
  }

  return transporter;
}

export async function deliverEmail(email: OutgoingEmail, env: Env): Promise<void> {
  if (env.MAIL_DEV_LOG) {
    if (process.env.NODE_ENV === "production" && process.env.ALLOW_INSECURE_MAIL_LOG !== "true") {
      throw new Error(
        "MAIL_DEV_LOG requires ALLOW_INSECURE_MAIL_LOG=true when NODE_ENV=production",
      );
    }
    if (process.env.NODE_ENV === "production") {
      console.warn("[mail] insecure production log fallback enabled; configure SMTP");
    }
    console.info(`[mail:dev] to=${email.to}\n${email.text}`);
    return;
  }

  if (!env.SMTP_URL) {
    throw new Error("SMTP_URL is required when MAIL_DEV_LOG is disabled");
  }

  await getTransporter(env.SMTP_URL).sendMail({
    from: env.MAIL_FROM,
    to: email.to,
    subject: email.subject,
    text: email.text,
    html: email.html,
  });
}
