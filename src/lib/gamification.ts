export type Activity={connections:number;documents:number;topics:number;chats:number;collections:number;goals:number};
export function xpFor(a:Activity){return Math.min(a.connections,2000)+Math.min(a.documents,2000)*2+a.chats*25+a.collections*40+a.goals*30+a.topics*5;}
export function levelFor(xp:number){let level=1,need=100,acc=0;while(xp>=acc+need){acc+=need;level++;need=Math.round(need*1.5);}return {level,into:xp-acc,need};}
const titles=['Newcomer','Connector','Networker','Insider','Strategist','Super-connector','Network Oracle'];
export function computeProgress(a:Activity){const xp=xpFor(a);const {level,into,need}=levelFor(xp);
  const badges=[
    {name:'Archive Pioneer',description:'Import your first archive records',progress:a.documents+a.connections,goal:1},
    {name:'Network of 500',description:'Have 500 connections imported',progress:a.connections,goal:500},
    {name:'Curious Mind',description:'Start 5 saved chats with NetworkIQ',progress:a.chats,goal:5},
    {name:'Curator',description:'Create 3 collections',progress:a.collections,goal:3},
    {name:'Goal Setter',description:'Add a career goal',progress:a.goals,goal:1},
    {name:'Polymath',description:'Have 20 topics detected in your archive',progress:a.topics,goal:20},
  ].map(b=>({...b,earned:b.progress>=b.goal}));
  return {xp,level,title:titles[Math.min(level-1,titles.length-1)]??'Network Oracle',pct:Math.round(into/need*100),toNext:need-into,badges};}
