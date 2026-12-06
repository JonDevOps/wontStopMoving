'use client';

import { useCallback, useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/firebase';
import { apiFetch } from '@/lib/api-client';
import { DISCOUNT_TYPES, type DiscountType } from '@/lib/discount-verification';

type Status = 'pending' | 'approved' | 'rejected';
type Item = {
  uid: string; name: string; email: string; type: DiscountType; status: Status; active: boolean;
  submittedAt: number | null; reviewedAt: number | null; expiresAt: number | null;
  rejectionReason: string | null; hasDocument: boolean;
  submissionId: string | null; needsCleanup: boolean;
};
type Preview = { uid: string; url: string; contentType: string };

const when = (ms: number | null) => (ms ? new Date(ms).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }) : '—');

function DiscountChecks() {
  const auth = useAuth();
  const [status, setStatus] = useState<Status>('pending');
  const [items, setItems] = useState<Item[] | null>(null);
  const [notice, setNotice] = useState('');
  const [preview, setPreview] = useState<Preview | null>(null);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [inPersonChecks, setInPersonChecks] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    setItems(null);
    try { setItems((await apiFetch<{ items: Item[] }>(auth, `/api/admin/discount-verifications?status=${status}`)).items); }
    catch (e) { setNotice(e instanceof Error ? e.message : 'Could not load.'); setItems([]); }
  }, [auth, status]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url); }, [preview]);

  const view = async (uid: string) => {
    try {
      const res = await fetch(`/api/admin/discount-verifications/${encodeURIComponent(uid)}/document`, {
        headers: { Authorization: `Bearer ${await auth.currentUser?.getIdToken()}` },
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Could not open the document.');
      const blob = await res.blob();
      setPreview({ uid, url: URL.createObjectURL(blob), contentType: blob.type });
    } catch (e) { setNotice(e instanceof Error ? e.message : 'Could not open the document.'); }
  };

  const decide = async (item: Item, decision: 'approve' | 'reject' | 'cleanup') => {
    const { uid, submissionId } = item;
    if (!submissionId) return;
    setBusy(uid);
    try {
      const { cleanupPending } = await apiFetch<{ cleanupPending: boolean }>(auth, '/api/admin/discount-verifications', {
        uid, submissionId, decision, reason: reasons[uid] || '', verifiedInPerson: inPersonChecks[submissionId] === true,
      });
      const message = decision === 'approve' ? 'Approved.' : decision === 'reject' ? 'Rejected. The customer will see your reason.' : 'Document removed from active storage.';
      setNotice(cleanupPending ? 'The decision is saved. Retry document removal on the approved or rejected tab.' : message);
      if (preview?.uid === uid) setPreview(null);
      await load();
    } catch (e) { setNotice(e instanceof Error ? e.message : 'That didn’t work.'); }
    finally { setBusy(''); }
  };

  return (
    <div className="p-4 sm:p-8 space-y-6 max-w-5xl">
      <div>
        <h1 className="text-3xl font-black text-primary uppercase">Discount checks</h1>
        <p className="text-muted-foreground">
          Verify military eligibility in person. Check that student and senior proof is current and matches the account before you decide. Approvals last 12 months for students, 24 for military, and don’t expire for seniors.
        </p>
      </div>
      <div className="flex gap-2" role="tablist" aria-label="Filter by status">
        {(['pending', 'approved', 'rejected'] as Status[]).map(s => (
          <Button key={s} role="tab" aria-selected={status === s} variant={status === s ? 'default' : 'outline'} size="sm" onClick={() => setStatus(s)}>
            {s[0].toUpperCase() + s.slice(1)}
          </Button>
        ))}
      </div>
      {notice && <p role="status" className="text-sm">{notice}</p>}
      {!items ? <p>Loading…</p> : items.length === 0 ? <p className="text-muted-foreground">Nothing here.</p> : (
        <ul className="space-y-3">{items.map(i => (
          <li key={i.uid} className="bg-white rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap justify-between gap-2">
              <div>
                <div className="font-bold">{i.name || i.email || i.uid} <Badge className="border-none bg-blue-100 text-blue-800">{DISCOUNT_TYPES[i.type].label}</Badge></div>
                <p className="text-xs text-muted-foreground">
                  {i.email} · sent {when(i.submittedAt)}
                  {i.reviewedAt ? ` · reviewed ${when(i.reviewedAt)}` : ''}
                  {i.status === 'approved' ? (i.expiresAt ? ` · valid until ${new Date(i.expiresAt).toLocaleDateString()}` : ' · no expiry') : ''}
                  {i.status === 'approved' && !i.active ? ' · expired' : ''}
                </p>
                {i.rejectionReason && <p className="text-xs">Reason: {i.rejectionReason}</p>}
              </div>
              {i.needsCleanup && <Button variant="outline" size="sm" disabled={busy === i.uid} onClick={() => void decide(i, 'cleanup')}>Retry document removal</Button>}
              {i.status === 'pending' && i.hasDocument && (
                <Button variant="outline" size="sm" onClick={() => void view(i.uid)}>View document</Button>
              )}
            </div>
            {preview?.uid === i.uid && (
              <div className="border rounded-lg overflow-hidden bg-slate-50">
                {preview.contentType === 'application/pdf'
                  ? <a href={preview.url} target="_blank" rel="noopener noreferrer" className="block p-3 text-sm font-bold underline">Open the PDF</a>
                  // eslint-disable-next-line @next/next/no-img-element
                  : <img src={preview.url} alt={`Discount proof from ${i.name || i.email}`} className="max-h-[480px] mx-auto" />}
              </div>
            )}
            {i.status === 'pending' && (
              <div className="flex flex-wrap gap-2 items-center">
                {i.type === 'military' && i.submissionId && <label className="flex basis-full items-center gap-2 text-sm">
                  <input type="checkbox" checked={inPersonChecks[i.submissionId] === true} onChange={e => {
                    const checked = e.target.checked;
                    setInPersonChecks(checks => ({ ...checks, [i.submissionId!]: checked }));
                  }} />
                  I verified military eligibility in person
                </label>}
                <Button size="sm" disabled={busy === i.uid || !i.submissionId || (i.type === 'military' ? !inPersonChecks[i.submissionId] : !i.hasDocument)} onClick={() => void decide(i, 'approve')}>Approve</Button>
                <input
                  aria-label={`Reason for rejecting ${i.name || i.email}`}
                  placeholder="Reason, if rejecting (the customer sees this)"
                  className="h-9 flex-1 min-w-[220px] rounded-md border px-2 text-sm"
                  maxLength={300}
                  value={reasons[i.uid] || ''}
                  onChange={e => setReasons(r => ({ ...r, [i.uid]: e.target.value }))}
                />
                <Button size="sm" variant="outline" disabled={busy === i.uid || !i.submissionId || !(reasons[i.uid] || '').trim()} onClick={() => void decide(i, 'reject')}>Reject</Button>
              </div>
            )}
          </li>
        ))}</ul>
      )}
    </div>
  );
}

export default function AdminDiscountsPage() { return <DiscountChecks />; }
