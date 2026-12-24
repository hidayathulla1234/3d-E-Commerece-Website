import type { Config } from '@netlify/functions';
import { errorResponse, jsonResponse } from './_lib/headers';
import { getSupabaseAdmin } from './_lib/supabaseAdmin';
import { contactSubmitSchema } from './_lib/validation';

export const config: Config = {
  path: '/api/contact',
  rateLimit: {
    windowSize: 300,
    windowLimit: 5,
    action: 'rate_limit',
    aggregateBy: ['ip'],
  },
};

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return errorResponse('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return errorResponse('Invalid JSON payload.', 400, 'INVALID_JSON');
  }

  const parsed = contactSubmitSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(
      parsed.error.issues[0]?.message || 'Invalid contact message.',
      400,
      'VALIDATION_ERROR',
    );
  }

  try {
    const supabaseAdmin = getSupabaseAdmin();
    const { data, error } = await supabaseAdmin
      .from('contact_messages')
      .insert({
        name: parsed.data.name,
        email: parsed.data.email,
        subject: parsed.data.subject,
        message: parsed.data.message,
      })
      .select('id, created_at')
      .single();

    if (error || !data) {
      return errorResponse('Unable to save your message right now.', 500, 'INSERT_FAILED');
    }

    return jsonResponse({
      submitted: true,
      id: data.id,
      createdAt: data.created_at,
    });
  } catch {
    return errorResponse('Unable to submit contact message.', 500, 'SERVER_ERROR');
  }
}
