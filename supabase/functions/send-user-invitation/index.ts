
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

// For now, we'll just log the invitation instead of sending emails
// To enable email sending, users need to set up Resend API key

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface InvitationRequest {
  email: string;
  name: string;
  role: string;
  invitedBy: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, name, role, invitedBy }: InvitationRequest = await req.json();

    console.log('Sending invitation email to:', email);

    // Create the signup URL - users will be redirected here to complete registration
    const signupUrl = `${req.headers.get('origin') || 'http://localhost:3000'}/auth/signup?email=${encodeURIComponent(email)}&name=${encodeURIComponent(name)}&role=${encodeURIComponent(role)}`;

    // For now, just log the invitation (email functionality can be added later with Resend)
    console.log('Invitation details:', {
      email,
      name,
      role,
      invitedBy,
      signupUrl
    });

    const emailResponse = {
      success: true,
      message: 'Invitation logged successfully',
      data: { id: `mock-${Date.now()}` }
    };

    console.log("Invitation processed successfully:", emailResponse);

    return new Response(JSON.stringify({ 
      success: true, 
      messageId: emailResponse.data?.id 
    }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error sending invitation email:", error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message 
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
