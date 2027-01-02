// GET /api/admin/session: who is signed in. DELETE: sign out.
import {json} from '../../server/studio.js';
import {adminFrom,clearCookie,isSuperAdmin} from '../../server/admin.js';

export function GET(request:Request){
  const email=adminFrom(request);
  return email?json({email,super:isSuperAdmin(email)}):json({error:'Not signed in.'},401);
}

export function DELETE(){
  const res=json({ok:true});
  res.headers.set('Set-Cookie',clearCookie());
  return res;
}
