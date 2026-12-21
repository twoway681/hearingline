'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Email contact that does not assume a mail client exists.
 * The address is always visible and selectable; the primary control copies it,
 * which works in every browser. "Open email app" tries mailto and, if nothing
 * appears to happen, shows the address and a Gmail web compose link instead of
 * failing silently.
 */
export function ContactActions({
  address,
  subject,
  body,
  compact = false,
}: {
  address: string;
  subject?: string;
  body?: string;
  compact?: boolean;
}) {
  const [copied, setCopied] = useState<'address' | 'message' | null>(null);
  const [noMailApp, setNoMailApp] = useState(false);
  const [origin, setOrigin] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Links must point at the domain the visitor is actually on, not at a base
  // baked in at build time: previews and future custom domains included.
  useEffect(() => setOrigin(window.location.origin), []);

  const withOrigin = (text: string) => text.replaceAll('{{ORIGIN}}', origin || window.location.origin);
  const bodyNow = () => (body ? withOrigin(body) : '');
  const mailtoNow = () =>
    `mailto:${address}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}${
      body ? `${subject ? '&' : '?'}body=${encodeURIComponent(bodyNow())}` : ''
    }`;
  const gmail = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(address)}${
    subject ? `&su=${encodeURIComponent(subject)}` : ''
  }${body && origin ? `&body=${encodeURIComponent(bodyNow())}` : ''}`;

  const copy = useCallback(async (text: string, what: 'address' | 'message') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand('copy');
        setCopied(what);
      } catch {
        setCopied(null);
        setNoMailApp(true);
      }
      document.body.removeChild(area);
    }
    setTimeout(() => setCopied(null), 4000);
  }, []);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const tryMailApp = () => {
    setNoMailApp(false);
    window.location.href = mailtoNow();
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      // If the page is still here, no mail app opened.
      if (document.visibilityState === 'visible') setNoMailApp(true);
    }, 1500);
  };

  return (
    <div className={`contact-actions${compact ? ' contact-compact' : ''}`}>
      <div className="contact-buttons">
        <button type="button" className="btn" onClick={() => copy(address, 'address')}>
          {copied === 'address' ? 'Address copied' : 'Copy email address'}
        </button>
        <button type="button" className="btn-ghost" onClick={tryMailApp}>
          Open email app
        </button>
        {body && (
          <button type="button" className="btn-ghost" onClick={() => copy(bodyNow(), 'message')}>
            {copied === 'message' ? 'Message copied' : 'Copy message'}
          </button>
        )}
      </div>
      <p className="contact-address">
        Email: <span className="selectable">{address}</span>
      </p>
      {noMailApp && (
        <p className="contact-fallback">
          Your device did not open an email app. Copy the address above and paste it into your mail
          app, or{' '}
          <a href={gmail} target="_blank" rel="noopener noreferrer">
            compose it in Gmail in the browser
          </a>
          .
        </p>
      )}
    </div>
  );
}
