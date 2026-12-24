import type { Config } from '@netlify/functions';
import { errorResponse, jsonResponse } from './_lib/headers';
import {
  getPaymentMode,
  PaymentConfigError,
  verifyRazorpayWebhookSignature,
} from './_lib/razorpay';
import { getSupabaseAdmin } from './_lib/supabaseAdmin';

export const config: Config = {
  path: '/api/webhooks/razorpay',
};

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        method?: string;
        status?: string;
        error_code?: string;
        error_description?: string;
      };
    };
    order?: {
      entity?: {
        id?: string;
      };
    };
  };
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return errorResponse('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
  }

  const mode = getPaymentMode();
  if (mode !== 'razorpay') {
    return errorResponse(
      'Razorpay webhook is inactive while PAYMENT_MODE is set to mock.',
      400,
      'MOCK_MODE_ACTIVE',
    );
  }

  const signature = req.headers.get('x-razorpay-signature') || '';
  if (!signature) {
    return errorResponse('Missing X-Razorpay-Signature header.', 400, 'MISSING_SIGNATURE');
  }

  // Read RAW body text before parsing JSON so HMAC verification is exact
  const rawBody = await req.text();

  try {
    const valid = verifyRazorpayWebhookSignature(rawBody, signature);
    if (!valid) {
      return errorResponse('Invalid webhook signature.', 400, 'INVALID_SIGNATURE');
    }

    const body = JSON.parse(rawBody) as RazorpayWebhookPayload;
    const eventType = body.event || '';
    const paymentEntity = body.payload?.payment?.entity;
    const orderEntity = body.payload?.order?.entity;

    const razorpayOrderId = paymentEntity?.order_id || orderEntity?.id || '';
    const razorpayPaymentId = paymentEntity?.id || '';
    const eventId =
      req.headers.get('x-razorpay-event-id') ||
      (razorpayPaymentId ? `${eventType}:${razorpayPaymentId}` : `${eventType}:${razorpayOrderId}`);

    if (!razorpayOrderId) {
      return jsonResponse({ received: true, ignored: true });
    }

    const supabaseAdmin = getSupabaseAdmin();

    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      if (!razorpayPaymentId) {
        return jsonResponse({ received: true, ignored: true });
      }
      await supabaseAdmin.rpc('confirm_paid_order_atomic', {
        p_razorpay_order_id: razorpayOrderId,
        p_razorpay_payment_id: razorpayPaymentId,
        p_event_id: eventId,
        p_method: paymentEntity?.method || 'razorpay',
        p_raw_summary: {
          source: 'webhook',
          eventType,
        },
      });
    } else if (eventType === 'payment.failed') {
      const { data: order } = await supabaseAdmin
        .from('orders')
        .select('id, status')
        .eq('razorpay_order_id', razorpayOrderId)
        .maybeSingle();

      if (order && order.status === 'pending_payment') {
        await supabaseAdmin.rpc('release_order_reservation_atomic', {
          p_order_id: order.id,
          p_new_status: 'payment_failed',
          p_note:
            paymentEntity?.error_description || 'Razorpay webhook reported payment.failed',
        });
      }
    }

    return jsonResponse({ received: true, eventType });
  } catch (err) {
    if (err instanceof PaymentConfigError) {
      return errorResponse(err.message, err.status, err.code);
    }
    return errorResponse('Webhook processing failed.', 500, 'WEBHOOK_ERROR');
  }
}
