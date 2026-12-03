import { z } from 'zod';
export type PaymentEnvironment='sandbox'|'live';
function secret(name:string){const value=process.env[name];if(!value)throw new Error('Payments are not configured.');return value;}
export async function gatewayFetch(env:PaymentEnvironment,path:string,init?:RequestInit){
  const headers=new Headers(init?.headers);headers.set('Content-Type','application/json');headers.set('X-Connection-Api-Key',secret(env==='sandbox'?'PADDLE_SANDBOX_API_KEY':'PADDLE_LIVE_API_KEY'));headers.set('Lovable-API-Key',secret('LOVABLE_API_KEY'));
  return fetch(`https://connector-gateway.lovable.dev/paddle${path}`,{...init,headers});
}
const item=z.object({price:z.object({import_meta:z.object({external_id:z.string()}).nullish()}),product:z.object({import_meta:z.object({external_id:z.string()}).nullish()})});
export const subscriptionEvent=z.object({event_id:z.string(),event_type:z.enum(['subscription.created','subscription.updated','subscription.canceled']),occurred_at:z.string().datetime(),data:z.object({id:z.string(),customer_id:z.string(),status:z.string(),custom_data:z.object({userId:z.string().uuid()}).nullish(),items:z.array(item),current_billing_period:z.object({starts_at:z.string(),ends_at:z.string()}).nullable(),scheduled_change:z.object({action:z.string()}).nullish()})});
export async function verifyPaymentSignature(body:string,signature:string,signingSecret:string,now=Date.now()){
  const fields=signature.split(';').map(part=>part.split('='));const timestamp=fields.find(([k])=>k==='ts')?.[1];const hashes=fields.filter(([k])=>k==='h1').flatMap(([,v])=>v?[v]:[]);
  if(!timestamp||!/^\d+$/.test(timestamp)||Math.abs(now/1000-Number(timestamp))>300) return false;
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(signingSecret),{name:'HMAC',hash:'SHA-256'},false,['verify']);
  for(const hash of hashes){if(!/^[a-f0-9]{64}$/i.test(hash))continue;const bytes=Uint8Array.from(hash.match(/../g)??[],pair=>parseInt(pair,16));if(await crypto.subtle.verify('HMAC',key,bytes,new TextEncoder().encode(`${timestamp}:${body}`)))return true;}
  return false;
}
export async function verifiedPaymentEvent(request:Request,env:PaymentEnvironment){const body=await request.text();const signature=request.headers.get('paddle-signature');if(!signature||!await verifyPaymentSignature(body,signature,secret(env==='sandbox'?'PAYMENTS_SANDBOX_WEBHOOK_SECRET':'PAYMENTS_LIVE_WEBHOOK_SECRET')))throw new Error('Invalid payment signature');return JSON.parse(body) as unknown;}