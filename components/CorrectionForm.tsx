'use client';

import { useEffect, useMemo, useState } from 'react';
import { ContactActions } from './ContactActions';

/**
 * A real form: the details are captured on the page, then handed to email as a
 * composed message with the address visible and copyable. Nothing disappears if
 * the device has no mail app.
 */
export function CorrectionForm({
  address,
  clinicName,
  clinicPath,
}: {
  address: string;
  clinicName?: string;
  clinicPath?: string;
}) {
  const [clinic, setClinic] = useState(clinicName ?? '');
  const [wrong, setWrong] = useState('');
  const [right, setRight] = useState('');
  const [from, setFrom] = useState('');
  const [shown, setShown] = useState(false);
  const [origin, setOrigin] = useState('');
  useEffect(() => setOrigin(window.location.origin), []);
  const clinicPage = clinicPath && origin ? `${origin}${clinicPath}` : '';

  const subject = `Correction${clinic ? `: ${clinic}` : ''}`;
  const body = useMemo(
    () =>
      [
        clinic ? `Clinic: ${clinic}` : '',
        clinicPage ? `Page: ${clinicPage}` : '',
        '',
        'What is wrong:',
        wrong || '',
        '',
        'What it should say:',
        right || '',
        '',
        from ? `Reply to: ${from}` : '',
        'A page that shows the correct information:',
        '',
      ]
        .join('\n')
        .replace(/\n{3,}/g, '\n\n'),
    [clinic, clinicPage, wrong, right, from],
  );

  return (
    <div className="correction-form">
      <div className="form-grid">
        <label className="field">
          <span>Clinic name and town</span>
          <input type="text" value={clinic} onChange={(e) => setClinic(e.target.value)} />
        </label>
        <label className="field">
          <span>Your email (optional, so we can reply)</span>
          <input type="email" value={from} onChange={(e) => setFrom(e.target.value)} autoComplete="email" />
        </label>
        <label className="field field-wide">
          <span>What is wrong</span>
          <textarea rows={3} value={wrong} onChange={(e) => setWrong(e.target.value)} />
        </label>
        <label className="field field-wide">
          <span>What it should say</span>
          <textarea rows={3} value={right} onChange={(e) => setRight(e.target.value)} />
        </label>
      </div>

      <button type="button" className="btn" onClick={() => setShown(true)}>
        Build the message
      </button>

      {shown && (
        <div className="composed">
          <p className="small muted" style={{ marginTop: 14 }}>
            Here is what will be sent. Copy it or open it in your email app; either way nothing is lost.
          </p>
          <pre className="composed-body">{body}</pre>
          <ContactActions address={address} subject={subject} body={body} />
        </div>
      )}
    </div>
  );
}
