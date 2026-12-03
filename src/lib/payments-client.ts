export function paymentEnvironment():'sandbox'|'live'{return import.meta.env['VITE_PAYMENTS_CLIENT_TOKEN']?.startsWith('test_')?'sandbox':'live';}
export async function checkoutPro(priceId:string,userId:string,email:string|undefined){
  const {initializePaddle}=await import('@paddle/paddle-js');
  const paddle=await initializePaddle({token:import.meta.env['VITE_PAYMENTS_CLIENT_TOKEN'],environment:paymentEnvironment()==='sandbox'?'sandbox':'production'});
  if(!paddle)throw new Error('Checkout could not load.');
  paddle.Checkout.open({items:[{priceId,quantity:1}],customData:{userId},...(email?{customer:{email}}:{}),settings:{displayMode:'overlay',allowLogout:false,successUrl:`${window.location.origin}/plans`}});
}