// The Studio page offer: its rules, shared by the admin API and local development.
export const OFFER_MAX=160;

/** Checks what the admin sent. An offer that is switched on needs some text. */
export function offerFrom(body){
  if(typeof body?.enabled!=='boolean')return {error:'Choose whether the offer is on or off.'};
  const text=String(body.text??'').replace(/\s+/g,' ').trim();
  if(text.length>OFFER_MAX)return {error:`Keep the offer to ${OFFER_MAX} characters or fewer.`};
  if(body.enabled&&!text)return {error:'Write the offer before switching it on.'};
  return {enabled:body.enabled,text};
}
