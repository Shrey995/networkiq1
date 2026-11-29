import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { validateQuerySearch } from '@/lib/route-search';

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
  it.each(['auth','ask','research','people','knowledge','career','content','learning','relationships','collections','settings','privacy','terms','reset-password'])('matches /%s as a real destination', (path) => {
    const router = createRouter({routeTree,context:{queryClient:new QueryClient()}});
    const match=router.matchRoutes(`/${path}`).at(-1);
    expect(match?.routeId).toBe(['auth','privacy','terms','reset-password'].includes(path)?`/${path}`:`/_authenticated/${path}`);
  });
  it.each(['person','document'])('matches the %s detail route and preserves its ID', (kind) => {
    const router=createRouter({routeTree,context:{queryClient:new QueryClient()}});
    const match=router.matchRoutes(`/${kind}/record-123`).at(-1);
    expect(match?.routeId).toBe(`/_authenticated/${kind}/$id`);
    const params=match?.params;
    expect(params && 'id' in params ? params.id : undefined).toBe('record-123');
  });
  it('accepts an optional query on Ask and Knowledge links',()=>{
    expect(validateQuerySearch({q:'AI engineering'})).toEqual({q:'AI engineering'});
    expect(validateQuerySearch({})).toEqual({});
    expect(validateQuerySearch({q:123})).toEqual({});
  });
});
