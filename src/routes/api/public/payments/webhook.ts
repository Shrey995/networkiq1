import { createFileRoute } from '@tanstack/react-router';
import { subscriptionEvent,verifiedPaymentEvent } from '@/lib/payments.server';
export const Route=createFileRoute('/api/public/payments/webhook')({server:{handlers:{POST:async({request})=>{
  const env=new URL(request.url).searchParams.get('env');if(env!=='sandbox'&&env!=='live')return new Response('Invalid environment',{status:400});
  let raw:unknown;try{raw=await verifiedPaymentEvent(request,env);}catch{return new Response('Invalid signature',{status:400});}
  const parsed=subscriptionEvent.safeParse(raw);if(!parsed.success){if(raw&&typeof raw==='object'&&'event_type' in raw&&typeof raw.event_type==='string'&&!raw.event_type.startsWith('subscription.'))return Response.json({received:true});return new Response('Invalid subscription event',{status:400});}
  const event=parsed.data;const d=event.data;const first=d.items[0];const price=first?.price.import_meta?.external_id;const product=first?.product.import_meta?.external_id;
  if(!price||!product||!d.custom_data?.userId)return new Response('Missing subscription mapping',{status:422});
  const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
  const previous=await supabaseAdmin.from('subscriptions').select('current_period_start,current_period_end').eq('paddle_subscription_id',d.id).eq('environment',env).maybeSingle();
  if(previous.error)return new Response('Subscription lookup failed',{status:500});
  const result=await supabaseAdmin.rpc('apply_subscription_event',{p_subscription_id:d.id,p_customer_id:d.customer_id,p_user_id:d.custom_data.userId,p_product_id:product,p_price_id:price,p_status:d.status,p_start:d.current_billing_period?.starts_at??previous.data?.current_period_start??event.occurred_at,p_end:d.current_billing_period?.ends_at??previous.data?.current_period_end??event.occurred_at,p_cancel:d.scheduled_change?.action==='cancel',p_environment:env,p_event_at:event.occurred_at});
  if(result.error)return new Response('Subscription update failed',{status:500});return Response.json({received:true});
}}}});