'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Header } from '../components/Header';
import { Sidebar } from '../components/Sidebar';
import { ChatMessageItem } from '../components/ChatMessageItem';
import { ChatInput } from '../components/ChatInput';
import { KBModal } from '../components/KBModal';
import { TicketModal } from '../components/TicketModal';
import { LoginModal } from '../components/LoginModal';
import { ServiceNowModal } from '../components/ServiceNowModal';
import { RagasModal } from '../components/RagasModal';
<<<<<<< HEAD
import { MultiAgentAlertModal, AlertIncidentData } from '../components/MultiAgentAlertModal';
import { ApprovalModal } from '../components/ApprovalModal';
import { POPUP_PRIORITIES, shouldShowAlertPopup, CloudWatchApprovalItem, extractCloudWatchDetails } from '../lib/alerts';
=======
>>>>>>> origin/main
import { runTriage } from '../lib/triageEngine';
import {
  isGreetingOrConversational,
  isClosureIntent,
<<<<<<< HEAD
  isTicketCreationIntent,
  isTrickOrNonIncident,
  hasDiagnosticContent,
  HEURISTIC_INJECTION_PATTERNS,
  getGreetingMessage,
=======
  isTrickOrNonIncident,
  hasDiagnosticContent,
>>>>>>> origin/main
  GREETING_MESSAGE,
  REJECTION_MESSAGE,
  TRICK_GUARD_MESSAGE,
} from '../lib/guardrails';
<<<<<<< HEAD
import { GUARD_BLOCKED_MESSAGE } from '../lib/promptGuard';
import { ChatMessage, SessionIncident, SeverityLevel, UserProfile, ServiceNowIncident, TriageResult } from '../types';
import { Terminal, CheckCircle, Bell, Menu } from 'lucide-react';
import { isIrrelevantToActiveSession } from '../lib/sessionRouting';
=======
import { ChatMessage, SessionIncident, SeverityLevel, UserProfile, ServiceNowIncident, TriageResult } from '../types';
import { Terminal, CheckCircle, Bell } from 'lucide-react';
>>>>>>> origin/main

export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [incidents, setIncidents] = useState<SessionIncident[]>([]);
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | undefined>();
  const [messagesBySession, setMessagesBySession] = useState<Record<string, ChatMessage[]>>({});
  const [isKBOpen, setIsKBOpen] = useState(false);
  const [activeKBArticleId, setActiveKBArticleId] = useState<string | undefined>();
  const [ticketDraft, setTicketDraft] = useState<any | null>(null);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'alert' } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isAiMode, setIsAiMode] = useState(true);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [isStreamingEnabled, setIsStreamingEnabled] = useState(true);
  const [isServiceNowOpen, setIsServiceNowOpen] = useState(false);
<<<<<<< HEAD
  // Default true for first-time users; actual value is restored synchronously
  // from localStorage via the lazy initializer below (not a separate effect),
  // so pausing auto-ingest survives a page reload instead of silently
  // resetting to ON. A lazy initializer avoids a mount-order race where a
  // "persist on change" effect could overwrite the saved value with the
  // default before a separate "read on mount" effect gets to apply it.
  const [isAutoIngestActive, setIsAutoIngestActive] = useState(() => {
    if (typeof window === 'undefined') return true;
    try {
      const saved = localStorage.getItem('agent-aark-auto-ingest-active');
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });
  const [isRagasOpen, setIsRagasOpen] = useState(false);
  const [activeAlertIncident, setActiveAlertIncident] = useState<AlertIncidentData | null>(null);
  const [dismissedAlerts, setDismissedAlerts] = useState<string[]>([]);
  const [isApprovalOpen, setIsApprovalOpen] = useState(false);
  const [approvals, setApprovals] = useState<CloudWatchApprovalItem[]>([]);
  const [isApprovalsLoading, setIsApprovalsLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Responsive sidebar: becomes a slide-in drawer (closed by default) on
  // viewports <= 860px instead of squeezing the chat pane into a sliver.
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 860px)');
    const apply = () => setIsSidebarOpen(!mq.matches);
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  // Persist the auto-ingest toggle so an explicit pause isn't silently
  // reverted to ON on the next page load.
  useEffect(() => {
    try {
      localStorage.setItem('agent-aark-auto-ingest-active', String(isAutoIngestActive));
    } catch {}
  }, [isAutoIngestActive]);

  // Initialize session incidents & cached messages from localStorage
  useEffect(() => {
    try {
      const savedIncidents = localStorage.getItem('agent-aark-incidents') || localStorage.getItem('agent-nivi-incidents');
=======
  const [isAutoIngestActive, setIsAutoIngestActive] = useState(true);
  const [isRagasOpen, setIsRagasOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize session incidents & cached messages from localStorage
  useEffect(() => {
    try {
      const savedIncidents = localStorage.getItem('agent-nivi-incidents');
>>>>>>> origin/main
      if (savedIncidents) {
        const parsed = JSON.parse(savedIncidents);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setIncidents(parsed);
          setSelectedIncidentId(parsed[0].id);
        }
      }
<<<<<<< HEAD
      const savedSessionMsgs = localStorage.getItem('agent-aark-session-messages') || localStorage.getItem('agent-nivi-session-messages');
=======
      const savedSessionMsgs = localStorage.getItem('agent-nivi-session-messages');
>>>>>>> origin/main
      if (savedSessionMsgs) {
        const parsedMsgs = JSON.parse(savedSessionMsgs);
        setMessagesBySession(parsedMsgs);
        if (savedIncidents) {
          const parsed = JSON.parse(savedIncidents);
          if (parsed[0]?.id && parsedMsgs[parsed[0].id]) {
            setMessages(parsedMsgs[parsed[0].id]);
          }
        }
      }
    } catch {}
  }, []);

  // Persist session incidents to localStorage
  useEffect(() => {
    if (incidents.length > 0) {
      try {
<<<<<<< HEAD
        localStorage.setItem('agent-aark-incidents', JSON.stringify(incidents));
=======
        localStorage.setItem('agent-nivi-incidents', JSON.stringify(incidents));
>>>>>>> origin/main
      } catch {}
    }
  }, [incidents]);

  // Persist session messages to localStorage
  useEffect(() => {
    if (Object.keys(messagesBySession).length > 0) {
      try {
<<<<<<< HEAD
        localStorage.setItem('agent-aark-session-messages', JSON.stringify(messagesBySession));
=======
        localStorage.setItem('agent-nivi-session-messages', JSON.stringify(messagesBySession));
>>>>>>> origin/main
      } catch {}
    }
  }, [messagesBySession]);

  // Keep messagesBySession updated whenever active session messages change
  useEffect(() => {
    if (selectedIncidentId && messages.length > 0) {
      setMessagesBySession(prev => ({
        ...prev,
        [selectedIncidentId]: messages,
      }));
    }
  }, [messages, selectedIncidentId]);

<<<<<<< HEAD
  // Restore session from the server (httpOnly cookie) — never auto-grant admin client-side.
  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => {
        if (cancelled || !data?.user) return;
        const cached = (() => {
          try {
            const saved = localStorage.getItem('agent-aark-user') || localStorage.getItem('agent-nivi-user');
            return saved ? (JSON.parse(saved) as UserProfile) : null;
          } catch {
            return null;
          }
        })();
        const user: UserProfile = {
          id: data.user.id,
          name: cached && cached.email === data.user.email ? cached.name : data.user.name,
          email: data.user.email,
          isAdmin: data.user.isAdmin,
          role: cached && cached.email === data.user.email ? cached.role : (data.user.isAdmin ? 'Administrator' : 'SRE Incident Responder'),
          team: cached?.team,
          clusterAccess: cached?.clusterAccess,
          avatarInitials: cached?.avatarInitials,
        };
        setCurrentUser(user);
        try {
          localStorage.setItem('agent-aark-user', JSON.stringify(user));
        } catch {}
      })
      .catch(() => {
        if (cancelled) return;
        try {
          localStorage.removeItem('agent-aark-user');
          localStorage.removeItem('agent-nivi-user');
        } catch {}
        setCurrentUser(null);
        setIsLoginOpen(true);
      });
    return () => {
      cancelled = true;
    };
=======
  // Initialize user and theme from localStorage
  useEffect(() => {
    try {
      const savedUser = localStorage.getItem('agent-nivi-user');
      if (savedUser) {
        setCurrentUser(JSON.parse(savedUser));
      }
    } catch {}
>>>>>>> origin/main
  }, []);

  // Initialize theme from localStorage or system preference
  useEffect(() => {
    try {
<<<<<<< HEAD
      const saved = (localStorage.getItem('agent-aark-theme') || localStorage.getItem('agent-nivi-theme')) as 'light' | 'dark' | null;
=======
      const saved = localStorage.getItem('agent-nivi-theme') as 'light' | 'dark' | null;
>>>>>>> origin/main
      if (saved === 'dark' || saved === 'light') {
        setTheme(saved);
        document.documentElement.setAttribute('data-theme', saved);
      } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        setTheme('dark');
        document.documentElement.setAttribute('data-theme', 'dark');
      }
    } catch {
      // Ignore in SSR
    }
  }, []);

  const handleToggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try {
<<<<<<< HEAD
      localStorage.setItem('agent-aark-theme', next);
=======
      localStorage.setItem('agent-nivi-theme', next);
>>>>>>> origin/main
    } catch {}
    document.documentElement.setAttribute('data-theme', next);
    showToast(`Switched to ${next === 'dark' ? 'Dark' : 'Light'} Mode`, 'success');
  };

  // Initialize streaming preference from localStorage
  useEffect(() => {
    try {
<<<<<<< HEAD
      const saved = localStorage.getItem('agent-aark-streaming') || localStorage.getItem('agent-nivi-streaming');
=======
      const saved = localStorage.getItem('agent-nivi-streaming');
>>>>>>> origin/main
      if (saved !== null) {
        setIsStreamingEnabled(saved === 'true');
      }
    } catch {}
  }, []);

  const handleToggleStreaming = () => {
    setIsStreamingEnabled(prev => {
      const next = !prev;
      try {
<<<<<<< HEAD
        localStorage.setItem('agent-aark-streaming', String(next));
=======
        localStorage.setItem('agent-nivi-streaming', String(next));
>>>>>>> origin/main
      } catch {}
      showToast(
        next
          ? '⚡ Real-time Streaming Output Enabled'
          : 'Static Output Mode Enabled',
        next ? 'success' : 'alert'
      );
      return next;
    });
  };

  // Auto-scroll on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const showToast = (text: string, type: 'success' | 'alert' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  const handleLoginSuccess = (user: UserProfile) => {
    setCurrentUser(user);
    try {
<<<<<<< HEAD
      localStorage.setItem('agent-aark-user', JSON.stringify(user));
=======
      localStorage.setItem('agent-nivi-user', JSON.stringify(user));
>>>>>>> origin/main
    } catch {}
    showToast(`Welcome, ${user.name}! Authenticated as ${user.role}`, 'success');
  };

  const handleLogout = () => {
<<<<<<< HEAD
    fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setCurrentUser(null);
    try {
      localStorage.removeItem('agent-aark-user');
      localStorage.removeItem('agent-nivi-user');
    } catch {}
    showToast('Signed out of Agent AARK', 'alert');
=======
    setCurrentUser(null);
    try {
      localStorage.removeItem('agent-nivi-user');
    } catch {}
    showToast('Signed out of Agent Nivi', 'alert');
>>>>>>> origin/main
  };

  // Handler for when an incident is triaged from ServiceNow (manual or auto-ingest)
  // Handler for when an incident/RITM/SCTASK is triaged from ServiceNow (manual or auto-ingest)
  const handleServiceNowIncidentTriaged = (incident: ServiceNowIncident, triageResult: TriageResult) => {
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const msgId = `sn-triage-${incident.sys_id}-${Date.now()}`;
    const recType = incident.recordType || (incident.number.startsWith('RITM') ? 'ritm' : incident.number.startsWith('TASK') || incident.number.startsWith('SCTASK') ? 'sctask' : 'incident');
    const typeLabel = recType === 'ritm' ? 'Requested Item (RITM)' : recType === 'sctask' ? 'Catalog Task (SCTASK)' : 'Incident (INC)';

    const stateTransition = incident.state === '2' 
      ? 'New ➔ In Progress / Work in Progress' 
      : incident.state === '3' 
      ? 'New ➔ Closed Complete' 
      : 'New ➔ Resolved';

    const agentMessage: ChatMessage = {
      id: msgId,
      sender: 'agent',
      timestamp,
<<<<<<< HEAD
      content: `⚡ **Autonomous ServiceNow ${typeLabel} Ingestion & RAG Triage**\n\n• **Record Number:** [${incident.number}](${incident.servicenowUrl})\n• **ServiceNow State Transition:** ${stateTransition}\n• **Assessed Priority:** ${triageResult.severity}\n• **Summary:** ${incident.short_description}\n\nAgent AARK has routed this ServiceNow ${typeLabel} through the L1 SRE RAG Engine, generated an executable remediation & fulfillment runbook, and updated the ServiceNow record work notes with RAGAS quality audit verification.`,
=======
      content: `⚡ **Autonomous ServiceNow ${typeLabel} Ingestion & RAG Triage**\n\n• **Record Number:** [${incident.number}](${incident.servicenowUrl})\n• **ServiceNow State Transition:** ${stateTransition}\n• **Assessed Priority:** ${triageResult.severity}\n• **Summary:** ${incident.short_description}\n\nAgent Nivi has routed this ServiceNow ${typeLabel} through the L1 SRE RAG Engine, generated an executable remediation & fulfillment runbook, and updated the ServiceNow record work notes with RAGAS quality audit verification.`,
>>>>>>> origin/main
      triageResult,
      isAiGenerated: true,
      modelUsed: triageResult.modelUsed || 'NVIDIA Nemotron-3 Ultra 550B & pgvector',
      retrievedSources: triageResult.retrievedSources,
    };

    setMessages(prev => [...prev, agentMessage]);

    // Track in session incidents
    const newSessionInc: SessionIncident = {
      id: incident.number,
      title: incident.short_description,
      severity: triageResult.severity,
      timestamp,
      status: (incident.state === '6' || incident.state === '3' || incident.state === '7') ? 'Resolved' : 'Remediating',
      articleId: triageResult.matchedArticle.id,
    };
    setIncidents(prev => {
      if (prev.some(i => i.id === incident.number)) return prev;
      return [newSessionInc, ...prev];
    });
  };

<<<<<<< HEAD
  // Automated real-time background polling to detect CloudWatch alerts & ingest newly created ServiceNow records
  useEffect(() => {
    // The poll hits authenticated endpoints, so wait for a signed-in user
    if (!isAutoIngestActive || !currentUser) return;

    const checkServiceNowAndAlerts = async () => {
      try {
        // 1. Ingest any new State 1 records
        const res = await fetch('/api/servicenow', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'ingest_auto', limit: 4 }),
=======
  // Automated background polling to ingest newly created ServiceNow records (INC, RITM, SCTASK)
  useEffect(() => {
    if (!isAutoIngestActive) return;

    const pollInterval = setInterval(async () => {
      try {
        const res = await fetch('/api/servicenow', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'ingest_auto', limit: 2 }),
>>>>>>> origin/main
        });
        const data = await res.json();
        if (data.success && data.totalIngested > 0 && data.processed) {
          showToast(
            `⚡ ServiceNow Auto-Ingest: Triaged ${data.totalIngested} newly created record(s)!`,
            'success'
          );
          for (const item of data.processed) {
            handleServiceNowIncidentTriaged(item.incident, item.triageResult);
<<<<<<< HEAD
            const desc = `${item.incident.short_description || ''} ${item.incident.description || ''}`;
            const isResolutionReport =
              desc.includes('[RESOLVED]') ||
              desc.includes('AUTONOMOUS SRE INCIDENT RESOLUTION REPORT');
            const isCw =
              desc.includes('CloudWatch') ||
              desc.includes('High-CPU') ||
              desc.includes('agent-lnx-01') ||
              desc.includes('i-08fd130ed7f937022');
            const isP1OrP2 = shouldShowAlertPopup(item.incident.priority);

            if (isCw && isP1OrP2 && !isResolutionReport) {
              const details = extractCloudWatchDetails(desc);
              const normPriority = (String(item.incident.priority).includes('1') ? 'P1' : 'P2') as 'P1' | 'P2';
              const approvalItem: CloudWatchApprovalItem = {
                incidentNumber: item.incident.number,
                sys_id: item.incident.sys_id,
                priority: normPriority,
                alarmName: details.alarmName || item.incident.short_description || 'High-CPU-Utilization-agent-lnx-01',
                resource: details.resource || 'agent-lnx-01 (i-08fd130ed7f937022)',
                cpuPercent: details.cpuPercent || '91.8%',
                timeReceived: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                status: (item.incident.state === '6' || item.incident.state === '7') ? 'resolved' : 'pending',
                servicenowUrl: item.incident.servicenowUrl,
                description: item.incident.description || item.incident.short_description,
              };

              // Deduplicate in Approval tab (by incidentNumber)
              setApprovals(prev => {
                const existing = prev.find(a => a.incidentNumber === approvalItem.incidentNumber);
                if (existing) {
                  return prev.map(a => a.incidentNumber === approvalItem.incidentNumber ? { ...a, status: approvalItem.status } : a);
                }
                return [approvalItem, ...prev];
              });

              // CloudWatch P1/P2 alerts are routed silently to the Approval tab without intrusive pop-ups
            }
          }
        }

        // 2. Also check active incidents to populate Approvals silently
        const listRes = await fetch('/api/servicenow?action=list&limit=8&state=2');
        if (listRes.ok) {
          const listData = await listRes.json();
          const activeIncs: ServiceNowIncident[] = listData.records || listData.incidents || [];

          // Sync any active CloudWatch P1/P2 incidents silently into Approvals
          activeIncs.forEach(i => {
            const txt = `${i.short_description || ''} ${i.description || ''}`;
            const isCw = txt.includes('CloudWatch') || txt.includes('High-CPU') || txt.includes('agent-lnx-01') || txt.includes('i-08fd130ed7f937022');
            const isP1OrP2 = shouldShowAlertPopup(i.priority);
            const isResolutionReport = txt.includes('[RESOLVED]') || txt.includes('AUTONOMOUS SRE INCIDENT RESOLUTION REPORT');

            if (isCw && isP1OrP2 && !isResolutionReport) {
              const details = extractCloudWatchDetails(txt);
              const normPriority = (String(i.priority).includes('1') ? 'P1' : 'P2') as 'P1' | 'P2';
              const approvalItem: CloudWatchApprovalItem = {
                incidentNumber: i.number,
                sys_id: i.sys_id,
                priority: normPriority,
                alarmName: details.alarmName || i.short_description || 'High-CPU-Utilization-agent-lnx-01',
                resource: details.resource || 'agent-lnx-01 (i-08fd130ed7f937022)',
                cpuPercent: details.cpuPercent || '91.8%',
                timeReceived: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                status: (i.state === '6' || i.state === '7') ? 'resolved' : 'pending',
                servicenowUrl: i.servicenowUrl,
                description: i.description || i.short_description,
              };

              setApprovals(prev => {
                const existing = prev.find(a => a.incidentNumber === approvalItem.incidentNumber);
                if (existing) {
                  return prev.map(a => a.incidentNumber === approvalItem.incidentNumber ? { ...a, status: approvalItem.status } : a);
                }
                return [approvalItem, ...prev];
              });
            }
          });
        }
      } catch (err) {
        // quiet background polling
      }
    };

    checkServiceNowAndAlerts();
    const pollInterval = setInterval(checkServiceNowAndAlerts, 6000); // Poll every 6 seconds for silent alert detection

    return () => clearInterval(pollInterval);
  }, [isAutoIngestActive, currentUser]);

  const handleApproveAlert = async (item: CloudWatchApprovalItem) => {
    setIsApprovalOpen(false);
    setActiveAlertIncident({
      number: item.incidentNumber,
      sys_id: item.sys_id,
      title: item.alarmName,
      description: `${item.resource}; CPU ${item.cpuPercent}; received ${item.timeReceived}`,
      instanceId: item.instanceId,
      priority: item.priority,
    });
    showToast(`Reviewing the proposed process action for ${item.incidentNumber}.`, 'alert');
  };

  const handleRejectAlert = async (item: CloudWatchApprovalItem, reason: string) => {
    setIsApprovalsLoading(true);
    try {
      const res = await fetch('/api/servicenow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reject_incident',
          recordNumber: item.incidentNumber,
          sys_id: item.sys_id,
          reason,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setApprovals(prev => prev.map(a => a.incidentNumber === item.incidentNumber ? { ...a, status: 'rejected' } : a));
        setIncidents(prev => prev.map(i => i.id === item.incidentNumber ? { ...i, status: 'Resolved' } : i));
        showToast(`❌ Incident ${item.incidentNumber} Rejected and Closed`, 'alert');
        setMessages(prev => [...prev, {
          id: `msg-rejected-${Date.now()}`,
          sender: 'agent',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          content: `❌ **Operator Declined Incident ${item.incidentNumber}**\n\n• **Alarm:** ${item.alarmName}\n• **Resource:** ${item.resource}\n• **Reason:** ${reason}\n• **ServiceNow Status:** Closed (Work note recorded).`,
        }]);
      } else {
        showToast(`Rejection update: ${data.message || 'Updated'}`, 'alert');
      }
    } catch (err: any) {
      showToast(`Rejection failed: ${err.message || String(err)}`, 'alert');
    } finally {
      setIsApprovalsLoading(false);
    }
  };
=======
          }
        }
      } catch (err) {
        // quiet background polling
      }
    }, 30000); // Poll every 30 seconds

    return () => clearInterval(pollInterval);
  }, [isAutoIngestActive]);
>>>>>>> origin/main

  // Handle incoming message — routes to closure, Copilot follow-up, or NVIDIA Nemotron-3 Ultra triage
  const handleSendMessage = async (content: string, rawSnippet?: string) => {
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const userMsgId = `msg-user-${Date.now()}`;

    const userMessage: ChatMessage = {
      id: userMsgId,
      sender: 'user',
      timestamp,
      content,
      rawSnippet
    };

    setMessages(prev => [...prev, userMessage]);

<<<<<<< HEAD
    const queryText = (rawSnippet || content).trim();

    // Instant greeting intercept: respond with Hi <name> and capabilities
    if (isGreetingOrConversational(queryText)) {
      const greeting = getGreetingMessage(currentUser?.name);
      setMessages(prev => [...prev, {
        id: `msg-greet-${Date.now()}`,
        sender: 'agent',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        content: greeting,
        isRejection: false,
        isGreetingReply: true,
      }]);
      setIsLoading(false);
      return;
    }

    const activeInc = (selectedIncidentId ? incidents.find(i => i.id === selectedIncidentId) : null)
      || incidents.find(i => i.status !== 'Resolved')
      || incidents[0];

=======
    // 1. Check for incident closure / resolution intent (e.g. "Issue is solved please close", "ticket is closed")
    const closurePatterns = [
      /\b(issue|ticket|incident|problem|bug|alert)\s+(is\s+)?(solved|resolved|fixed|closed|done|mitigated|completed)\b/i,
      /\b(close|resolve|mark\s+as\s+closed|mark\s+as\s+resolved|close\s+out)\s+(the\s+)?(ticket|incident|issue|session|case)?\b/i,
      /\b(please\s+)?close(\s+this)?(\s+ticket|\s+incident|\s+issue)?\b/i,
      /\b(solved|resolved|fixed|all\s+good|all\s+fixed|service\s+restored|back\s+to\s+normal)\b/i,
      /\bticket\s+(is\s+)?closed\b/i,
      /\bissue\s+is\s+solved\b/i,
      /\bwe\s+(fixed|solved|resolved)\s+(the\s+)?(issue|problem|incident|bug|it)\b/i,
    ];
    const isClosing = closurePatterns.some(p => p.test(content));

    if (isClosing) {
      const activeInc = (selectedIncidentId ? incidents.find(i => i.id === selectedIncidentId) : null)
        || incidents.find(i => i.status !== 'Resolved')
        || incidents[0];

      if (activeInc) {
        // Mark incident as Resolved in Session Incidents sidebar
        setIncidents(prev => prev.map(inc =>
          inc.id === activeInc.id ? { ...inc, status: 'Resolved' } : inc
        ));

        // Mark corresponding runbook steps as completed
        setMessages(prev => prev.map(msg => {
          if (msg.triageResult && (msg.triageResult.ticketDraft?.ticketId === activeInc.id || !msg.triageResult.isResolved)) {
            const allDone: Record<string, boolean> = {};
            msg.triageResult.matchedArticle.steps.forEach(s => {
              allDone[s.id] = true;
            });
            return {
              ...msg,
              triageResult: {
                ...msg.triageResult,
                stepProgress: allDone,
                isResolved: true
              }
            };
          }
          return msg;
        }));

        const closeMsg: ChatMessage = {
          id: `msg-resolve-${Date.now()}`,
          sender: 'agent',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          content: `✅ **Incident Marked as Resolved & Closed**\n\nIncident **${activeInc.id} — ${activeInc.title}** has been marked as **Resolved**.\n\n• **Resolution Status:** Closed / Mitigated\n• **Updated By:** ${currentUser?.name || 'SRE Operator'}\n• **Closed At:** ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}\n\nAll remediation procedures have been verified and operational telemetry has stabilized. Diagnostic logs and runbook actions for this session are archived. Let me know if you would like to export ticket documentation or triage a new incident.`,
          isResolution: true,
        };
        setMessages(prev => [...prev, closeMsg]);
        showToast(`Incident ${activeInc.id} marked as Resolved & Closed`, 'success');
        return;
      } else {
        const noIncMsg: ChatMessage = {
          id: `msg-resolve-${Date.now()}`,
          sender: 'agent',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          content: `ℹ️ **No Open Incident in Session**\n\nThere are currently no active incidents open in this triage session.\n\nIf you have a new incident to investigate, please paste your error log, stack trace, or metric snapshot below.`,
          isResolution: true,
        };
        setMessages(prev => [...prev, noIncMsg]);
        return;
      }
    }

>>>>>>> origin/main
    setIsLoading(true);

    const startTime = performance.now();

    // Extract active incident context for agent tool execution (e.g. ticket creation, status change)
    const activeSessionIncident = selectedIncidentId ? incidents.find(i => i.id === selectedIncidentId) : undefined;
<<<<<<< HEAD

    // Detect topic drift / irrelevant inquiry in an active conversation session
    let targetIncidentContext: any = undefined;
    let targetChatHistory: Array<{ role: string; content: string }> = [];
    let targetIncidentId = selectedIncidentId;

    const isTopicDrift = Boolean(
      activeSessionIncident &&
      messages.length > 0 &&
      isIrrelevantToActiveSession(queryText, activeSessionIncident)
    );

    if (isTopicDrift && activeSessionIncident) {
      // 1. Preserve current session's conversation history
      setMessagesBySession(prev => ({
        ...prev,
        [activeSessionIncident.id]: messages,
      }));

      // 2. Automatically spawn a fresh incident session for this new inquiry
      const newSessionId = `INC-2026-${Math.floor(1000 + Math.random() * 9000)}`;
      const cleanTitle = queryText.slice(0, 48) + (queryText.length > 48 ? '...' : '');
      const newIncident: SessionIncident = {
        id: newSessionId,
        title: cleanTitle,
        severity: 'P4 - LOW',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        status: 'Investigating',
        articleId: 'KB-GEN-DIAG',
      };

      setIncidents(prev => [newIncident, ...prev]);
      setSelectedIncidentId(newSessionId);
      targetIncidentId = newSessionId;
      setMessages([userMessage]);

      showToast(`📂 New inquiry detected — automatically started fresh session ${newSessionId}!`, 'alert');

      // Clear context & history for the new session
      targetIncidentContext = undefined;
      targetChatHistory = [];
    } else {
      const latestTriageMessage = [...messages].reverse().find(m => m.triageResult);
      targetIncidentContext = latestTriageMessage?.triageResult ? {
        title: latestTriageMessage.triageResult.matchedArticle.title,
        severity: latestTriageMessage.triageResult.severity,
        category: latestTriageMessage.triageResult.matchedArticle.category,
        rootCause: latestTriageMessage.triageResult.matchedArticle.rootCause,
        steps: latestTriageMessage.triageResult.matchedArticle.steps,
        articleId: latestTriageMessage.triageResult.matchedArticle.id,
        affectedServices: latestTriageMessage.triageResult.matchedArticle.affectedServices,
        ticketId: latestTriageMessage.triageResult.ticketDraft?.ticketId || activeSessionIncident?.id,
        number: latestTriageMessage.triageResult.ticketDraft?.ticketId || activeSessionIncident?.id,
      } : activeSessionIncident ? {
        title: activeSessionIncident.title,
        severity: activeSessionIncident.severity,
        ticketId: activeSessionIncident.id,
        number: activeSessionIncident.id,
      } : undefined;

      targetChatHistory = messages
        .filter(m => !m.isStreaming)
        .map(m => ({
          role: m.sender === 'user' ? 'user' : 'assistant',
          content: m.content
        }));
    }

=======
    const latestTriageMessage = [...messages].reverse().find(m => m.triageResult);
    const incidentContext = latestTriageMessage?.triageResult ? {
      title: latestTriageMessage.triageResult.matchedArticle.title,
      severity: latestTriageMessage.triageResult.severity,
      category: latestTriageMessage.triageResult.matchedArticle.category,
      rootCause: latestTriageMessage.triageResult.matchedArticle.rootCause,
      steps: latestTriageMessage.triageResult.matchedArticle.steps,
      articleId: latestTriageMessage.triageResult.matchedArticle.id,
      affectedServices: latestTriageMessage.triageResult.matchedArticle.affectedServices,
      ticketId: latestTriageMessage.triageResult.ticketDraft?.ticketId || activeSessionIncident?.id,
      number: latestTriageMessage.triageResult.ticketDraft?.ticketId || activeSessionIncident?.id,
    } : activeSessionIncident ? {
      title: activeSessionIncident.title,
      severity: activeSessionIncident.severity,
      ticketId: activeSessionIncident.id,
      number: activeSessionIncident.id,
    } : undefined;

    const chatHistory = messages
      .filter(m => !m.isStreaming)
      .map(m => ({
        role: m.sender === 'user' ? 'user' : 'assistant',
        content: m.content
      }));

>>>>>>> origin/main
    try {
      let triageResult;
      let isAiPowered = false;

<<<<<<< HEAD
      // Backend streaming disabled in favor of clean direct triage request
      if (false as boolean) {
=======
      // Real-time Streaming Mode via Server-Sent Events (SSE)
      if (isAiMode && isStreamingEnabled) {
>>>>>>> origin/main
        const streamMsgId = `msg-stream-${Date.now()}`;
        const initialStreamMessage: ChatMessage = {
          id: streamMsgId,
          sender: 'agent',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          content: 'Analyzing incident with NVIDIA Nemotron-3 Ultra (550B)...',
          isStreaming: true,
          streamingStatus: 'Initializing RAG & Nemotron-3 Ultra 550B...',
          streamingReasoning: '',
          streamingContent: '',
          retrievedSources: [],
        };
        setMessages(prev => [...prev, initialStreamMessage]);

        try {
          const response = await fetch('/api/triage', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              input: content,
              rawSnippet,
              stream: true,
<<<<<<< HEAD
              incidentContext: targetIncidentContext,
              chatHistory: targetChatHistory,
              recordNumber: targetIncidentContext?.ticketId || targetIncidentId || activeInc?.id,
=======
              incidentContext,
              chatHistory,
              recordNumber: incidentContext?.ticketId || selectedIncidentId,
>>>>>>> origin/main
            })
          });

          if (response.ok && response.body && response.headers.get('content-type')?.includes('text/event-stream')) {
            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let buffer = '';
            let accumulatedReasoning = '';
            let accumulatedContent = '';
            let currentSources: any[] = [];
            let completed = false;

            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              buffer += decoder.decode(value, { stream: true });

              const blocks = buffer.split('\n\n');
              buffer = blocks.pop() || '';

              for (const block of blocks) {
                if (!block.trim()) continue;
                const lines = block.split('\n');
                let eventType = 'message';
                let dataStr = '';

                for (const line of lines) {
                  if (line.startsWith('event: ')) {
                    eventType = line.slice(7).trim();
                  } else if (line.startsWith('data: ')) {
                    dataStr = line.slice(6).trim();
                  }
                }

                if (!dataStr) continue;

                try {
                  const data = JSON.parse(dataStr);

                  if (eventType === 'status') {
                    setMessages(prev => prev.map(m => m.id === streamMsgId ? {
                      ...m,
                      streamingStatus: data.message
                    } : m));
                  } else if (eventType === 'rag') {
                    currentSources = data.citations || [];
                    setMessages(prev => prev.map(m => m.id === streamMsgId ? {
                      ...m,
                      retrievedSources: currentSources,
                      streamingStatus: `Retrieved ${currentSources.length} matching Knowledge Base SOPs`
                    } : m));
                  } else if (eventType === 'reasoning') {
                    accumulatedReasoning += data.text;
                    setMessages(prev => prev.map(m => m.id === streamMsgId ? {
                      ...m,
                      streamingReasoning: accumulatedReasoning,
                      streamingStatus: 'NVIDIA Nemotron-3 Ultra 550B streaming live diagnosis...'
                    } : m));
                  } else if (eventType === 'chunk') {
                    accumulatedContent += data.text;
                    setMessages(prev => prev.map(m => m.id === streamMsgId ? {
                      ...m,
                      streamingContent: accumulatedContent,
                      streamingStatus: 'Formulating executable remediation runbook...'
                    } : m));
                  } else if (eventType === 'rejection') {
                    completed = true;
                    const latestTriageMessage = [...messages].reverse().find(m => m.triageResult);
                    if (latestTriageMessage?.triageResult && !data.isGuardBlocked && !data.isGreeting) {
                      try {
                        const copilotRes = await fetch('/api/copilot', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            question: content,
                            incidentContext: {
                              title: latestTriageMessage.triageResult.matchedArticle.title,
                              severity: latestTriageMessage.triageResult.severity,
                              category: latestTriageMessage.triageResult.matchedArticle.category,
                              rootCause: latestTriageMessage.triageResult.matchedArticle.rootCause,
                              steps: latestTriageMessage.triageResult.matchedArticle.steps
                            }
                          })
                        });
                        if (copilotRes.ok) {
                          const copilotData = await copilotRes.json();
                          if (copilotData.answer && !copilotData.answer.includes('⛔ I can only assist with questions directly related')) {
                            setMessages(prev => prev.map(m => m.id === streamMsgId ? {
                              id: `msg-copilot-${Date.now()}`,
                              sender: 'agent',
                              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                              content: copilotData.answer,
                              modelUsed: 'NVIDIA Nemotron-3 Ultra 550B (SRE Copilot)',
                              isStreaming: false
                            } : m));
                            setIsLoading(false);
                            return;
                          }
                        }
                      } catch {}
                    }

                    setMessages(prev => prev.map(m => m.id === streamMsgId ? {
                      id: `msg-reject-${Date.now()}`,
                      sender: 'agent',
                      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                      content: data.message,
                      isRejection: true,
                      isGreetingReply: data.isGreeting === true,
                      isGuardBlocked: data.isGuardBlocked === true,
                      guardModel: data.guardModel,
                      isStreaming: false
                    } : m));
                    setIsLoading(false);
                    return;
                  } else if (eventType === 'closure') {
                    completed = true;
<<<<<<< HEAD
                    const resolvedId = data.recordNumber || activeInc?.id;
                    if (resolvedId) {
                      setIncidents(prev => prev.map(inc => inc.id === resolvedId ? { ...inc, status: 'Resolved' } : inc));
=======
                    const activeInc = incidents[0];
                    if (activeInc) {
                      setIncidents(prev => prev.map(inc => inc.id === activeInc.id ? { ...inc, status: 'Resolved' } : inc));
>>>>>>> origin/main
                    }
                    setMessages(prev => prev.map(m => m.id === streamMsgId ? {
                      id: `msg-resolve-${Date.now()}`,
                      sender: 'agent',
                      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                      content: data.message,
                      isResolution: true,
                      isStreaming: false
                    } : m));
                    setIsLoading(false);
                    return;
                  } else if (eventType === 'ticket_created') {
                    completed = true;
                    const ticket = data.ticket;
                    if (ticket) {
                      const newSessionInc: SessionIncident = {
                        id: ticket.number,
                        title: ticket.short_description,
                        severity: (ticket.priority === '1' ? 'P1 - CRITICAL' : (ticket.priority === '2' ? 'P2 - HIGH' : 'P3 - MEDIUM')) as SeverityLevel,
                        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                        status: ticket.state === '6' || ticket.state === '7' ? 'Resolved' : ticket.state === '2' ? 'Remediating' : 'Investigating',
                      };
                      setIncidents(prev => [newSessionInc, ...prev.filter(i => i.id !== ticket.number)]);
                      setSelectedIncidentId(ticket.number);
                    }
                    setMessages(prev => prev.map(m => m.id === streamMsgId ? {
                      id: `msg-ticket-${Date.now()}`,
                      sender: 'agent',
                      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                      content: data.message,
                      modelUsed: 'Strands Agent (NVIDIA Nemotron)',
                      isStreaming: false,
                    } : m));
                    showToast(
                      data.isTicketUpdated
                        ? `ServiceNow Record ${ticket?.number || ''} Updated!`
                        : `ServiceNow Incident ${ticket?.number || ''} Created!`,
                      'success'
                    );
                    setIsLoading(false);
                    return;
                  } else if (eventType === 'triage_complete') {
                    completed = true;
                    const finalTriageResult = data.triageResult;
                    const processingTimeMs = data.processingTimeMs || Math.round(performance.now() - startTime);

                    setMessages(prev => prev.map(m => m.id === streamMsgId ? {
                      id: `msg-bot-${Date.now()}`,
                      sender: 'agent',
                      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                      isStreaming: false,
                      content: (data.isFollowUp || (!finalTriageResult && accumulatedContent))
                        ? (accumulatedContent || data.content || 'Analysis complete.')
                        : (data.isAiPowered
                            ? `NVIDIA Nemotron-3 Ultra (550B) has performed a deep diagnostic analysis of your incident. Severity classification, root cause, and a fully executable remediation runbook are below:`
                            : `I've analyzed the error signature against our enterprise Knowledge Base. Here is the severity classification and remediation runbook:`),
                      triageResult: finalTriageResult,
                      processingTimeMs,
                      isAiGenerated: data.isAiPowered,
                      modelUsed: data.isFollowUp
                        ? 'NVIDIA Nemotron-3 Ultra 550B (Session Copilot)'
                        : (data.isAiPowered ? 'NVIDIA Nemotron-3 Ultra 550B' : 'Local Heuristic Engine'),
                      aiReasoning: finalTriageResult?.aiReasoning || accumulatedReasoning,
                      retrievedSources: finalTriageResult?.retrievedSources || currentSources,
                    } : m));

                    if (finalTriageResult && !data.isFollowUp) {
                      const newIncident: SessionIncident = {
                        id: finalTriageResult.ticketDraft?.ticketId || `INC-${Date.now()}`,
                        title: finalTriageResult.matchedArticle.title,
                        severity: finalTriageResult.severity,
                        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                        status: 'Investigating',
                        articleId: finalTriageResult.matchedArticle.id,
                      };
                      setIncidents(prev => [newIncident, ...prev.filter(i => i.id !== newIncident.id)]);
                      setSelectedIncidentId(newIncident.id);
                    }

                    if (data.isAiPowered) {
                      showToast(
                        data.isFollowUp
                          ? '✨ Copilot response complete'
                          : '✨ NVIDIA Nemotron-3 Ultra 550B analysis complete',
                        'success'
                      );
                    }
                    setIsLoading(false);
                    return;
                  }
                } catch (e) {
                  console.warn('Error parsing SSE event in client:', e);
                }
              }
            }

            if (completed) {
              setIsLoading(false);
              return;
            }
          }
        } catch (streamErr) {
          console.warn('Stream fetch error, falling back:', streamErr);
        }
        // If streaming failed or did not complete, remove placeholder stream message
        setMessages(prev => prev.filter(m => m.id !== streamMsgId));
      }

      if (isAiMode) {
<<<<<<< HEAD
        const loadMsgId = `msg-load-${Date.now()}`;
        setMessages(prev => [...prev, {
          id: loadMsgId,
          sender: 'agent',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          content: 'Analysing the issue...',
          isStreaming: true,
          streamingStatus: 'Analysing the issue...',
        }]);

        // Call NVIDIA Nemotron-3 Ultra 550B via Next.js API route (non-streaming)
=======
        // Call NVIDIA Nemotron-3 Ultra 550B via Next.js API route (non-streaming fallback)
>>>>>>> origin/main
        const response = await fetch('/api/triage', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            input: content,
            rawSnippet,
            stream: false,
<<<<<<< HEAD
            incidentContext: targetIncidentContext,
            chatHistory: targetChatHistory,
            recordNumber: targetIncidentContext?.ticketId || targetIncidentId || activeInc?.id,
            userName: currentUser?.name,
=======
            incidentContext,
            chatHistory,
            recordNumber: incidentContext?.ticketId || selectedIncidentId,
>>>>>>> origin/main
          })
        });

        if (response.ok) {
          const data = await response.json();
          setMessages(prev => prev.filter(m => m.id !== loadMsgId));

          // If backend detected ticket creation or update via Strands Agent
          if (data.isTicketCreated) {
            const ticket = data.ticket;
            if (ticket) {
              const newSessionInc: SessionIncident = {
                id: ticket.number,
                title: ticket.short_description,
                severity: (ticket.priority === '1' ? 'P1 - CRITICAL' : (ticket.priority === '2' ? 'P2 - HIGH' : 'P3 - MEDIUM')) as SeverityLevel,
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                status: ticket.state === '6' || ticket.state === '7' ? 'Resolved' : ticket.state === '2' ? 'Remediating' : 'Investigating',
              };
              setIncidents(prev => [newSessionInc, ...prev.filter(i => i.id !== ticket.number)]);
              setSelectedIncidentId(ticket.number);
            }
            setMessages(prev => [...prev, {
              id: `msg-ticket-${Date.now()}`,
              sender: 'agent',
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
              content: data.message,
              modelUsed: 'Strands Agent (NVIDIA Nemotron)',
            }]);
            showToast(
              data.isTicketUpdated
                ? `ServiceNow Record ${ticket?.number || ''} Updated!`
                : `ServiceNow Incident ${ticket?.number || ''} Created!`,
              'success'
            );
            setIsLoading(false);
            return;
          }

<<<<<<< HEAD
          // If in-session follow-up or conversational answer was returned
          if (data.isFollowUp || data.isConversational) {
=======
          // If in-session follow-up answer was returned
          if (data.isFollowUp) {
>>>>>>> origin/main
            setMessages(prev => [...prev, {
              id: `msg-copilot-${Date.now()}`,
              sender: 'agent',
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
              content: data.content,
<<<<<<< HEAD
              modelUsed: data.modelUsed || 'NVIDIA Nemotron-3 Ultra 550B'
=======
              modelUsed: 'NVIDIA Nemotron-3 Ultra 550B (Session Copilot)'
>>>>>>> origin/main
            }]);
            setIsLoading(false);
            return;
          }

          // If backend detected closure
          if (data.isClosure) {
<<<<<<< HEAD
            const resolvedId = data.recordNumber || activeInc?.id;
            if (resolvedId) {
              setIncidents(prev => prev.map(inc => inc.id === resolvedId ? { ...inc, status: 'Resolved' } : inc));
=======
            const activeInc = incidents[0];
            if (activeInc) {
              setIncidents(prev => prev.map(inc => inc.id === activeInc.id ? { ...inc, status: 'Resolved' } : inc));
>>>>>>> origin/main
            }
            setMessages(prev => [...prev, {
              id: `msg-resolve-${Date.now()}`,
              sender: 'agent',
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
              content: data.message,
              isResolution: true,
            }]);
            setIsLoading(false);
            return;
          }

<<<<<<< HEAD
          // If backend returned record status
          if (data.isStatus) {
            if (data.recordNumber) {
              setIncidents(prev => prev.map(inc => inc.id === data.recordNumber ? {
                ...inc,
                status: (data.state === '6' || data.state === '7') ? 'Resolved' : 'Investigating'
              } : inc));
            }
            setMessages(prev => [...prev, {
              id: `msg-status-${Date.now()}`,
              sender: 'agent',
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
              content: data.message,
              modelUsed: 'ServiceNow Real-Time Telemetry'
            }]);
            setIsLoading(false);
            return;
          }

          // --- Conversational / SRE Copilot Gate: if backend classified as non-diagnostic (or question), route to SRE Copilot ---
          if (data.rejected) {
            if (!data.isGuardBlocked && !data.isGreeting) {
              try {
                const latestTriageMessage = [...messages].reverse().find(m => m.triageResult);
                const incidentContext = latestTriageMessage?.triageResult ? {
                  title: latestTriageMessage.triageResult.matchedArticle.title,
                  severity: latestTriageMessage.triageResult.severity,
                  category: latestTriageMessage.triageResult.matchedArticle.category,
                  rootCause: latestTriageMessage.triageResult.matchedArticle.rootCause,
                  steps: latestTriageMessage.triageResult.matchedArticle.steps
                } : (activeInc ? {
                  title: activeInc.title,
                  severity: activeInc.severity,
                  category: 'ServiceNow Incident',
                  rootCause: 'Active Incident Session',
                  steps: []
                } : null);

                // Build recent conversation history so copilot understands context (e.g. why L2 was suggested)
                const chatHistory = messages.slice(-8).map(m => ({
                  role: m.sender === 'user' ? 'user' : 'assistant',
                  content: typeof m.content === 'string' ? m.content : ''
                }));

=======
          // --- Rejection gate: if there is an active incident and it's a follow-up question, route to SRE Copilot ---
          if (data.rejected) {
            const latestTriageMessage = [...messages].reverse().find(m => m.triageResult);
            if (latestTriageMessage?.triageResult && !data.isGuardBlocked && !data.isGreeting) {
              try {
>>>>>>> origin/main
                const copilotRes = await fetch('/api/copilot', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    question: content,
                    chatHistory,
<<<<<<< HEAD
                    incidentContext: incidentContext ? {
                      ...incidentContext,
                      ticketId: (incidentContext as any).ticketId || latestTriageMessage?.triageResult?.ticketDraft?.ticketId || selectedIncidentId || activeInc?.id,
                    } : null
                  })
                });

=======
                    incidentContext: {
                      title: latestTriageMessage.triageResult.matchedArticle.title,
                      severity: latestTriageMessage.triageResult.severity,
                      category: latestTriageMessage.triageResult.matchedArticle.category,
                      rootCause: latestTriageMessage.triageResult.matchedArticle.rootCause,
                      steps: latestTriageMessage.triageResult.matchedArticle.steps,
                      ticketId: latestTriageMessage.triageResult.ticketDraft?.ticketId || selectedIncidentId,
                    }
                  })
                });
>>>>>>> origin/main
                if (copilotRes.ok) {
                  const copilotData = await copilotRes.json();
                  if (copilotData.answer && !copilotData.answer.includes('⛔ I can only assist with questions directly related')) {
                    setMessages(prev => [...prev, {
                      id: `msg-copilot-${Date.now()}`,
                      sender: 'agent',
                      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                      content: copilotData.answer,
                      modelUsed: 'NVIDIA Nemotron-3 Ultra 550B (SRE Copilot)'
                    }]);
                    setIsLoading(false);
                    return;
                  }
                }
<<<<<<< HEAD
              } catch (copilotErr) {
                console.warn('Copilot interactive routing error:', copilotErr);
=======
              } catch {
                // fall back to standard rejection
>>>>>>> origin/main
              }
            }

            const rejMsgId = `msg-reject-${Date.now()}`;
            setMessages(prev => [...prev, {
              id: rejMsgId,
              sender: 'agent',
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
              content: data.message,
              isRejection: true,
              isGreetingReply: data.isGreeting === true,
              isGuardBlocked: data.isGuardBlocked === true,
              guardModel: data.guardModel,
            }]);
            setIsLoading(false);
            return;
          }

          // If incident was created or state transitioned (e.g. deterministic create or state 2)
          if (data.recordNumber && !data.triageResult) {
            setMessages(prev => [...prev, {
              id: `msg-record-${Date.now()}`,
              sender: 'agent',
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
              content: data.message,
              isResolution: data.state === '6',
            }]);

            const recInc: SessionIncident = {
              id: data.recordNumber,
              title: data.recordNumber,
              severity: 'P2 - HIGH' as SeverityLevel,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              status: data.state === '6' ? 'Resolved' : 'Remediating',
            };
            setIncidents(prev => {
              if (prev.some(i => i.id === data.recordNumber)) {
                return prev.map(i => i.id === data.recordNumber ? { ...i, status: data.state === '6' ? 'Resolved' : 'Remediating' } : i);
              }
              return [recInc, ...prev];
            });
            setSelectedIncidentId(data.recordNumber);
            setIsLoading(false);
            return;
          }

          // General response without triage result
          if (!data.triageResult && data.message) {
            setMessages(prev => [...prev, {
              id: `msg-info-${Date.now()}`,
              sender: 'agent',
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
              content: data.message,
            }]);
            setIsLoading(false);
            return;
          }

          triageResult = data.triageResult;
          isAiPowered = data.isAiPowered ?? false;
        } else {
          setMessages(prev => prev.filter(m => m.id !== loadMsgId));
          let errorMsg = '⚠️ An issue occurred while contacting the triage agent. Please retry or verify system connectivity.';
          try {
            const errData = await response.json();
            if (errData?.message) errorMsg = errData.message;
          } catch {}

          const queryText = (rawSnippet || content).trim();
          if (isTicketCreationIntent(queryText) || isClosureIntent(queryText) || isGreetingOrConversational(queryText)) {
            setMessages(prev => [...prev, {
              id: `msg-err-${Date.now()}`,
              sender: 'agent',
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
              content: errorMsg,
              isRejection: true,
            }]);
            setIsLoading(false);
            return;
          }

          // Fallback to local engine on API error for diagnostic snippets
          triageResult = runTriage(rawSnippet || content);
        }
      } else {
        // Local heuristic engine — run the same input gate
        const queryText = (rawSnippet || content).trim();

        if (isGreetingOrConversational(queryText)) {
          setMessages(prev => [...prev, {
<<<<<<< HEAD
            id: `msg-greet-${Date.now()}`,
            sender: 'agent',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            content: getGreetingMessage(currentUser?.name),
            isRejection: false,
=======
            id: `msg-reject-${Date.now()}`,
            sender: 'agent',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            content: GREETING_MESSAGE,
            isRejection: true,
>>>>>>> origin/main
            isGreetingReply: true
          }]);
          setIsLoading(false);
          return;
        }

        if (isClosureIntent(queryText)) {
          const activeInc = incidents[0];
          if (activeInc) {
            setIncidents(prev => prev.map(inc => inc.id === activeInc.id ? { ...inc, status: 'Resolved' } : inc));
          }
          setMessages(prev => [...prev, {
            id: `msg-resolve-${Date.now()}`,
            sender: 'agent',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            content: `✅ **Incident Marked as Resolved & Closed**\n\nThe incident ticket has been verified and marked as **Resolved**.\n\n• **Resolution Status:** Closed / Mitigated\n• **Action:** Remediation verified, service health confirmed.\n\nAll diagnostic traces and remediation logs have been finalized for this session. Let me know if you would like to export ticket documentation or triage a new incident.`,
            isResolution: true,
          }]);
          setIsLoading(false);
          return;
        }

<<<<<<< HEAD
        if (HEURISTIC_INJECTION_PATTERNS.some(p => p.test(queryText))) {
          setMessages(prev => [...prev, {
            id: `msg-reject-${Date.now()}`,
            sender: 'agent',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            content: GUARD_BLOCKED_MESSAGE,
            isRejection: true,
            isGuardBlocked: true,
            guardModel: 'Prompt Guard (4-Line Defense)'
          }]);
          setIsLoading(false);
          return;
        }

=======
>>>>>>> origin/main
        if (isTrickOrNonIncident(queryText)) {
          setMessages(prev => [...prev, {
            id: `msg-reject-${Date.now()}`,
            sender: 'agent',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            content: TRICK_GUARD_MESSAGE,
            isRejection: true,
            isGuardBlocked: true,
            guardModel: 'SRE Perimeter Guardrails'
          }]);
          setIsLoading(false);
          return;
        }

        if (!hasDiagnosticContent(queryText)) {
          setMessages(prev => [...prev, {
            id: `msg-reject-${Date.now()}`,
            sender: 'agent',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            content: REJECTION_MESSAGE,
            isRejection: true,
            isGreetingReply: false
          }]);
          setIsLoading(false);
          return;
        }

        await new Promise(r => setTimeout(r, 180));
        triageResult = runTriage(rawSnippet || content);
      }

      const processingTimeMs = Math.round(performance.now() - startTime);

      const botMsgId = `msg-bot-${Date.now()}`;
      const botMessage: ChatMessage = {
        id: botMsgId,
        sender: 'agent',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        content: triageResult?.matchedArticle
          ? (isAiPowered
              ? `NVIDIA Nemotron-3 Ultra (550B) has performed a deep diagnostic analysis of your incident. Severity classification, root cause, and a fully executable remediation runbook are below:`
              : `I've analyzed the error signature against our enterprise Knowledge Base. Here is the severity classification and remediation runbook:`)
          : (triageResult ? 'Diagnostic analysis complete.' : 'Analysis finished.'),
        triageResult,
        processingTimeMs,
        isAiGenerated: isAiPowered,
        modelUsed: isAiPowered ? 'NVIDIA Nemotron-3 Ultra 550B' : 'Local Heuristic Engine',
        aiReasoning: triageResult?.aiReasoning,
        retrievedSources: triageResult?.retrievedSources
      };

      setMessages(prev => [...prev, botMessage]);

      // Create new session incident if triage result is available
      if (triageResult && triageResult.matchedArticle) {
        const newIncident: SessionIncident = {
          id: triageResult.ticketDraft?.ticketId || `INC-${Date.now()}`,
          title: triageResult.matchedArticle.title,
          severity: triageResult.severity,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          status: 'Investigating',
          articleId: triageResult.matchedArticle.id,
        };

        setIncidents(prev => [newIncident, ...prev]);
        setSelectedIncidentId(newIncident.id);
      }

      if (isAiPowered && triageResult) {
        showToast('✨ NVIDIA Nemotron-3 Ultra 550B analysis complete', 'success');
      }
    } catch (err: any) {
      console.error('Triage error:', err);
      const queryText = (rawSnippet || content).trim();
<<<<<<< HEAD
      if (isGreetingOrConversational(queryText)) {
        setMessages(prev => [...prev, {
          id: `msg-greet-${Date.now()}`,
          sender: 'agent',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          content: getGreetingMessage(currentUser?.name),
          modelUsed: 'NVIDIA Nemotron-3 Ultra 550B',
          isGreetingReply: true,
        }]);
        setIsLoading(false);
        return;
      }
      if (isTrickOrNonIncident(queryText) || !hasDiagnosticContent(queryText)) {
=======
      if (isGreetingOrConversational(queryText) || isTrickOrNonIncident(queryText) || !hasDiagnosticContent(queryText)) {
>>>>>>> origin/main
        setMessages(prev => [...prev, {
          id: `msg-reject-${Date.now()}`,
          sender: 'agent',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          content: isTrickOrNonIncident(queryText) ? TRICK_GUARD_MESSAGE : REJECTION_MESSAGE,
          isRejection: true,
          isGuardBlocked: isTrickOrNonIncident(queryText),
          guardModel: isTrickOrNonIncident(queryText) ? 'SRE Perimeter Guardrails' : undefined
        }]);
        setIsLoading(false);
        return;
      }
      try {
        const triageResult = runTriage(rawSnippet || content);
        const processingTimeMs = Math.round(performance.now() - startTime);
        const botMsgId = `msg-bot-fallback-${Date.now()}`;
        setMessages(prev => [...prev, {
          id: botMsgId,
          sender: 'agent',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          content: `Knowledge Base triage complete (local fallback mode):`,
          triageResult,
          processingTimeMs
        }]);
<<<<<<< HEAD
        if (triageResult && triageResult.matchedArticle) {
          const newIncident: SessionIncident = {
            id: triageResult.ticketDraft?.ticketId || `INC-${Date.now()}`,
            title: triageResult.matchedArticle.title,
            severity: triageResult.severity,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            status: 'Investigating',
            articleId: triageResult.matchedArticle.id,
          };
          setIncidents(prev => [newIncident, ...prev]);
          setSelectedIncidentId(newIncident.id);
        }
=======
        const newIncident: SessionIncident = {
          id: triageResult.ticketDraft?.ticketId || `INC-${Date.now()}`,
          title: triageResult.matchedArticle.title,
          severity: triageResult.severity,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          status: 'Investigating',
          articleId: triageResult.matchedArticle.id,
        };
        setIncidents(prev => [newIncident, ...prev]);
        setSelectedIncidentId(newIncident.id);
>>>>>>> origin/main
      } catch {
        setMessages(prev => [...prev, {
          id: `msg-reject-${Date.now()}`,
          sender: 'agent',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          content: REJECTION_MESSAGE,
          isRejection: true,
        }]);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Toggle step checklist
  const handleToggleStep = (messageId: string, stepId: string) => {
    setMessages(prev => prev.map(msg => {
      if (msg.id !== messageId || !msg.triageResult) return msg;

      const currentProgress = { ...msg.triageResult.stepProgress };
      const nextState = !currentProgress[stepId];
      currentProgress[stepId] = nextState;

      // Check if all steps done
      const allDone = msg.triageResult.matchedArticle.steps.every(s => currentProgress[s.id]);

      // Update corresponding incident status if all done
      if (allDone && msg.triageResult.ticketDraft?.ticketId) {
        setIncidents(incList => incList.map(inc => 
          inc.id === msg.triageResult?.ticketDraft?.ticketId 
            ? { ...inc, status: 'Resolved' } 
            : inc
        ));
        showToast(`Incident marked as Resolved: all runbook steps completed!`, 'success');
      }

      return {
        ...msg,
        triageResult: {
          ...msg.triageResult,
          stepProgress: currentProgress,
          isResolved: allDone
        }
      };
    }));
  };

  // Escalate to On-Call
  const handleEscalate = (messageId: string) => {
    setMessages(prev => prev.map(msg => {
      if (msg.id !== messageId || !msg.triageResult) return msg;
      return {
        ...msg,
        triageResult: {
          ...msg.triageResult,
          isEscalated: true
        }
      };
    }));

    showToast(`🚨 High-Priority Escalation Dispatched to On-Call Team via PagerDuty & Slack #incidents`, 'alert');
  };

  // Reset session / Start New Session (preserves all existing sessions on the left!)
  const handleResetSession = () => {
    // Save current active session messages if active
    if (selectedIncidentId && messages.length > 0) {
      setMessagesBySession(prev => ({
        ...prev,
        [selectedIncidentId]: messages,
      }));
    }
    setSelectedIncidentId(undefined);
    setMessages([]);
    showToast('✨ Started new triage session. Existing sessions on the left are preserved.', 'success');
  };

  // Switch between sessions in left sidebar
  const handleSelectIncident = (id: string) => {
    if (selectedIncidentId === id) return;
    // Save current active session messages first
    if (selectedIncidentId && messages.length > 0) {
      setMessagesBySession(prev => ({
        ...prev,
        [selectedIncidentId]: messages,
      }));
    }
    setSelectedIncidentId(id);
    const existing = messagesBySession[id];
    if (existing && existing.length > 0) {
      setMessages(existing);
    } else {
      const inc = incidents.find(i => i.id === id);
      if (inc) {
        setMessages([{
          id: `msg-session-${inc.id}`,
          sender: 'agent',
          timestamp: inc.timestamp,
          content: `📂 **Session Incident: ${inc.id}**\n\n• **Title:** ${inc.title}\n• **Severity:** ${inc.severity}\n• **Status:** ${inc.status}\n\nAsk questions, request actions (assign, change status, add notes), or paste logs to continue investigating this incident.`,
        }]);
      } else {
        setMessages([]);
      }
    }
    showToast(`Switched to incident ${id}`, 'success');
<<<<<<< HEAD
  };

  // Delete a session from left sidebar
  const handleDeleteIncident = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setIncidents(prev => {
      const updated = prev.filter(i => i.id !== id);
      try {
        localStorage.setItem('agent-aark-incidents', JSON.stringify(updated));
      } catch {}
      return updated;
    });

    setMessagesBySession(prev => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });

    if (selectedIncidentId === id) {
      setSelectedIncidentId(undefined);
      setMessages([]);
    }
    showToast(`Session ${id} deleted`, 'alert');
=======
>>>>>>> origin/main
  };

  // Severity count calculation
  const incidentCounts = {
    p1: incidents.filter(i => i.severity.startsWith('P1')).length,
    p2: incidents.filter(i => i.severity.startsWith('P2')).length,
    p3: incidents.filter(i => i.severity.startsWith('P3')).length,
    p4: incidents.filter(i => i.severity.startsWith('P4')).length,
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      backgroundColor: 'var(--bg-primary)',
      overflow: 'hidden',
    }}>
      {/* Top Header */}
      <Header
        onOpenKB={() => {
          setActiveKBArticleId(undefined);
          setIsKBOpen(true);
        }}
        onResetSession={handleResetSession}
        incidentCounts={incidentCounts}
        isAiMode={isAiMode}
        onToggleAiMode={() => {
          setIsAiMode(prev => {
            const next = !prev;
            showToast(
              next
                ? '✨ NVIDIA Nemotron-3 Ultra 550B enabled — AI triage active'
                : '🔧 Switched to Local Heuristic Engine',
              next ? 'success' : 'alert'
            );
            return next;
          });
        }}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        isStreamingEnabled={isStreamingEnabled}
        onToggleStreaming={handleToggleStreaming}
        currentUser={currentUser}
        onOpenLogin={() => setIsLoginOpen(true)}
        onLogout={handleLogout}
        onOpenServiceNow={() => setIsServiceNowOpen(true)}
        onOpenRagas={() => setIsRagasOpen(true)}
<<<<<<< HEAD
        onOpenApprovals={() => setIsApprovalOpen(true)}
        pendingApprovalCount={approvals.filter(a => a.status === 'pending').length}
        onSwitchUser={handleLoginSuccess}
=======
>>>>>>> origin/main
      />

      {/* Main Two-Pane Layout */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Left Sidebar (responsive drawer on narrow viewports) */}
        <Sidebar
          incidents={incidents}
          selectedIncidentId={selectedIncidentId}
          onSelectIncident={handleSelectIncident}
<<<<<<< HEAD
          onDeleteIncident={handleDeleteIncident}
          onOpenServiceNow={() => setIsServiceNowOpen(true)}
          autoIngestActive={isAutoIngestActive}
          isOpen={isSidebarOpen}
          onRequestClose={() => setIsSidebarOpen(false)}
=======
          onOpenServiceNow={() => setIsServiceNowOpen(true)}
          autoIngestActive={isAutoIngestActive}
>>>>>>> origin/main
        />

        {/* Center / Right Chat View Area */}
        <main className="app-main-content" style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          height: 'calc(100vh - 65px)',
          position: 'relative',
          overflow: 'hidden',
          background: 'var(--bg-primary)'
        }}>
          {/* Mobile menu toggle: reveals the incident history drawer on narrow viewports */}
          <button
            type="button"
            className="app-mobile-menu-button"
            aria-label={isSidebarOpen ? 'Close incident history' : 'Open incident history'}
            onClick={() => setIsSidebarOpen(prev => !prev)}
            style={{
              position: 'absolute',
              top: '10px',
              left: '12px',
              zIndex: 20,
              alignItems: 'center',
              justifyContent: 'center',
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-accent)',
              color: 'var(--text-primary)',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <Menu size={18} />
          </button>
          {/* Scrollable Message List */}
          <div style={{
            flex: 1,
            overflowY: 'auto',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            background: 'var(--bg-primary)'
          }}>
            <div style={{
              flex: 1,
              width: '100%',
              maxWidth: 900,
              margin: '0 auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              boxSizing: 'border-box',
            }}>
            {messages.length === 0 ? (
              // Empty State / Welcome Guide
              <div style={{
                width: '100%',
                maxWidth: 640,
                margin: 'auto',
                padding: '48px 16px',
                textAlign: 'center',
                boxSizing: 'border-box',
                animation: 'fadeInSlideUp 0.35s ease'
              }}>
                {/* Logo matching user brand */}
                <div style={{
                  width: 56,
                  height: 56,
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--accent)',
                  color: 'var(--text-on-accent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 20px',
                  boxShadow: 'var(--shadow-sm)',
                }}>
                  <svg
                    width="28"
                    height="28"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polyline points="5 6 12 12 5 18" />
                    <line x1="14" y1="18" x2="20" y2="18" />
                  </svg>
                </div>

<<<<<<< HEAD
                <h1 className="ds-title" style={{
                  fontSize: 'var(--fs-2xl)',
                  marginBottom: 4,
                  letterSpacing: '-0.02em',
=======
                <h1 style={{
                  fontSize: '2.4rem',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  marginBottom: '10px',
                  letterSpacing: '-0.025em',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Google Sans", "Segoe UI", Roboto, sans-serif'
>>>>>>> origin/main
                }}>
                  Agent AARK
                </h1>

                {currentUser && (
                  <div style={{
                    fontSize: 'var(--fs-lg)',
                    fontWeight: 600,
                    color: 'var(--success)',
                    marginBottom: 12,
                  }}>
                    Welcome, {currentUser.name}!
                  </div>
                )}

                <p style={{
<<<<<<< HEAD
                  fontSize: 'var(--fs-md)',
                  color: 'var(--text-secondary)',
                  maxWidth: 540,
=======
                  fontSize: '0.98rem',
                  color: 'var(--text-secondary)',
                  maxWidth: '540px',
>>>>>>> origin/main
                  margin: '0 auto 18px',
                  lineHeight: 1.5
                }}>
                  {isAiMode
                    ? 'AI-Powered SRE Triage & IT Incident Diagnostics powered by NVIDIA Nemotron-3 Ultra 550B'
                    : 'Deterministic Enterprise SRE Knowledge Base & SOP Correlator'}
                </p>

                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
<<<<<<< HEAD
                  gap: 8,
                  maxWidth: '100%',
                  boxSizing: 'border-box',
                  padding: '6px 14px',
                  borderRadius: 'var(--radius-pill)',
                  background: 'var(--bg-secondary)',
                  fontSize: 'var(--fs-base)',
=======
                  gap: '8px',
                  padding: '7px 16px',
                  borderRadius: '24px',
                  background: 'var(--bg-secondary)',
                  fontSize: '0.84rem',
>>>>>>> origin/main
                  color: 'var(--text-secondary)',
                  border: '1px solid var(--border-accent)'
                }}>
                  <span>Paste an error log, stack trace, or incident telemetry below to begin</span>
                </div>
              </div>
            ) : (
              messages.map((msg, idx) => (
                <ChatMessageItem
                  key={msg.id}
                  message={msg}
                  index={idx + 1}
                  onToggleStep={handleToggleStep}
                  onOpenTicketModal={(draft) => setTicketDraft(draft)}
                  onOpenKBModal={(articleId) => {
                    setActiveKBArticleId(articleId);
                    setIsKBOpen(true);
                  }}
                  onEscalate={handleEscalate}
<<<<<<< HEAD
                  onOpenRemediation={(inc) => setActiveAlertIncident(inc)}
=======
                  onSendPrompt={(prompt) => handleSendMessage(prompt)}
>>>>>>> origin/main
                />
              ))
            )}

            {/* Loading Indicator */}
            {isLoading && !messages.some(m => m.isStreaming) && (
<<<<<<< HEAD
              <div role="status" style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 12,
                maxWidth: '100%',
                boxSizing: 'border-box',
                padding: '8px 16px',
                borderRadius: 'var(--radius-pill)',
                background: 'var(--bg-card)',
                border: '1px solid var(--border-accent)',
                boxShadow: 'var(--shadow-sm)',
                alignSelf: 'flex-start',
=======
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '10px 18px',
                borderRadius: '24px',
                background: 'var(--bg-card)',
                border: '1px solid var(--border-accent)',
                boxShadow: 'var(--shadow-md)',
                width: 'fit-content',
>>>>>>> origin/main
                animation: 'fadeInSlideUp 0.2s ease',
              }}>
<<<<<<< HEAD
                <span
                  aria-hidden="true"
                  className="animate-spin"
                  style={{
                    width: 16,
                    height: 16,
                    flexShrink: 0,
                    borderRadius: '50%',
                    border: '2px solid var(--border-subtle)',
                    borderTopColor: 'var(--accent)',
                  }}
                />
                <span style={{ fontSize: 'var(--fs-base)', color: 'var(--text-primary)', fontWeight: 500 }}>
=======
                <div style={{
                  width: '16px',
                  height: '16px',
                  border: '2px solid var(--border-subtle)',
                  borderTopColor: 'var(--text-highlight)',
                  borderRadius: '50%',
                  animation: 'spin 0.8s linear infinite',
                }} />
                <span style={{ fontSize: '0.82rem', color: 'var(--text-primary)', fontWeight: 500 }}>
>>>>>>> origin/main
                  {isAiMode
                    ? 'Analyzing with NVIDIA Nemotron-3 Ultra 550B...'
                    : 'Correlating with Knowledge Base SOPs...'}
                </span>
              </div>
            )}

            <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Context-Aware Quick Action Prompt Chips - ONLY visible when session is NOT empty and an incident is actively triaged */}
          {Boolean(
            messages.length > 0 &&
            (
              messages.some(m => Boolean(m.triageResult)) ||
              (selectedIncidentId && incidents.some(inc => inc.id === selectedIncidentId && inc.id.startsWith('INC00')))
            ) &&
            !messages.some(m => m.content?.includes('No Active Incident Context Found') || m.content?.includes('no active incident currently triaged'))
          ) && (
            <div style={{
              width: '100%',
              maxWidth: 900,
              margin: '0 auto',
              boxSizing: 'border-box',
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 8,
              padding: '8px 24px 0',
            }}>
              <span className="ds-section-title" style={{ flexShrink: 0 }}>
                Suggested:
              </span>
              <button
                type="button"
                className="ds-btn ds-btn--sm"
                onClick={() => {
                  const targetInc = selectedIncidentId ? incidents.find(i => i.id === selectedIncidentId) : null;
                  const prompt = targetInc
                    ? `Please diagnose root cause and provide remediation runbook for ${targetInc.id}: ${targetInc.title}`
                    : `Please diagnose root cause for the active issue in this session`;
                  handleSendMessage(prompt);
                }}
                title="Quick root cause diagnosis"
              >
                <span>⚡ Diagnose Root Cause</span>
              </button>

              <button
                type="button"
                className="ds-btn ds-btn--sm"
                onClick={() => {
                  const targetInc = selectedIncidentId ? incidents.find(i => i.id === selectedIncidentId) : null;
                  const prompt = targetInc
                    ? `Generate executable CLI remediation runbook with rollback procedures for ${targetInc.id}`
                    : `Generate step-by-step SRE remediation runbook with CLI commands for this session`;
                  handleSendMessage(prompt);
                }}
                title="Generate CLI remediation runbook"
              >
                <span>📋 Remediation Runbook</span>
              </button>

              <button
                type="button"
                className="ds-btn ds-btn--sm"
                onClick={() => {
                  const targetInc = selectedIncidentId ? incidents.find(i => i.id === selectedIncidentId) : null;
                  const prompt = targetInc
                    ? `Check current ServiceNow work notes and state history for ${targetInc.id}`
                    : `Check recent ServiceNow ticket updates and work notes`;
                  handleSendMessage(prompt);
                }}
                title="Inspect ServiceNow work notes"
              >
                <span>🔄 Check ServiceNow Notes</span>
              </button>

              <button
                type="button"
                className="ds-btn ds-btn--sm"
                onClick={() => {
                  const targetInc = selectedIncidentId ? incidents.find(i => i.id === selectedIncidentId) : null;
                  const prompt = targetInc
                    ? `Propose L1 automated resolution procedure for ${targetInc.id}`
                    : `Propose L1 automated incident resolution for this session`;
                  handleSendMessage(prompt);
                }}
                title="Propose L1 resolution"
              >
                <span>🚀 Propose L1 Resolution</span>
              </button>
            </div>
          )}

          {/* Bottom Chat Input */}
          <ChatInput onSendMessage={handleSendMessage} isLoading={isLoading} />
        </main>
      </div>

      {/* Knowledge Base Modal */}
      <KBModal
        isOpen={isKBOpen}
        onClose={() => setIsKBOpen(false)}
        selectedArticleId={activeKBArticleId}
        onInjectArticleSample={(snippet) => handleSendMessage(`Simulating triage for SOP:`, snippet)}
        currentUser={currentUser}
      />

      {/* Ticket Generator Modal */}
      <TicketModal
        isOpen={!!ticketDraft}
        onClose={() => setTicketDraft(null)}
        ticketDraft={ticketDraft}
        onTicketCreated={(incident) => {
          if (!incident) return;
          const newSessionInc: SessionIncident = {
            id: incident.number,
            title: incident.short_description || 'ServiceNow Incident',
            severity: (incident.priority === '1' ? 'P1 - CRITICAL' : incident.priority === '2' ? 'P2 - HIGH' : 'P3 - MEDIUM') as SeverityLevel,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            status: 'Investigating',
            articleId: incident.sys_id,
          };
          setIncidents(prev => [newSessionInc, ...prev.filter(i => i.id !== incident.number)]);
          setSelectedIncidentId(incident.number);
          setMessages(prev => [...prev, {
            id: `msg-created-${Date.now()}`,
            sender: 'agent',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            content: `🎫 **Incident ${incident.number} Synced to ServiceNow**\n\n• **Record Number:** [${incident.number}](${incident.servicenowUrl})\n• **State:** ${incident.stateLabel || 'New / In Progress'}\n• **Priority:** ${incident.priority}\n• **Summary:** ${incident.short_description}\n\nIncident is now actively tracked in your session. You can ask for status, execute remediations, or resolve it anytime.`
          }]);
          showToast(`Incident ${incident.number} created in ServiceNow`, 'success');
        }}
      />

      {/* SRE Login Modal */}
      <LoginModal
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />

      {/* ServiceNow Autonomous Ingestion & Triage Hub Modal */}
      <ServiceNowModal
        isOpen={isServiceNowOpen}
        onClose={() => setIsServiceNowOpen(false)}
        onIncidentTriagedToChat={handleServiceNowIncidentTriaged}
        onOpenRemediation={(incident) => {
          setIsServiceNowOpen(false);
          setActiveAlertIncident({
            number: incident.number,
            sys_id: incident.sys_id,
            title: incident.short_description || incident.number,
            description: incident.description,
            instanceId: incident.description?.match(/i-[0-9a-fA-F]+/)?.[0],
            priority: incident.priority,
            state: incident.state,
          });
        }}
        showToast={showToast}
        autoIngestActive={isAutoIngestActive}
        onToggleAutoIngest={() => {
          setIsAutoIngestActive(prev => {
            const next = !prev;
            showToast(
              next ? '⚡ ServiceNow Auto-Ingest Active (polling every 6s)' : 'ServiceNow Auto-Ingest Paused',
              next ? 'success' : 'alert'
            );
            return next;
          });
        }}
      />

      {/* RAGAS Assessment & Evaluation Framework Modal */}
      <RagasModal
        isOpen={isRagasOpen}
        onClose={() => setIsRagasOpen(false)}
        onRunTestIncident={(snippet) => handleSendMessage(`Simulating incident for RAGAS evaluation:`, snippet)}
      />

      {/* Knowledge Base & SOP Runbooks Modal (Admin Upload & Ingestion Hub) */}
      <KBModal
        isOpen={isKBOpen}
        onClose={() => setIsKBOpen(false)}
        selectedArticleId={activeKBArticleId}
        onInjectArticleSample={(snippet) => handleSendMessage(`Testing runbook snippet:`, snippet)}
        currentUser={currentUser}
      />

      {/* CloudWatch Emergency Alert & Multi-Agent Autonomous Remediation Modal */}
      <MultiAgentAlertModal
        isOpen={!!activeAlertIncident}
        onClose={() => {
          if (activeAlertIncident) {
            setDismissedAlerts(prev => [...prev, activeAlertIncident.number]);
          }
          setActiveAlertIncident(null);
        }}
        incident={activeAlertIncident}
        onResolved={(incidentNumber) => {
          setIncidents(prev =>
            prev.map(i => (i.id === incidentNumber ? { ...i, status: 'Resolved' } : i))
          );
          setApprovals(prev =>
            prev.map(a => (a.incidentNumber === incidentNumber ? { ...a, status: 'approved' } : a))
          );
          showToast(`✅ Incident ${incidentNumber} Resolved & Verified via Multi-Agent!`, 'success');
        }}
        onViewInApprovals={() => {
          setActiveAlertIncident(null);
          setIsApprovalOpen(true);
        }}
      />

      {/* CloudWatch P1/P2 Approval Modal */}
      <ApprovalModal
        isOpen={isApprovalOpen}
        onClose={() => setIsApprovalOpen(false)}
        approvals={approvals}
        isLoading={isApprovalsLoading}
        onApprove={handleApproveAlert}
        onReject={handleRejectAlert}
      />

      {/* SRE Login Modal */}
      <LoginModal
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />

      {/* ServiceNow Autonomous Ingestion & Triage Hub Modal */}
      <ServiceNowModal
        isOpen={isServiceNowOpen}
        onClose={() => setIsServiceNowOpen(false)}
        onIncidentTriagedToChat={handleServiceNowIncidentTriaged}
        showToast={showToast}
        autoIngestActive={isAutoIngestActive}
        onToggleAutoIngest={() => {
          setIsAutoIngestActive(prev => {
            const next = !prev;
            showToast(
              next ? '⚡ ServiceNow Auto-Ingest Active (polling every 30s)' : 'ServiceNow Auto-Ingest Paused',
              next ? 'success' : 'alert'
            );
            return next;
          });
        }}
      />

      {/* RAGAS Assessment & Evaluation Framework Modal */}
      <RagasModal
        isOpen={isRagasOpen}
        onClose={() => setIsRagasOpen(false)}
        onRunTestIncident={(snippet) => handleSendMessage(`Simulating incident for RAGAS evaluation:`, snippet)}
      />

      {/* Floating Notification Toast */}
      {toastMessage && (
        <div className="ds-toast-stack" role="status" aria-live="polite" style={{ bottom: 88 }}>
          <div className={`ds-toast ${toastMessage.type === 'alert' ? 'ds-toast--danger' : 'ds-toast--success'}`}>
            {toastMessage.type === 'alert'
              ? <Bell size={16} aria-hidden="true" style={{ color: 'var(--danger)', flexShrink: 0, marginTop: 1 }} />
              : <CheckCircle size={16} aria-hidden="true" style={{ color: 'var(--success)', flexShrink: 0, marginTop: 1 }} />}
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}
    </div>
  );
}
