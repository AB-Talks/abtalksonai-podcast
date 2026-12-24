// GET /api/studio/offer: the offer to show on the Studio page, if it is switched on.
import {db,json} from '../../server/studio.js';

export async function GET(){
  try{
    const sql=db();
    const [row]=await sql`select text, enabled from studio_offer where id=1`;
    return json(row?.enabled?{enabled:true,text:row.text}:{enabled:false,text:''});
  }catch(e){
    // Better no offer than one the team may have switched off.
    console.error('studio offer failed',e);
    return json({enabled:false,text:''});
  }
}
