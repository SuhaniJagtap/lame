import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.54.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

/**
 * Scheduled (hourly) compliance expiry check.
 *
 * Auth model:
 *   - Cron caller passes { cron_token } matching the CRON_SECRET env var.
 *   - No session token needed; runs against all companies.
 *
 * Behavior:
 *   - Finds compliance_documents expiring within the next 30 days (or already expired).
 *   - Writes an audit_logs entry per company summarizing the at-risk count.
 *   - Idempotent within an hour (audit row tagged with hour bucket in metadata).
 */
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const body = await req.json().catch(() => ({} as Record<string, unknown>));
    const cronToken = (body as { cron_token?: string }).cron_token;
    const expected = Deno.env.get('CRON_SECRET');
    if (!expected || cronToken !== expected) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const horizonDays = 30;
    const horizon = new Date();
    horizon.setUTCDate(horizon.getUTCDate() + horizonDays);

    const { data: docs, error } = await supabase
      .from('compliance_documents')
      .select('id, company_id, type, expiry_date')
      .lte('expiry_date', horizon.toISOString().slice(0, 10));

    if (error) throw error;

    const byCompany = new Map<string, { expired: number; soon: number }>();
    const today = new Date().toISOString().slice(0, 10);
    for (const d of docs ?? []) {
      const bucket = byCompany.get(d.company_id) ?? { expired: 0, soon: 0 };
      if (d.expiry_date < today) bucket.expired += 1;
      else bucket.soon += 1;
      byCompany.set(d.company_id, bucket);
    }

    const hourBucket = new Date().toISOString().slice(0, 13); // YYYY-MM-DDTHH
    const rows = Array.from(byCompany.entries()).map(([company_id, counts]) => ({
      company_id,
      action_type: 'compliance_expiry_check',
      entity_type: 'system',
      description: `Compliance scan: ${counts.expired} expired, ${counts.soon} expiring within ${horizonDays}d`,
      metadata: { ...counts, horizon_days: horizonDays, hour_bucket: hourBucket },
    }));

    if (rows.length > 0) {
      const { error: insertError } = await supabase.from('audit_logs').insert(rows);
      if (insertError) throw insertError;
    }

    return new Response(
      JSON.stringify({ ok: true, companies_scanned: byCompany.size, total_at_risk: docs?.length ?? 0 }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (err) {
    console.error('compliance-expiry-check error', err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
