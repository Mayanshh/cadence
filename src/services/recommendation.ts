import { CATALOG } from './catalog';
import { FeedSection, InteractionEvent, Track } from '@/types';
export interface RecommendationProvider {
  getHomeFeed():Promise<FeedSection[]>;
  getNextTrackRecommendations(current:Track,n:number):Promise<Track[]>;
  getSimilarTracks(id:string):Promise<Track[]>;
  recordInteractionEvent(e:InteractionEvent):Promise<void>;
}
export const mockRecommender: RecommendationProvider = {
  async getHomeFeed(){ return [
    {id:'c',title:'Listen now',kind:'continue',tracks:CATALOG.slice(0,4)},
    {id:'f',title:'For you',kind:'foryou',tracks:CATALOG.slice(2,7)},
    {id:'g',title:'More to discover',kind:'grid',tracks:CATALOG.slice(4)}]; },
  async getNextTrackRecommendations(c,n){ return CATALOG.filter(t=>t.artist===c.artist||t.id!==c.id).slice(0,n); },
  async getSimilarTracks(id){ const t=CATALOG.find(x=>x.id===id); return CATALOG.filter(x=>x.id!==id&&t&&Math.abs(x.hue-t.hue)<130); },
  async recordInteractionEvent(){ /* POST to backend later */ },
};
