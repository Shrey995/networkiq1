import { describe,it,expect } from 'vitest';
import { computeProgress,levelFor } from '@/lib/gamification';
const zero={connections:0,documents:0,topics:0,chats:0,collections:0,goals:0};
describe('gamification',()=>{
  it('starts at level 1 with no badges for an empty workspace',()=>{const p=computeProgress(zero);expect(p.level).toBe(1);expect(p.badges.some(b=>b.earned)).toBe(false);});
  it('levels up after 100 XP',()=>{expect(levelFor(100).level).toBe(2);expect(levelFor(99).level).toBe(1);});
  it('awards Curious Mind at 5 chats',()=>{expect(computeProgress({...zero,chats:5}).badges.find(b=>b.name==='Curious Mind')?.earned).toBe(true);});
});
