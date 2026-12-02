import { useEffect,useState } from 'react';
import { Palette } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu,DropdownMenuContent,DropdownMenuItem,DropdownMenuLabel,DropdownMenuSeparator,DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
export function VaultTheme(){
  const [mode,setMode]=useState('light');const [accent,setAccent]=useState('blue');const [ready,setReady]=useState(false);
  useEffect(()=>{setMode(localStorage.getItem('niq-mode')==='dark'?'dark':'light');setAccent(localStorage.getItem('niq-accent')??'blue');setReady(true);},[]);
  useEffect(()=>{if(!ready)return;document.documentElement.classList.toggle('dark',mode==='dark');document.documentElement.dataset['accent']=accent;localStorage.setItem('niq-mode',mode);localStorage.setItem('niq-accent',accent);},[mode,accent,ready]);
  return <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" title="Theme"><Palette className="size-4"/></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuLabel>Appearance</DropdownMenuLabel>{['light','dark'].map(m=><DropdownMenuItem key={m} onSelect={()=>setMode(m)}>{m==='light'?'Light':'Dark'} {mode===m?'✓':''}</DropdownMenuItem>)}<DropdownMenuSeparator/>{[['blue','Ocean'],['emerald','Emerald'],['rose','Rose'],['amber','Sunset'],['violet','Violet']].map(([k,label])=><DropdownMenuItem key={k} onSelect={()=>{if(k)setAccent(k);}}><span className="size-3 rounded-full" data-swatch={k}/>{label} {accent===k?'✓':''}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu>;
}
