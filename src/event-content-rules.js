// What a super admin may save for the /event page. Used by api/admin/content.ts and the local demo.
export const VIDEO_SECONDS=300; // startup videos play for at most 5 minutes
export const PHOTO_LIMIT=400_000; // characters of an uploaded picture; /admin shrinks it well below this
/** Where a guest can be from; the globe knows where each one is (public/event/globe-dash.js). */
export const COUNTRIES=['India','USA','Dubai','UK','Canada','Germany','Singapore','Australia','Israel'];
const YOUTUBE=/^https:\/\/(www\.|m\.)?(youtube\.com\/(watch\?(.*&)?v=|shorts\/|embed\/)|youtu\.be\/)[\w-]{11}/;

const text=v=>String(v??'').replace(/\s+/g,' ').trim();
const position=v=>Number.isFinite(Number(v))&&v!==''&&v!==null?Math.max(0,Math.min(9999,Math.round(Number(v)))):100;

function lengths(item,limits,errors){
  for(const [k,max,required] of limits){
    if(required&&!item[k])errors[k]=`Enter the ${k}.`;
    else if(item[k].length>max)errors[k]=`Use ${max} characters or fewer for the ${k}.`;
  }
}

/** @returns {{item:any}|{error:string}} */
export function guestFrom(d){
  const item={name:text(d?.name),role:text(d?.role),company:text(d?.company),linkedin:text(d?.linkedin),photo:String(d?.photo??''),country:text(d?.country),position:position(d?.position)};
  const errors={};
  lengths(item,[['name',80,true],['role',100,false],['company',100,false],['linkedin',200,false]],errors);
  if(item.linkedin&&!/^https:\/\/([a-z]+\.)?linkedin\.com\//.test(item.linkedin))errors.linkedin='Use a full LinkedIn address, starting with https://';
  if(item.country&&!COUNTRIES.includes(item.country))errors.country='Choose a country from the list.';
  const uploaded=/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$/.test(item.photo)&&item.photo.length<=PHOTO_LIMIT;
  if(!uploaded&&!/^\/event\/[\w./-]+\.(webp|jpe?g|png)$/.test(item.photo))errors.photo='Choose a picture.';
  const first=Object.values(errors)[0];
  return first?{error:String(first)}:{item};
}

/** @returns {{item:any}|{error:string}} */
export function startupFrom(d){
  const item={name:text(d?.name),domain:text(d?.domain),description:text(d?.description),video:text(d?.video),position:position(d?.position)};
  const errors={};
  lengths(item,[['name',80,true],['domain',80,true],['description',300,true],['video',300,false]],errors);
  if(item.video&&!YOUTUBE.test(item.video))errors.video='Use a YouTube link for the video.';
  const first=Object.values(errors)[0];
  return first?{error:String(first)}:{item};
}
