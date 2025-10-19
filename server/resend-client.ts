import { Resend } from "resend";
import nodemailer from "nodemailer";
// import type { Transporter } from "nodemailer";
import { ServerClient as PostmarkClient } from "postmark";

// Unified email sending with fallback providers:
// - Postmark (if POSTMARK_TOKEN present)
// - Resend (if RESEND_API_KEY present)
// - SMTP (if SMTP_* env configured)
// - Ethereal (if DEMO_MODE=true, auto test account with preview URL)

type Provider = "postmark" | "resend" | "smtp" | "ethereal";

type SendResult = {
  success: boolean;
  provider?: Provider;
  previewUrl?: string;
  error?: unknown;
};

async function getMailer(): Promise<
  |
    { provider: "postmark"; fromEmail: string; client: PostmarkClient }
  |
    { provider: "resend"; fromEmail: string; client: Resend }
  |
    {
      provider: "smtp" | "ethereal";
      fromEmail: string;
      transporter: any;
    }
> {
  const demoMode = process.env.DEMO_MODE === "true";
  const postmarkToken = process.env.POSTMARK_TOKEN;
  const resendApiKey = process.env.RESEND_API_KEY;
  const fromEmail =
    process.env.POSTMARK_FROM_EMAIL ||
    process.env.RESEND_FROM_EMAIL ||
    process.env.SMTP_FROM ||
    process.env.PERITO_EMAIL ||
    "no-reply@resnova.local";

  // Prefer Postmark if configured
  if (postmarkToken) {
    const client = new PostmarkClient(postmarkToken);
    return { provider: "postmark", fromEmail, client };
  }

  if (resendApiKey) {
    const client = new Resend(resendApiKey);
    return { provider: "resend", fromEmail, client };
  }

  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 587;
  const smtpSecure = process.env.SMTP_SECURE === "true";
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;

  if (smtpHost && smtpUser && smtpPass) {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpSecure,
      auth: { user: smtpUser, pass: smtpPass },
    });
    return { provider: "smtp", fromEmail, transporter };
  }

  if (demoMode) {
    const account = await nodemailer.createTestAccount();
    const transporter = nodemailer.createTransport({
      host: "smtp.ethereal.email",
      port: 587,
      secure: false,
      auth: { user: account.user, pass: account.pass },
    });
    // Use the account email as from for maximum deliverability in Ethereal
    return { provider: "ethereal", fromEmail: account.user, transporter };
  }

  throw new Error(
    "Email provider non configurato. Imposta POSTMARK_TOKEN/POSTMARK_FROM_EMAIL, RESEND_API_KEY/RESEND_FROM_EMAIL oppure SMTP_* env, o abilita DEMO_MODE=true."
  );
}

async function sendEmail(
  to: string,
  subject: string,
  html: string
): Promise<SendResult> {
  try {
    const mailer = await getMailer();
    console.log(`[Email] Provider: ${mailer.provider} → to: ${to} | subject: ${subject}`);

    if (mailer.provider === "postmark") {
      await mailer.client.sendEmail({
        From: mailer.fromEmail,
        To: to,
        Subject: subject,
        HtmlBody: html,
      });
      console.log(`[Email] Inviata con Postmark da ${mailer.fromEmail} a ${to}`);
      return { success: true, provider: "postmark" };
    } else if (mailer.provider === "resend") {
      await mailer.client.emails.send({
        from: mailer.fromEmail,
        to,
        subject,
        html,
      });
      console.log(`[Email] Inviata con Resend da ${mailer.fromEmail} a ${to}`);
      return { success: true, provider: "resend" };
    } else {
      const info = await mailer.transporter.sendMail({
        from: mailer.fromEmail,
        to,
        subject,
        html,
      });
      const previewUrl = nodemailer.getTestMessageUrl(info) || undefined;
      if (mailer.provider === "ethereal" && previewUrl) {
        console.log(`[Email] Anteprima (Ethereal): ${previewUrl}`);
      } else {
        console.log(`[Email] Inviata via ${mailer.provider} da ${mailer.fromEmail} a ${to}`);
      }
      return { success: true, provider: mailer.provider, previewUrl };
    }
  } catch (error) {
    console.error("Errore invio email:", error);
    return { success: false, error };
  }
}

export async function sendPeriziaCompletataEmail(
  recipientEmail: string,
  contratto: string,
  societa: string
) {
  const subject = `Perizia completata - Contratto ${contratto}`;
  const html = `
    <div style="font-family: Arial, sans-serif; line-height:1.5;">
      <h2>Perizia Completata</h2>
      <p>La perizia per il contratto <strong>${contratto}</strong> della società <strong>${societa}</strong> è stata completata.</p>
      <p>Accedi al portale per consultare i dettagli e l'esito.</p>
    </div>
  `;
  return sendEmail(recipientEmail, subject, html);
}

// Restore original signature used in routes.ts
export async function sendNuovaRichiestaEmail(
  peritoEmail: string,
  contratto: string,
  societa: string,
  richiedente: string,
  note?: string,
) {
  const subject = `Nuova richiesta perizia - Contratto ${contratto}`;
  const html = `
    <div style="font-family: Arial, sans-serif; line-height:1.5;">
      <h2>Nuova Richiesta di Perizia</h2>
      <p>È stata ricevuta una nuova richiesta di perizia.</p>
      <ul style="line-height:1.8;">
        <li><strong>Contratto:</strong> ${contratto}</li>
        <li><strong>Società:</strong> ${societa}</li>
        <li><strong>Richiedente:</strong> ${richiedente}</li>
      </ul>
      ${note ? `<p><strong>Note:</strong><br/>${note}</p>` : ""}
      <p>Accedi al portale per prenderla in carico.</p>
    </div>
  `;
  return sendEmail(peritoEmail, subject, html);
}

// Restore original signature used in routes.ts
export async function sendChatNotificationEmail(
  recipientEmail: string,
  senderName: string,
  contratto: string,
  messagePreview: string,
) {
  const subject = `Nuovo messaggio - Perizia ${contratto}`;
  const preview = messagePreview.length > 200 ? messagePreview.slice(0, 200) + "…" : messagePreview;
  const html = `
    <div style="font-family: Arial, sans-serif; line-height:1.5;">
      <h2>Nuovo Messaggio</h2>
      <p><strong>${senderName}</strong> ha inviato un nuovo messaggio riguardo alla perizia <strong>${contratto}</strong>:</p>
      <blockquote style="border-left:4px solid #ddd; padding-left:12px; color:#333;">${preview}</blockquote>
      <p>Accedi al portale per rispondere.</p>
    </div>
  `;
  return sendEmail(recipientEmail, subject, html);
}
