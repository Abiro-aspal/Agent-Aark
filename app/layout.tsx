import './globals.css';
import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  title: 'Agent AARK - an SRE Triage Agent',
  description: 'Automated SRE incident triage agent. Paste error codes, metrics, or stack traces to classify severity, correlate corporate knowledge base SOPs, and execute step-by-step remediation procedures.',
  keywords: ['Agent AARK', 'SRE triage', 'IT triage', 'incident response', 'SRE assistant', 'error classifier', 'knowledge base automation', 'runbook executor'],
  authors: [{ name: 'Enterprise SRE Platform Team' }],
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <script
          dangerouslySetInnerHTML={{
<<<<<<< HEAD
            __html: `(function(){try{var t=localStorage.getItem('agent-aark-theme')||localStorage.getItem('agent-nivi-theme')||(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`,
=======
            __html: `(function(){try{var t=localStorage.getItem('agent-nivi-theme')||(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`,
>>>>>>> origin/main
          }}
        />
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
