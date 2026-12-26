import nodemailer from 'nodemailer';

export interface SendOtpMailInput {
  to: string;
  code: string;
  purpose: 'signup' | 'login';
  fullName?: string;
}

export interface SendOtpMailResult {
  deliveryMode: 'smtp' | 'resend' | 'dev-preview';
  devCode?: string;
}

function buildOtpHtml(input: SendOtpMailInput): { subject: string; html: string; text: string } {
  const isSignup = input.purpose === 'signup';
  const greeting = input.fullName?.trim() ? `Merhaba ${input.fullName.trim()},` : 'Merhaba,';
  const subject = isSignup
    ? `Kadro Baykuşu — Üyelik Doğrulama Kodunuz: ${input.code}`
    : `Kadro Baykuşu — Giriş Doğrulama Kodunuz: ${input.code}`;
  const headline = isSignup
    ? 'Kadro Baykuşu Üyelik Doğrulama Kodu'
    : 'Hesabınıza Tekrar Giriş Doğrulama Kodu';
  const intro = isSignup
    ? 'Kadro Baykuşu hesabınızı oluşturmak için aşağıdaki 6 haneli tek kullanımlık doğrulama kodunu uygulamaya girin:'
    : 'Kadro Baykuşu hesabınıza güvenli şekilde giriş yapmak için aşağıdaki 6 haneli doğrulama kodunu uygulamaya girin:';

  const html = `<!DOCTYPE html>
<html lang="tr">
<body style="margin:0;padding:24px;background:#F1F5F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0F172A;">
  <div style="max-width:520px;margin:0 auto;background:#FFFFFF;border-radius:18px;overflow:hidden;border:1px solid #E2E8F0;">
    <div style="background:#0B2545;padding:22px 24px;text-align:center;">
      <div style="font-size:28px;line-height:1;">🦉</div>
      <div style="color:#F5B700;font-size:20px;font-weight:800;margin-top:6px;">Kadro Baykuşu</div>
      <div style="color:#CBD5E1;font-size:12px;margin-top:2px;">Akıllı KPSS & Kamu İlan Takip Asistanı</div>
    </div>
    <div style="padding:26px 24px;">
      <p style="margin:0 0 10px;font-size:15px;font-weight:700;">${greeting}</p>
      <h1 style="margin:0 0 10px;font-size:18px;color:#0B2545;">${headline}</h1>
      <p style="margin:0 0 18px;font-size:14px;color:#334155;line-height:1.6;">${intro}</p>
      <div style="background:#0B2545;color:#FFD966;border-radius:14px;padding:18px;text-align:center;font-size:32px;font-weight:900;letter-spacing:10px;font-family:monospace;">
        ${input.code}
      </div>
      <p style="margin:18px 0 0;font-size:12.5px;color:#64748B;line-height:1.55;">
        Bu kod <strong>10 dakika</strong> geçerlidir ve yalnızca tek seferlik kullanılabilir. Bu işlemi siz başlatmadıysanız bu e-postayı güvenle yok sayabilirsiniz.
      </p>
    </div>
    <div style="background:#F8FAFC;padding:14px 24px;border-top:1px solid #E2E8F0;font-size:11.5px;color:#64748B;text-align:center;">
      Kadro Baykuşu bağımsız bir kamu ilanı takip platformudur; sizden asla T.C. kimlik veya şifre istemez.
    </div>
  </div>
</body>
</html>`;

  const text = `${greeting}\n\n${headline}\n${intro}\n\nDoğrulama Kodunuz: ${input.code}\n\nBu kod 10 dakika geçerlidir.`;
  return { subject, html, text };
}

export async function sendOtpEmail(input: SendOtpMailInput): Promise<SendOtpMailResult> {
  const { subject, html, text } = buildOtpHtml(input);
  const mailFrom = process.env.MAIL_FROM?.trim() || 'Kadro Baykuşu <kadrobaykusu@gmail.com>';

  // 1) Resend HTTP API (yapılandırılmışsa)
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: mailFrom,
        to: [input.to],
        subject,
        html,
        text,
      }),
    });
    if (res.ok) {
      return { deliveryMode: 'resend' };
    }
    const errBody = await res.text().catch(() => '');
    throw new Error(`E-posta servisi (Resend) hata verdi: ${res.status} ${errBody.slice(0, 120)}`);
  }

  // 2) Gmail / Kurumsal SMTP (nodemailer — SMTP_USER + SMTP_PASS ayarlıysa)
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.replace(/\s+/g, '');
  if (smtpUser && smtpPass) {
    const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
    const port = Number(process.env.SMTP_PORT) || 465;
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });
    await transporter.sendMail({
      from: mailFrom.includes('@') ? mailFrom : `Kadro Baykuşu <${smtpUser}>`,
      to: input.to,
      subject,
      text,
      html,
    });
    return { deliveryMode: 'smtp' };
  }

  // 3) Yerel Geliştirme / Test Modu (SMTP henüz girilmemişse konsola yazar ve devCode döner)
  const isProd = process.env.NODE_ENV === 'production';
  console.log(
    `[Kadro Baykuşu Mail OTP] Alıcı: ${input.to} | Amaç: ${input.purpose} | Kod: ${input.code}`
  );
  if (isProd) {
    throw new Error(
      'E-posta gönderim servisi (SMTP_USER/SMTP_PASS veya RESEND_API_KEY) sunucuda yapılandırılmamış.'
    );
  }
  return {
    deliveryMode: 'dev-preview',
    devCode: input.code,
  };
}
