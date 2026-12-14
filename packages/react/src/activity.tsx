import { morph } from '../../dom/morph.js'
import type { MaterialProps } from './material.js';
import { useId, useRef } from 'react';
import { Button, ThinkingOrb, type OrbState } from './index.js';
import { Alert, Progress } from './controls.js';

export type ActivityJob = {
  id: string;
  revision: number;
  version: number;
  state: 'queued' | 'running' | 'awaiting_approval' | 'approved' | 'cancelled' | 'failed';
  /** Percentage from 0 to 100. */
  progress: number;
  results: string[];
};

export type ActivityPanelProps = MaterialProps & {
  job: ActivityJob | null;
  onStart?: () => void;
  onCancel: () => void;
  onApprove: () => void;
  busy?: boolean;
  error?: string;
};

const stages: Record<ActivityJob['state'] | 'idle', { label: string; orb: OrbState }> = {
  idle: { label: 'Ready for review', orb: 'idle' },
  queued: { label: 'Queued', orb: 'idle' },
  running: { label: 'Running', orb: 'thinking' },
  awaiting_approval: { label: 'Awaiting approval', orb: 'idle' },
  approved: { label: 'Approved', orb: 'success' },
  cancelled: { label: 'Cancelled', orb: 'idle' },
  failed: { label: 'Failed', orb: 'error' },
};

function Approval({ job, busy, onApprove }: Pick<ActivityPanelProps, 'busy' | 'onApprove'> & {
  job: ActivityJob;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  return <>
    <Button disabled={busy} aria-haspopup="dialog" onClick={event => {
      const panel=dialog.current!;
      panel.showModal();
      morph(panel,event.currentTarget);
    }}>
      Approve results
    </Button>
    <dialog className="fj-modal fj-pane" ref={dialog} aria-labelledby={id} aria-describedby={id + '-details'}>
      <h2 id={id}>Approve results?</h2>
      <p id={id + '-details'}>Confirm the review for revision {job.revision}.</p>
      <div className="fj-activity-actions">
        <Button variant="secondary" onClick={() => dialog.current?.close()}>Go back</Button>
        <Button disabled={busy} onClick={() => {
          dialog.current?.close();
          onApprove();
        }}>Confirm approval</Button>
      </div>
    </dialog>
  </>;
}

/** Controlled status panel. Only the caller changes the job after a server response. */
export function ActivityPanel({ material, job, onStart, onCancel, onApprove, busy = false, error }: ActivityPanelProps) {
  const id = useId();
  const state = job?.state ?? 'idle';
  const stage = stages[state];
  const active = state === 'queued' || state === 'running' || state === 'awaiting_approval';
  const value = Math.min(100, Math.max(0, job?.progress ?? 0));
  return <section data-fjord-material={material} aria-labelledby={id} className="fj-card fj-activity" data-state={state}>
    <div className="fj-activity-status">
      <ThinkingOrb appearance="dots" size={52} state={stage.orb} label={stage.label} />
      <div>
        <h2 id={id}>Review activity</h2>
        <span aria-hidden="true">{stage.label}</span>
      </div>
    </div>
    {job && <>
      <div className="fj-activity-progress">
        <Progress label="Review progress" value={value} />
        <span aria-hidden="true">{value}%</span>
      </div>
      <span className="fj-activity-revision">Revision {job.revision}</span>
      {job.results.length > 0 && <ul aria-label="Review results">
        {job.results.map((result, i) => <li key={i}>{result}</li>)}
      </ul>}
    </>}
    {error && <Alert tone="danger">{error}</Alert>}
    <div className="fj-activity-actions" aria-busy={busy}>
      {/* Replace any open confirmation if the reviewed work changes. */}
      {job?.state === 'awaiting_approval' && <Approval
        key={JSON.stringify([job.id, job.revision, job.version, job.results])}
        job={job} busy={busy} onApprove={onApprove} />}
      {active
        ? <Button variant="secondary" disabled={busy} onClick={() => onCancel()}>Cancel review</Button>
        : onStart && <Button disabled={busy} onClick={() => onStart()}>Start review</Button>}
    </div>
  </section>;
}
