import type { SessionUser } from './auth';

// Mirrors the 1-Click SRE profiles in LoginModal. Only these emails can sign in without a password (dev/demo only).
export const DEMO_PROFILES: SessionUser[] = [
  { id: 'user-sre-lead', email: 'alex.morgan@enterprise.io', name: 'Alex Morgan', isAdmin: true },
  { id: 'user-devops', email: 'priya.sharma@enterprise.io', name: 'Priya Sharma', isAdmin: false },
  { id: 'user-ram-kishore', email: 'ram.kishore@enterprise.io', name: 'Ram Kishore', isAdmin: false },
  { id: 'user-arun-jothi', email: 'arun.jothi@enterprise.io', name: 'Arun Jothi', isAdmin: false },
  { id: 'user-abiro-aspal', email: 'abiro.aspal@enterprise.io', name: 'Abiro Aspal', isAdmin: false },
];
