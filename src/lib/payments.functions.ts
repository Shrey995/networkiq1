import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { gatewayFetch } from './payments.server';
import { PRO_PLAN } from './usage-policy';
const environment=z.object({environment:z.enum(['sandbox','live'])});
export const resolveProPrice=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(environment).handler(async({data})=>{
  const response=await gatewayFetch(data.environment,`/prices?external_id=${PRO_PLAN.priceId}`);if(!response.ok)throw new Error('Could not load the subscription price.');
  const value=z.object({data:z.array(z.object({id:z.string(),unit_price:z.object({amount:z.string(),currency_code:z.string()})}))}).parse(await response.json());const price=value.data[0];if(!price)throw new Error('The subscription is not available yet.');return {id:price.id,amount:price.unit_price.amount,currency:price.unit_price.currency_code};
});
export const customerPortal=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(environment).handler(async({data,context})=>{
  const row=await context.supabase.from('subscriptions').select('paddle_customer_id,paddle_subscription_id').eq('user_id',context.userId).eq('environment',data.environment).order('created_at',{ascending:false}).limit(1).maybeSingle();
  if(row.error||!row.data)throw new Error('No subscription found.');const response=await gatewayFetch(data.environment,`/customers/${encodeURIComponent(row.data.paddle_customer_id)}/portal-sessions`,{method:'POST',body:JSON.stringify({subscription_ids:[row.data.paddle_subscription_id]})});if(!response.ok)throw new Error('Could not open subscription management.');
  const value=z.object({data:z.object({urls:z.object({general:z.object({overview:z.string().url()})})})}).parse(await response.json());return value.data.urls.general.overview;
});