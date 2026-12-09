import { RoomState, SyncEvent } from '@/types';
export interface SyncRoomAdapter {
  join(roomId:string):Promise<RoomState>;
  leave():Promise<void>;
  send(e:SyncEvent):void;
  onEvent(cb:(e:SyncEvent)=>void):()=>void;
  /** offset = serverNow - clientNow; apply when scheduling playback */
  estimateClockOffsetMs():Promise<number>;
}
export const noopSync: SyncRoomAdapter = {
  async join(id){ return {roomId:id,trackId:null,playing:false,positionMs:0,serverTimeMs:Date.now(),participants:[]}; },
  async leave(){}, send(){}, onEvent(){ return ()=>{}; }, async estimateClockOffsetMs(){ return 0; } };
