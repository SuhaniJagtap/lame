import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.54.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { session_token, file_path, download } = await req.json();

    if (!session_token || !file_path) {
      return new Response(JSON.stringify({ error: 'Missing session_token or file_path' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: sessionData, error: sessionError } = await supabase.rpc(
      'validate_session_token',
      { token: session_token }
    );

    if (sessionError || !sessionData?.[0]?.is_valid) {
      return new Response(JSON.stringify({ error: 'Invalid session' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Verify the document belongs to the user's company
    const userId = sessionData[0].user_id;
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('company_id')
      .eq('credential_user_id', userId)
      .eq('is_active', true)
      .maybeSingle();

    if (!profile?.company_id) {
      return new Response(JSON.stringify({ error: 'No company context' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: doc } = await supabase
      .from('compliance_documents')
      .select('id, company_id, file_path')
      .eq('file_path', file_path)
      .maybeSingle();

    if (!doc || doc.company_id !== profile.company_id) {
      return new Response(JSON.stringify({ error: 'Document not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: signed, error: signErr } = await supabase.storage
      .from('compliance-documents')
      .createSignedUrl(file_path, 300, download ? { download: true } : undefined);

    if (signErr || !signed?.signedUrl) {
      return new Response(JSON.stringify({ error: signErr?.message || 'Failed to sign URL' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ url: signed.signedUrl }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
