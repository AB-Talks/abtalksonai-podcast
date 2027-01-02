// GET /api/event/guests: the guests on /event, as saved in /admin. ?photo=<id> sends an uploaded picture.
// An empty list means "keep the guests written in the page".
import {db,json} from '../../server/studio.js';
import {EVENT} from '../../src/event-rules.js';

export async function GET(request:Request){
  const photo=new URL(request.url).searchParams.get('photo');
  try{
    const sql=db();
    if(photo){
      const [row]=await sql`select photo from event_guests where id=${photo} and event=${EVENT.id}`;
      const data=/^data:(image\/\w+);base64,(.+)$/.exec(row?.photo??'');
      if(!data)return json({error:'Not found.'},404);
      // the address changes whenever the guest is saved, so it can be kept
      return new Response(Buffer.from(data[2],'base64'),{headers:{'Content-Type':data[1],'Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'}});
    }
    const rows=await sql`select id, name, role, company, linkedin, country, updated_at,
      case when photo like 'data:%' then null else photo end as file
      from event_guests where event=${EVENT.id} order by position, name`;
    return json({guests:rows.map((g:any)=>({name:g.name,role:g.role,company:g.company,linkedin:g.linkedin,country:g.country,
      photo:g.file??`/api/event/guests?photo=${encodeURIComponent(g.id)}&v=${new Date(g.updated_at).getTime()}`}))});
  }catch(e){
    console.error('event guests failed',e);
    return json({guests:[]});
  }
}
