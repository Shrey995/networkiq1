import { queryOptions,useQuery } from '@tanstack/react-query';
import { getWorkspace } from '@/lib/workspace.functions';
import { useAuth } from './auth-context';
export const workspaceOptions=queryOptions({queryKey:['workspace'],queryFn:()=>getWorkspace(),staleTime:30000});
export function useWorkspace(){const {user}=useAuth();return useQuery({...workspaceOptions,enabled:!!user});}