import React from "react";

export function XSocialIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export function InstagramSocialIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export function SnapchatSocialIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2.5c-3.1 0-5.4 2.2-5.4 5.6 0 .7.1 1.4.2 2.1-.4.1-.9.2-1.3.1-.4-.1-.7.2-.7.6 0 .5.6.9 1.2 1.1.3.1.5.4.4.7-.4 1.3-1.5 2.4-2.8 2.9-.4.1-.6.5-.5.8.1.4.6.6 1.3.7.7.1 1.1.3 1.3.8.2.5.4.8.9.8.4 0 .9-.2 1.5-.3.8-.1 1.5.3 2.1.7.7.5 1.3.7 1.8.7s1.1-.2 1.8-.7c.6-.4 1.3-.8 2.1-.7.6.1 1.1.3 1.5.3.5 0 .7-.3.9-.8.2-.5.6-.7 1.3-.8.7-.1 1.2-.3 1.3-.7.1-.3-.1-.7-.5-.8-1.3-.5-2.4-1.6-2.8-2.9-.1-.3.1-.6.4-.7.6-.2 1.2-.6 1.2-1.1 0-.4-.3-.7-.7-.6-.4.1-.9 0-1.3-.1.1-.7.2-1.4.2-2.1C17.4 4.7 15.1 2.5 12 2.5z" />
    </svg>
  );
}

export function TikTokSocialIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.2a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.81a8.26 8.26 0 0 0 4.84 1.56V6.92a4.8 4.8 0 0 1-1.08-.23z" />
    </svg>
  );
}
