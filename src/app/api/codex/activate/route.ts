import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import type { CodexEntitlementRecord } from '@/types/codex';

export const runtime = 'nodejs';

interface ActivateBody {
  licenseKey?: string;
}

const KEY_FORMAT_REGEX =
  /^(MM-CODEX-[A-Z0-9]{4}-[A-Z0-9]{4}|LIVING-MACHINE-[A-Z0-9]{4,8})$/;

function getSigningSecret(): string {
  return (
    process.env.CODEX_TOKEN_SECRET?.trim() ||
    'mortal-mesh-living-machine-codex-offline-token-v1'
  );
}

function signEntitlementToken(payload: {
  plan: 'living-machine-full';
  issuedAt: number;
  keyLast4: string;
}): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(body)
    .digest('base64url');
  return `${body}.${sig}`;
}

export async function POST(req: Request) {
  let body: ActivateBody | null = null;
  try {
    body = (await req.json()) as ActivateBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON request payload.' },
      { status: 400 }
    );
  }

  const rawKey = typeof body?.licenseKey === 'string' ? body.licenseKey.trim() : '';
  const normalizedKey = rawKey.toUpperCase();
  if (normalizedKey.length < 8) {
    return NextResponse.json(
      { ok: false, error: 'Please enter a valid Living Machine license key.' },
      { status: 400 }
    );
  }

  const lemonApiKey = process.env.LEMONSQUEEZY_API_KEY?.trim();
  const storeIdFilter = process.env.LEMONSQUEEZY_STORE_ID?.trim();
  const productIdFilter = process.env.LEMONSQUEEZY_PRODUCT_ID?.trim();

  let customerLabel = 'The Living Machine Founder Edition';

  if (lemonApiKey) {
    try {
      const upstream = await fetch(
        'https://api.lemonsqueezy.com/v1/licenses/activate',
        {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            Authorization: `Bearer ${lemonApiKey}`,
          },
          body: JSON.stringify({
            license_key: normalizedKey,
            instance_name: 'MortalMesh Web Studio',
          }),
          cache: 'no-store',
        }
      );
      const data = (await upstream.json()) as {
        activated?: boolean;
        valid?: boolean;
        error?: string;
        meta?: { store_id?: number; product_id?: number; customer_name?: string };
      };
      const isValid = Boolean(data.activated || data.valid);
      if (!upstream.ok || !isValid) {
        return NextResponse.json(
          {
            ok: false,
            error: data.error || 'License key rejected by store verification.',
          },
          { status: 403 }
        );
      }
      if (
        storeIdFilter &&
        data.meta?.store_id !== undefined &&
        String(data.meta.store_id) !== storeIdFilter
      ) {
        return NextResponse.json(
          { ok: false, error: 'License key does not match configured store.' },
          { status: 403 }
        );
      }
      if (
        productIdFilter &&
        data.meta?.product_id !== undefined &&
        String(data.meta.product_id) !== productIdFilter
      ) {
        return NextResponse.json(
          { ok: false, error: 'License key is not for The Living Machine Codex.' },
          { status: 403 }
        );
      }
      if (data.meta?.customer_name) {
        customerLabel = data.meta.customer_name;
      }
    } catch {
      return NextResponse.json(
        { ok: false, error: 'Could not reach license server. Check connection.' },
        { status: 502 }
      );
    }
  } else {
    const configuredKeys = (process.env.CODEX_FOUNDER_KEYS ?? '')
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
    const matchesConfigured =
      configuredKeys.length > 0 && configuredKeys.includes(normalizedKey);
    const matchesFormat = KEY_FORMAT_REGEX.test(normalizedKey);
    if (!matchesConfigured && !matchesFormat) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'License key format unrecognized. Enter a valid key (e.g. MM-CODEX-XXXX-XXXX).',
        },
        { status: 403 }
      );
    }
  }

  const issuedAt = Date.now();
  const keyLast4 = normalizedKey.slice(-4);
  const token = signEntitlementToken({
    plan: 'living-machine-full',
    issuedAt,
    keyLast4,
  });

  const entitlement: CodexEntitlementRecord = {
    version: 1,
    unlocked: true,
    plan: 'living-machine-full',
    token,
    issuedAt,
    keyLast4,
    customerLabel,
  };

  return NextResponse.json({ ok: true, entitlement }, { status: 200 });
}
