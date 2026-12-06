import { useState,type ReactNode } from 'react';
import { Link,useLocation } from '@tanstack/react-router';
import { LayoutDashboard,Sparkles,Users,BookOpen,ChartNoAxesCombined,GraduationCap,Briefcase,HeartHandshake,ScanSearch,Folder,Settings,PanelLeft,Upload,LockKeyhole,LogOut,FileUser,Trophy,MessagesSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Brand } from './brand';
import { useVault } from './vault/context';
import { VaultImport } from './vault/import';
import { VaultTheme } from './vault/theme';
import { QuickSearch } from './vault/quick-search';
import { supabase } from '@/integrations/supabase/client';
const navGroups=[
  {label:'Discover',items:[
    {name:'Overview',path:'/',icon:LayoutDashboard},
    {name:'Ask NetworkIQ',path:'/ask',icon:Sparkles},
    {name:'People',path:'/people',icon:Users},
    {name:'Lead research',path:'/leads',icon:ScanSearch},
    {name:'Talent search',path:'/hires',icon:Briefcase},
  ]},
  {label:'Your archive',items:[
    {name:'Knowledge',path:'/knowledge',icon:BookOpen},
    {name:'Interactions',path:'/interactions',icon:MessagesSquare},
    {name:'Relationships',path:'/relationships',icon:HeartHandshake},
    {name:'Patterns',path:'/patterns',icon:ChartNoAxesCombined},
    {name:'Content',path:'/content',icon:ChartNoAxesCombined},
    {name:'Learning',path:'/learning',icon:GraduationCap},
  ]},
  {label:'Workspace',items:[
    {name:'Resume builder',path:'/resume',icon:FileUser},
    {name:'Past resumes',path:'/past-resumes',icon:FileUser},
    {name:'Collections',path:'/collections',icon:Folder},
    {name:'Achievements',path:'/achievements',icon:Trophy},
    {name:'Plans',path:'/plans',icon:Briefcase},
    {name:'Settings',path:'/settings',icon:Settings},
  ]},
] as const;
const navItems=navGroups.flatMap(g=>[...g.items]);
export function Shell({children}:{children:ReactNode}){
  const v=useVault();const location=useLocation();const [mobile,setMobile]=useState(false);const [upload,setUpload]=useState(false);const current=navItems.find(m=>m.path===location.pathname)?.name??'Archive evidence';
  return <div>{mobile&&<div className="fixed inset-0 z-30 bg-foreground/20 md:hidden" onClick={()=>setMobile(false)}/>}<aside className={`app-sidebar ${mobile?'open':''}`}><Link to="/" className="px-7 py-7"><Brand/></Link><div className="mx-5 mb-5 flex items-center gap-2 text-xs text-success"><LockKeyhole className="size-4"/>Personal encrypted vault</div><nav className="flex-1 overflow-y-auto px-3">{navGroups.map(g=><div key={g.label}><p className="nav-label">{g.label}</p>{g.items.map(m=><Button key={m.path} asChild variant="ghost" className={`nav-item ${location.pathname===m.path?'active':''}`}><Link to={m.path} onClick={()=>setMobile(false)}><m.icon className="size-4"/>{m.name}</Link></Button>)}</div>)}</nav><div className="flex items-center justify-between border-t p-4"><Button variant="ghost" size="sm" disabled={v.saving} onClick={v.lock}><LockKeyhole/>Lock</Button><Button variant="ghost" title="Sign out" size="icon" disabled={v.saving} onClick={()=>{v.lock();void supabase.auth.signOut();}}><LogOut className="size-4"/></Button></div></aside><div className="app-main"><header className="app-topbar"><div className="flex min-w-0 items-center gap-2"><Button variant="ghost" title="Open navigation" size="icon" className="md:hidden" onClick={()=>setMobile(!mobile)}><PanelLeft/></Button><span className="truncate text-xs">{current}</span></div><div className="flex shrink-0 items-center gap-2"><span role="status" className="hidden text-xs text-muted-foreground sm:inline">{v.saving?'Encrypting…':'Saved encrypted'}</span><QuickSearch/><VaultTheme/><Button title="Import archive" variant="outline" size="sm" disabled={v.saving} onClick={()=>setUpload(true)}><Upload className="size-4"/><span className="hidden sm:inline">Import</span></Button></div></header><main className="page-content min-w-0 fade-in">{children}</main><footer className="flex flex-wrap justify-between gap-3 border-t px-6 py-5 text-xs text-muted-foreground"><span>NetworkIQ · Evidence, not assumptions. Not affiliated with LinkedIn.</span><div className="flex gap-4"><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link><Link to="/safety">LinkedIn & safe use</Link></div></footer></div><VaultImport open={upload} onOpenChange={setUpload}/></div>;
}
