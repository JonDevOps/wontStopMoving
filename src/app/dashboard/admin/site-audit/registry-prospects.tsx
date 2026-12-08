'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/firebase';
import { apiFetch } from '@/lib/api-client';
import { US_STATES } from '@/lib/registry';
import type { RegistryProspectPage } from '@/app/api/admin/site-audit/prospects/route';

export function RegistryProspects() {
  const auth = useAuth();
  const [state, setState] = useState('');
  const [noRegistrySite, setNoRegistrySite] = useState(false);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<RegistryProspectPage | null>(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!state) return;
    let current = true;
    const params = new URLSearchParams({ state, page: String(page), site: noRegistrySite ? 'missing' : 'all' });
    void apiFetch<RegistryProspectPage>(auth, `/api/admin/site-audit/prospects?${params}`)
      .then(data => { if (current) setResult(data); })
      .catch(err => { if (current) setError(err instanceof Error ? err.message : 'Could not load registry prospects.'); });
    return () => { current = false; };
  }, [auth, state, noRegistrySite, page, retry]);

  function clearResults() {
    setResult(null);
    setError('');
  }

  return (
    <Card className="print:hidden">
      <CardHeader>
        <CardTitle>Mover outreach prospects</CardTitle>
        <p className="text-sm text-muted-foreground">Browse likely movers by state, newest FMCSA records first. State formation dates appear when a business record is already on file.</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm">
            State
            <select className="rounded-md border bg-background px-3 py-2" value={state} onChange={event => {
              setState(event.target.value);
              setPage(1);
              clearResults();
            }}>
              <option value="">Choose a state</option>
              {US_STATES.map(code => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={noRegistrySite} onChange={event => {
              setNoRegistrySite(event.target.checked);
              setPage(1);
              clearResults();
            }} />
            No website in mover registry
          </label>
        </div>
        {error && (
          <div className="flex flex-wrap items-center gap-3">
            <p role="alert" className="text-sm text-destructive">{error}</p>
            <Button size="sm" variant="outline" onClick={() => {
              clearResults();
              setRetry(value => value + 1);
            }}>Retry</Button>
          </div>
        )}
        {state && !result && !error && <p role="status" className="text-sm text-muted-foreground">Loading registry prospects…</p>}
        {result && <p role="status" className="text-sm text-muted-foreground">{result.total.toLocaleString()} matching movers</p>}
        {!!result?.rows.length && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b">
                  <tr>
                    <th scope="col" className="p-2">Mover</th>
                    <th scope="col" className="p-2">FMCSA added</th>
                    <th scope="col" className="p-2">State formation</th>
                    <th scope="col" className="p-2">Website</th>
                    <th scope="col" className="p-2">Saved audit</th>
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map(row => (
                    <tr key={row.dot} className="border-b align-top">
                      <td className="p-2">
                        <Link className="font-semibold underline" href={`/dashboard/admin/movers?dot=${encodeURIComponent(row.dot)}&state=${state}`}>{row.name}</Link>
                        <p className="text-xs text-muted-foreground">{row.city}, {state} · USDOT {row.dot}</p>
                      </td>
                      <td className="p-2 whitespace-nowrap">{row.fmcsaAdded || 'Unknown'}</td>
                      <td className="p-2 whitespace-nowrap">{row.formed || 'Unknown'}</td>
                      <td className="p-2 break-all">{row.website || 'No known website'}</td>
                      <td className="p-2">
                        {row.audit ? (
                          <>
                            <p>{row.audit.score}/100 · {row.audit.auditedAt.slice(0, 10)}</p>
                            {row.audit.outreachStatus && <p className="text-xs text-muted-foreground">Outreach: {row.audit.outreachStatus}</p>}
                          </>
                        ) : 'Needs review'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {result.pages > 1 && (
              <div className="flex items-center gap-3 text-sm">
                <Button size="sm" variant="outline" disabled={result.page === 1} onClick={() => {
                  setPage(result.page - 1);
                  clearResults();
                }}>Previous</Button>
                <span>Page {result.page} of {result.pages}</span>
                <Button size="sm" variant="outline" disabled={result.page === result.pages} onClick={() => {
                  setPage(result.page + 1);
                  clearResults();
                }}>Next</Button>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
