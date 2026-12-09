export interface Track { id:string; title:string; artist:string; album:string; src:string; art:string; hue:number; duration:number; genre?:string; url?:string; explicit?:boolean }
export type Repeat = 'off'|'all'|'one';
export interface FeedSection { id:string; title:string; kind:'continue'|'foryou'|'grid'; tracks:Track[] }
// ---- Future: listen together ----
export type Role = 'host'|'listener';
export interface Participant { id:string; name:string; role:Role; online:boolean }
export interface RoomState { roomId:string; trackId:string|null; playing:boolean; positionMs:number; serverTimeMs:number; participants:Participant[] }
export type SyncEvent =
 | {type:'play'|'pause'; atServerMs:number; positionMs:number}
 | {type:'seek'; atServerMs:number; positionMs:number}
 | {type:'track'; trackId:string; atServerMs:number}
 | {type:'presence'; participants:Participant[]};
// ---- Future: matching ----
export interface TasteProfile { userId:string; genres:Record<string,number>; moods:string[] }
export interface Compatibility { userId:string; score:number; shared:string[] }
export type InteractionEvent = {trackId:string; kind:'play'|'skip'|'like'|'complete'; at:number};
