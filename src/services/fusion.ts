import { sb } from '@/lib/supabase';
export interface Person{ id:string; username:string; display_name:string }
export interface Req{ id:string; status:'pending'|'accepted'|'declined'; from_id:string; to_id:string; from:Person; to:Person }
export const isMissing=(e:{code?:string;message?:string}|null|undefined)=>!!e&&(e.code==='PGRST205'||e.code==='42P01'||e.code==='PGRST200'||/schema cache|does not exist|relationship/i.test(e.message??''));
const real=(id:string)=>!!sb&&!id.startsWith('demo-');
export async function findUsers(q:string,me:string):Promise<Person[]>{
  if(!real(me)||q.trim().length<2) return [];
  const {data}=await sb!.from('profiles').select('id,username,display_name').ilike('username',`%${q.trim().replace(/[%_]/g,'')}%`).neq('id',me).limit(8);
  return (data??[]) as unknown as Person[]; }
export async function listRequests(me:string):Promise<{data:Req[];missing:boolean}>{
  if(!real(me)) return {data:[],missing:false};
  const {data,error}=await sb!.from('fusion_requests').select('id,status,from_id,to_id,from:profiles!fusion_requests_from_id_fkey(id,username,display_name),to:profiles!fusion_requests_to_id_fkey(id,username,display_name)').or(`from_id.eq.${me},to_id.eq.${me}`);
  return {data:(data??[]) as unknown as Req[],missing:isMissing(error)}; }
export async function respond(id:string){ const {error}=await sb!.from('fusion_requests').update({status:'accepted'}).eq('id',id); return !error; }
export async function removeReq(id:string){ const {error}=await sb!.from('fusion_requests').delete().eq('id',id); return !error; }
/** Smart connect: if they already asked you, this accepts; a declined/old request is replaced. */
export async function sendRequest(me:string,to:string):Promise<'sent'|'accepted'|'exists'|'error'>{
  const {data:ex}=await sb!.from('fusion_requests').select('id,status,from_id').or(`and(from_id.eq.${me},to_id.eq.${to}),and(from_id.eq.${to},to_id.eq.${me})`);
  const r=((ex??[]) as {id:string;status:string;from_id:string}[])[0];
  if(r){ if(r.status==='accepted') return 'exists'; if(r.status==='pending'){ if(r.from_id===me) return 'exists'; return (await respond(r.id))?'accepted':'error'; } await removeReq(r.id); }
  const {error}=await sb!.from('fusion_requests').insert({from_id:me,to_id:to}); return error?'error':'sent'; }
