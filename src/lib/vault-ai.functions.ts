import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { cloudRequestSchema, requireCloudConsent } from './vault-model';
import { requireSafeRequest } from './usage-policy';
import { SYSTEM_PROMPT, flagUncited } from './rag-prompt';

/** No readable archive lookups, conversation persistence, or payload logging. */
export const analyzeVaultEvidence=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(cloudRequestSchema).handler(async({data,context})=>{
  const consent=await context.supabase.from('vault_settings').select('cloud_ai_enabled').eq('user_id',context.userId).maybeSingle();
  if(consent.error)throw new Error('Could not verify AI consent. Nothing was sent to the AI service.');
  requireCloudConsent(consent.data?.cloud_ai_enabled===true,data.consent);
  requireSafeRequest(data.question);
  const limit=await context.supabase.rpc('reserve_cloud_request');if(limit.error)throw new Error(limit.error.message);
  const {streamResponse,GatewayError}=await import('@lovable.dev/ai-gateway');
  try{
    const stream=await streamResponse({model:'openai/gpt-6.1-sol',input:[{role:'system',content:SYSTEM_PROMPT},{role:'user',content:JSON.stringify({question:data.question,evidence:data.evidence})}],max_output_tokens:2500});
    let answer='';for await(const event of stream){if(event.type==='response.output_text.delta')answer+=event.delta;}
    if(!answer.trim())throw new Error('No answer returned. Your evidence remains saved encrypted.');
    return {answer:flagUncited(answer,data.evidence.map(r=>r.id))};
  }catch(e){if(e instanceof GatewayError)throw new Error('Cloud AI could not complete the request. Check service access or credits before trying again.');throw new Error('Cloud AI did not complete the request. No answer was saved.');}
});
