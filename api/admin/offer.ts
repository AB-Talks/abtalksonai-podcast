// GET /api/admin/offer  and  PATCH {text, enabled}: the Studio page offer.
import {db,json} from '../../server/studio.js';
import {adminFrom} from '../../server/admin.js';
import {offerFrom} from '../../server/offer.js';

export async function GET(request:Request){
  if(!adminFrom(request))return json({error:'Not signed in.'},401);
  const sql=db();
  const [row]=await sql`select text, enabled, updated_by, updated_at from studio_offer where id=1`;
  return json({offer:row??{text:'',enabled:false}});
}

export async function PATCH(request:Request){
  const admin=adminFrom(request);
  if(!admin)return json({error:'Not signed in.'},401);
  let body:any;
  try{body=await request.json()}catch{return json({error:'Bad request.'},400)}
  const offer=offerFrom(body);
  if('error' in offer)return json({error:offer.error},400);
  const sql=db();
  const [row]=await sql`
    insert into studio_offer (id, text, enabled, updated_by) values (1, ${offer.text}, ${offer.enabled}, ${admin})
    on conflict (id) do update set text=excluded.text, enabled=excluded.enabled, updated_by=excluded.updated_by, updated_at=now()
    returning text, enabled, updated_by, updated_at`;
  console.log('admin offer update',admin,offer.enabled);
  return json({offer:row});
}
