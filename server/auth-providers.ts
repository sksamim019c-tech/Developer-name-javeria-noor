import crypto from 'crypto';

export const FIREBASE_PROJECT_ID =
  (process.env.FIREBASE_PROJECT_ID || '').trim() || 'online-earning-platform-26025';

const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

interface CertCache {
  certs: Record<string, string>;
  expiresAt: number;
}

let certCache: CertCache | null = null;

async function getGooglePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (certCache && certCache.expiresAt > now) {
    return certCache.certs;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(GOOGLE_CERTS_URL, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`Failed to fetch Google signing certificates (HTTP ${res.status}).`);
    }
    const certs = (await res.json()) as Record<string, string>;
    const cacheControl = res.headers.get('cache-control') || '';
    const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
    const maxAgeSec = maxAgeMatch ? Math.max(300, Math.min(86400, Number(maxAgeMatch[1]))) : 3600;
    certCache = { certs, expiresAt: now + maxAgeSec * 1000 };
    return certs;
  } finally {
    clearTimeout(timeout);
  }
}

function decodeBase64Url(input: string): Buffer {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64');
}

export interface VerifiedGoogleIdentity {
  uid: string;
  email: string;
  emailVerified: boolean;
  name: string;
  picture: string;
  signInProvider: string;
}

/**
 * Cryptographically verifies a Firebase Auth ID token issued for Google sign-in
 * using Google's official public X.509 certificates (RS256).
 * Requires zero paid services or private service-account keys.
 */
export async function verifyFirebaseGoogleIdToken(
  idToken: string
): Promise<VerifiedGoogleIdentity> {
  const parts = String(idToken || '').trim().split('.');
  if (parts.length !== 3) {
    throw new Error('Invalid Google ID token format.');
  }

  let header: { alg?: string; kid?: string };
  let payload: Record<string, unknown>;
  try {
    header = JSON.parse(decodeBase64Url(parts[0]).toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    payload = JSON.parse(decodeBase64Url(parts[1]).toString('utf8')) as Record<string, unknown>;
  } catch {
    throw new Error('Malformed Google ID token.');
  }

  if (header.alg !== 'RS256' || !header.kid || typeof header.kid !== 'string') {
    throw new Error('Unsupported Google ID token signature algorithm.');
  }

  const certs = await getGooglePublicCerts();
  let certPem = certs[header.kid];
  if (!certPem) {
    // Refresh once in case Google rotated keys
    certCache = null;
    const refreshed = await getGooglePublicCerts();
    certPem = refreshed[header.kid];
  }
  if (!certPem) {
    throw new Error('Unable to match Google signing key for this token.');
  }

  const signingInput = `${parts[0]}.${parts[1]}`;
  const signature = decodeBase64Url(parts[2]);
  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(signingInput);
  verifier.end();
  if (!verifier.verify(certPem, signature)) {
    throw new Error('Google ID token signature verification failed.');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const expectedIss = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;
  const aud = String(payload.aud || '');
  const iss = String(payload.iss || '');
  const sub = String(payload.sub || '').trim();
  const exp = Number(payload.exp || 0);
  const iat = Number(payload.iat || 0);
  const authTime = Number(payload.auth_time || 0);

  if (aud !== FIREBASE_PROJECT_ID) {
    throw new Error('Google ID token audience mismatch.');
  }
  if (iss !== expectedIss) {
    throw new Error('Google ID token issuer mismatch.');
  }
  if (!sub || sub.length > 128) {
    throw new Error('Google ID token is missing a valid user ID.');
  }
  if (!Number.isFinite(exp) || exp <= nowSec) {
    throw new Error('Google sign-in session expired. Please try again.');
  }
  if (!Number.isFinite(iat) || iat > nowSec + 300) {
    throw new Error('Google ID token issued-at time is invalid.');
  }
  if (!Number.isFinite(authTime) || authTime > nowSec + 300) {
    throw new Error('Google ID token authentication time is invalid.');
  }

  const email = String(payload.email || '').trim().toLowerCase();
  const emailVerified = payload.email_verified === true;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Your Google account did not share a valid email address.');
  }
  if (!emailVerified) {
    throw new Error('Please verify your email address with Google before signing in.');
  }

  const firebaseClaims =
    payload.firebase && typeof payload.firebase === 'object'
      ? (payload.firebase as { sign_in_provider?: unknown })
      : {};
  const signInProvider = String(firebaseClaims.sign_in_provider || '');
  if (signInProvider && signInProvider !== 'google.com') {
    throw new Error('Only Google sign-in tokens are accepted on this endpoint.');
  }

  const name = String(payload.name || email.split('@')[0] || 'Customer')
    .trim()
    .slice(0, 80);
  const rawPic = String(payload.picture || '').trim();
  const picture = /^https:\/\//i.test(rawPic) ? rawPic.slice(0, 500) : '';

  return {
    uid: sub,
    email,
    emailVerified,
    name: name || 'Customer',
    picture,
    signInProvider: signInProvider || 'google.com',
  };
}

export type EmailOtpProviderName = 'brevo' | 'resend' | null;

export interface EmailProviderStatus {
  configured: boolean;
  provider: EmailOtpProviderName;
}

export function getEmailOtpProviderStatus(): EmailProviderStatus {
  const brevoKey = (process.env.BREVO_API_KEY || '').trim();
  const mailFrom = (process.env.MAIL_FROM || '').trim();
  if (brevoKey && mailFrom) {
    return { configured: true, provider: 'brevo' };
  }
  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  if (resendKey && mailFrom) {
    return { configured: true, provider: 'resend' };
  }
  return { configured: false, provider: null };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function sendEmailOtpMessage(params: {
  toEmail: string;
  code: string;
  purpose: 'login' | 'password_reset';
}): Promise<void> {
  const status = getEmailOtpProviderStatus();
  if (!status.configured || !status.provider) {
    throw new Error('EMAIL_PROVIDER_NOT_CONFIGURED');
  }

  const mailFrom = (process.env.MAIL_FROM || '').trim();
  const mailFromName = (process.env.MAIL_FROM_NAME || 'LUXORA Shopping').trim();
  const isReset = params.purpose === 'password_reset';
  const subject = isReset
    ? 'LUXORA Password Reset Code'
    : 'Your LUXORA Sign-In OTP Code';
  const heading = isReset ? 'Reset your LUXORA password' : 'Your one-time sign-in code';
  const safeCode = escapeHtml(params.code);

  const textBody = [
    `LUXORA Shopping`,
    ``,
    `${heading}: ${params.code}`,
    ``,
    `This code expires in 5 minutes and can only be used once.`,
    `Do not share this code with anyone. If you did not request it, you can safely ignore this email.`,
  ].join('\n');

  const htmlBody = `
  <div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #ece8f4;border-radius:14px;background:#ffffff;color:#1e1733">
    <div style="background:#281b54;color:#ffffff;padding:16px 20px;border-radius:10px;text-align:center;margin-bottom:20px">
      <div style="font-size:18px;font-weight:700;letter-spacing:0.18em">LUXORA</div>
      <div style="font-size:11px;color:#d5cae9;margin-top:4px">Secure Account Verification</div>
    </div>
    <p style="font-size:14px;margin:0 0 12px">${escapeHtml(heading)}</p>
    <div style="font-size:30px;font-weight:700;letter-spacing:0.32em;text-align:center;padding:16px;border-radius:10px;background:#f5f1fc;color:#281b54;margin:16px 0">${safeCode}</div>
    <p style="font-size:12px;color:#5a5073;margin:12px 0 0;line-height:1.5">
      This code is valid for <strong>5 minutes</strong> and can only be used once. Never share this code with anyone.
    </p>
    <p style="font-size:11px;color:#8c82a3;margin:16px 0 0;border-top:1px solid #f0ecf7;padding-top:12px">
      If you did not request this code, please ignore this email.
    </p>
  </div>`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    if (status.provider === 'brevo') {
      const apiKey = (process.env.BREVO_API_KEY || '').trim();
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'api-key': apiKey,
        },
        body: JSON.stringify({
          sender: { name: mailFromName, email: mailFrom },
          to: [{ email: params.toEmail }],
          subject,
          textContent: textBody,
          htmlContent: htmlBody,
        }),
        signal: controller.signal,
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error(`Brevo email delivery failed (HTTP ${res.status}): ${errText.slice(0, 120)}`);
      }
      return;
    }

    const apiKey = (process.env.RESEND_API_KEY || '').trim();
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from: `${mailFromName} <${mailFrom}>`,
        to: [params.toEmail],
        subject,
        text: textBody,
        html: htmlBody,
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Resend email delivery failed (HTTP ${res.status}): ${errText.slice(0, 120)}`);
    }
  } finally {
    clearTimeout(timeout);
  }
}

export function hashOtpValue(channel: string, purpose: string, target: string, code: string): string {
  return crypto
    .createHash('sha256')
    .update(`luxora-otp:v1:${channel}:${purpose}:${target.trim().toLowerCase()}:${code.trim()}`)
    .digest('hex');
}

export function hashOtpTarget(channel: string, target: string): string {
  return crypto
    .createHash('sha256')
    .update(`luxora-target:v1:${channel}:${target.trim().toLowerCase()}`)
    .digest('hex');
}

export function generateNumericOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function timingSafeHashEquals(aHex: string, bHex: string): boolean {
  const a = Buffer.from(aHex, 'hex');
  const b = Buffer.from(bHex, 'hex');
  if (a.length === 0 || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
