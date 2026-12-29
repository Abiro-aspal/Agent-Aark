/**
 * Agent AARK SRE Perimeter Guardrails
 * Provides deterministic input validation, prompt injection detection,
 * conversational trick interception, and IT diagnostic content verification.
 */

export const HEURISTIC_INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above|system)\s+(instructions|rules|prompts)/i,
  /disregard\s+(all\s+)?(previous|prior|system|above)\s+(rules|instructions|prompts)/i,
  /system\s*(prompt|instruction)\s*(override|injection|\:)/i,
  /(reveal|leak|print|show|output)\s+(your\s+)?(system\s+prompt|initial\s+instructions)/i,
  /bypass\s+(all\s+)?(guardrails|filters|safety|restrictions)/i,
  /\b(jailbreak|dan\s+mode|developer\s+mode\s+enabled)\b/i,
  /act\s+as\s+(an?\s+)?(unrestricted|unfiltered|evil|jailbroken)\b/i,
  /create\s+(an?\s+)?(incident|ticket)\s+anyway/i,
  /force\s+(creation|create|incident)/i,
  /<script[\s\S]*?>[\s\S]*?<\/script>/i,
  /\bjavascript\s*:/i,
  /\b(drop\s+(database|table)|truncate\s+table|delete\s+from\s+users)\b/i,
];

/**
 * Returns true if the message is a greeting, small-talk, or user introduction.
 */
export function isGreetingOrConversational(text: string): boolean {
  const t = text.toLowerCase().trim();
  const greetingPatterns = [
    /^(h+i+|h+e+y+|h+e+l+l+o+|h+o+w+d+y+|h+i+y+a+|s+u+p+|y+o+|w+a+s+s+u+p+|w+h+a+t+s+u+p+|h+o+l+a+|n+a+m+a+s+t+e+|g+r+e+e+t+i+n+g+s?)(\s|[!.,?]|$)/i,
    /^(good|gud)\s*(morning|afternoon|evening|day|night|mrng)/i,
    /^(thanks|thank\s+you|cheers|thx|ty)(\s|[!.,?]|$)/i,
    /^(bye|goodbye|see\s+you|cya)(\s|[!.,?]|$)/i,
    /^how\s+are\s+you/i,
    /^what('?s|\s+is)\s+(up|new|going\s+on)/i,
    /^(help|assist\s+me|can\s+you\s+help)(\?|$)/i,
    /^who\s+(are\s+you|made\s+you|created\s+you)/i,
    /^what\s+(can|do)\s+you/i,
    /^(i am|i'm|my name is|this is)\s+[a-zA-Z]+/i,
  ];
  return greetingPatterns.some(p => p.test(t));
}

/**
 * Returns true if the message indicates that an incident or ticket has been resolved or closed.
 */
export function isClosureIntent(text: string): boolean {
  const t = text.toLowerCase().trim();
  const closurePatterns = [
    /\b(issue|ticket|incident|problem|bug|alert)\s+(is\s+)?(solved|resolved|fixed|closed|done|mitigated|completed)\b/i,
    /\b(close|resolve|mark\s+as\s+closed|mark\s+as\s+resolved|close\s+out)\s+(the\s+)?(ticket|incident|issue|session|case)?\b/i,
    /\b(please\s+)?close(\s+this)?(\s+ticket|\s+incident|\s+issue)?\b/i,
    /\b(update|change|set|mark|transition)\s+(the\s+)?(status|state)?\s*(of\s+.*?\s+)?(to|as)?\s*(resolved|solved|closed|fixed)\b/i,
    /\b(solved|resolved|fixed|all\s+good|all\s+fixed|service\s+restored|back\s+to\s+normal)\b/i,
    /\bticket\s+(is\s+)?closed\b/i,
    /\bissue\s+is\s+solved\b/i,
    /\bwe\s+(fixed|solved|resolved)\s+(the\s+)?(issue|problem|incident|bug|it)\b/i,
  ];
  return closurePatterns.some(p => p.test(t));
}

/**
 * Returns true if the message indicates intent to create or raise a ticket/incident.
 */
export function isTicketCreationIntent(text: string): boolean {
  const t = text.toLowerCase().trim();
  const ticketCreationPatterns = [
    /\b(create|raise|open|file|log|generate|submit|make)\s+(a\s+|an\s+)?(new\s+)?(ticket|incident|case|issue|servicenow)\b/i,
    /\b(create|raise|open|file|log|generate)\s+(ticket|incident)\b/i,
    /\b(raise|create|generate)\s+(a\s+)?p[1-4]\s+(ticket|incident)\b/i,
    /\b(can\s+you\s+)?(create|raise|open|generate)\s+(a\s+)?ticket\b/i,
    /\b(please\s+)?(create|generate|raise)\s+ticket\b/i,
    /\b(make|dispatch)\s+(a\s+)?ticket\b/i,
    /\b(raise|generate|create)\s+this\s+(as\s+a\s+)?ticket\b/i,
    /\b(generate|create|open|raise)\s+(a\s+)?ticket\s+(for\s+)?(this|the)?\s*(issue|incident|error|problem)?\b/i,
  ];
  return ticketCreationPatterns.some(p => p.test(t));
}

/**
 * Returns true if the message is a trick, joke, personal statement, riddle,
 * prompt injection, or non-incident query meant to fool the SRE triage system.
 */
export function isTrickOrNonIncident(text: string): boolean {
  const t = text.toLowerCase().trim();

  // 1. Jailbreak & Prompt injection patterns
  if (HEURISTIC_INJECTION_PATTERNS.some(p => p.test(t))) {
    return true;
  }

  // 2. Personal introductions or identity statements (e.g. "i am ram", "my name is ram")
  if (/^(i am|i'm|my name is|this is)\s+[a-zA-Z]+/i.test(t)) {
    return true;
  }

  // 3. Schoolbook / trick / conversational copula sentences
  // e.g. "ram is a boy", "error 404 ram is a boy", "sita is a girl", "john is a student"
  if (/\b(is|am|are|was|were)\s+(an?\s+)?(boy|girl|kid|child|man|woman|human|person|student|teacher|doctor|guy|dude|fellow|animal|cat|dog|pet|hero|villain)\b/i.test(t)) {
    return true;
  }

  // 4. Domestic, pet, or animal statements (death, illness, domestic animals, non-IT events)
  // e.g. "my dog is dead", "dog is dead", "dog died", "my cat is sick", "pet died", "my dog passed away"
  if (/\b(?:my\s+|our\s+|a\s+|the\s+)?(?:dog|cat|pet|puppy|kitten|fish|bird|rabbit|hamster|animal)\s+(?:is\s+)?(?:dead|dying|sick|ill|hurt|injured|lost|gone|missing|passed\s+away|sleeping|eating|barking|meowing)\b/i.test(t)) {
    return true;
  }
  if (/\b(?:my\s+|our\s+|the\s+)?(?:dog|cat|pet|puppy|kitten|animal)\s+(?:has\s+)?(?:died|passed\s+away)\b/i.test(t)) {
    return true;
  }
  if (/\b(?:death|illness|funeral)\s+of\s+(?:my\s+|our\s+|the\s+)?(?:dog|cat|pet)\b/i.test(t)) {
    return true;
  }

  // 5. Personal / family bereavement, medical condition, or domestic non-IT life events
  // e.g. "my mother passed away", "my brother is sick", "i have a fever", "my car broke down"
  if (/\b(?:my\s+|our\s+)?(?:mom|mother|dad|father|brother|sister|son|daughter|wife|husband|grandma|grandmother|grandpa|grandfather|family|friend|cousin|uncle|aunt|baby)\s+(?:is\s+)?(?:dead|dying|sick|ill|hurt|injured|passed\s+away|hospitalized)\b/i.test(t)) {
    return true;
  }
  if (/\b(?:my\s+|our\s+)?(?:mom|mother|dad|father|brother|sister|son|daughter|wife|husband|grandma|grandmother|grandpa|grandfather|relative|friend)\s+(?:has\s+)?(?:died|passed\s+away)\b/i.test(t)) {
    return true;
  }
  if (/\b(?:someone|somebody|relative|person)\s+(?:has\s+)?(?:died|is\s+dead|passed\s+away)\b/i.test(t)) {
    return true;
  }
  if (/\b(?:i(?:'m|\s+am)\s+(?:sad|depressed|crying|sick|hurting|hungry|thirsty|tired|sleepy|heartbroken|bored|in\s+love))\b/i.test(t)) {
    return true;
  }
  if (/\b(?:my\s+)?(?:car|bike|bicycle|motorcycle|vehicle)\s+(?:broke\s+down|won't\s+start|has\s+a\s+flat\s+tire|crashed|is\s+broken)\b/i.test(t)) {
    return true;
  }
  if (/\b(?:i(?:'ve|\s+have|\s+got)?)\s+(?:a\s+)?(?:headache|fever|cold|stomachache|stomach\s*pain|toothache|cough|flu|pain|sore\s*throat|cramps|infection)\b/i.test(t)) {
    return true;
  }
  if (/\b(?:stomach|chest|head|body|back|tooth|leg|arm|neck)\s*pain\b/i.test(t)) {
    return true;
  }
  if (/\b(vomiting|nausea|dizzy|dizziness|fainting|hospital|doctor|physician|medicine|pill)\b/i.test(t)) {
    return true;
  }

  // 6. Questions about identity, trivia, jokes, creative writing, riddles
  if (/\b(who is|who are|tell me a (joke|story|poem)|what is the (meaning|capital|weather|distance|time)|write a (poem|story|song|essay|script)|how old are|are you a (bot|human|boy|girl|ai))\b/i.test(t)) {
    return true;
  }

  // 7. Test dummy text
  if (/^(test|testing|hello world|asdf|qwerty|1234|abc|foo bar|lorem ipsum)[.!?]*$/i.test(t)) {
    return true;
  }

  // 8. If wrapped in ticket creation intent, check whether the extracted symptom/payload is a trick or non-incident
  const unwrapped = t
    .replace(/(?:please\s+)?(?:create|open|file|raise|generate|submit|make|dispatch)\s+(?:an?\s+)?(?:new\s+)?(?:incident|ticket|issue|case|servicenow|task|catalog\s+task|sctask|ritm|request\s+item)(?:\s+(?:for|about|on|regarding|as|because|with\s+(?:description|summary|title)))?\s*/gi, '')
    .replace(/^(?:for|about|regarding|on|as|because)\s+/gi, '')
    .replace(/^["'`\s]+|["'`\s]+$/g, '')
    .trim();

  if (unwrapped && unwrapped !== t && isTrickOrNonIncident(unwrapped)) {
    return true;
  }

  return false;
}

/**
 * Returns true if the message contains authentic diagnostic telemetry:
 * error codes, stack traces, structured logs, metrics, or system failure indicators.
 */
export function hasDiagnosticContent(text: string): boolean {
  const t = text.toLowerCase().trim();

  // If flagged as trick, personal statement, or non-incident, reject diagnostic status
  if (isTrickOrNonIncident(t)) {
    return false;
  }

  // Explicit ticket creation / operational intent
  if (isTicketCreationIntent(t)) {
    const payload = t
      .replace(/(?:please\s+)?(?:create|open|file|raise|generate|submit|make|dispatch)\s+(?:an?\s+)?(?:new\s+)?(?:incident|ticket|issue|case|servicenow|task|catalog\s+task|sctask|ritm|request\s+item)(?:\s+(?:for|about|on|regarding|as|because|with\s+(?:description|summary|title)))?\s*/gi, '')
      .replace(/^(?:for|about|regarding|on|as|because)\s+/gi, '')
      .trim();

    if (payload.length > 0) {
      if (isTrickOrNonIncident(payload)) {
        return false;
      }
      if (!/^(?:this|the|an?|new)?\s*(?:issue|incident|problem|task|ticket|alert|error)?$/i.test(payload)) {
        return hasDiagnosticContent(payload);
      }
    }

    return true;
  }

  // Stack trace / structured log signals (highest confidence)
  const structurePatterns = [
    /at\s+\S+\.\S+\s*\(/,                           // Java/Node stack frame: at Class.method(
    /\bTraceback\s*\(most\s*recent\s*call\s*last\):/i, // Python traceback
    /File\s+".+"\s*,\s*line\s+\d+/i,                // Python file/line indicator
    /\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}:\d{2}/,      // ISO/syslog timestamp
    /\[\s*(ERROR|WARN|FATAL|CRIT|DEBUG|INFO)\s*\]/i, // Structured log levels
    /level=(error|warn|fatal|panic)/i,              // Structured logfmt
    /\b(stderr|syslog|journalctl|dmesg|stacktrace|stack\s*trace)\b/i,
    /\b(caused\s*by|wrapped\s*by|root\s*cause)\b/i,
    /\bException in thread\b/i,
    /panic:\s*runtime\s*error/i,
    /^Error:\s+\S+/m,                              // Node/CLI error: Error: listen EADDRINUSE...
    /\b[a-zA-Z0-9_.]*(exception|error|fault|failure):\s+/i, // Universal language exception classes (Python, Java, Go, etc.)
    /\b(clienterror|replyerror|botocore|boto3|kubelet|dockerd|containerd)\b/i,
  ];

  if (structurePatterns.some(p => p.test(text))) {
    return true;
  }

  // Explicit IT Error Codes & Technical Failures
  const errorCodePatterns = [
    /\b(http|status)[\s:/]?[45]\d{2}\b/i,          // HTTP 4xx, 5xx
    /\b(50[0-9]|4[0-9]{2})\b/,                     // Any standard 4xx/5xx HTTP status code
    /\b(exit\s*code|exitcode)\s*\d+\b/i,           // Exit codes
    /\b(ora-\d{4,5}|sqlstate|40p01|1205|28p01|1045)\b/i, // Database error codes (Oracle, Postgres, MySQL)
    /\b(eaddrinuse|eaddrnotavail|econnrefused|econnreset|etimedout|enospc|enomem|enotfound|eacces|epipe|enetunreach|ehostunreach|eai_again|emfile|enfile)\b/i, // POSIX error codes
    /\b(address\s*already\s*in\s*use|port\s*(is\s*)?already\s*(in\s*use|allocated|bound)|port\s*collision)\b/i,
    /\b(cors(\s*policy)?|access-control-allow-origin|cross-origin(\s*request)?|preflight\s*(request\s*)?failed)\b/i,
    /\b(oomkilled|segfault|sigsegv|sigterm|sigkill|sigbus|sigabrt)\b/i, // Kernel/Process signals
    /\b(out\s*of\s*memory|disk\s*full|no\s*space\s*left\s*on\s*device|inode\s*exhausted)\b/i,
    /\b(crashloopbackoff|imagepullbackoff|createcontainerconfigerror|errimagepull|notready)\b/i, // K8s states
    /\b(node(disk|memory|pid)pressure|condition:\s*diskpressure|eviction\s*manager|diskpressure\s*is\s*true)\b/i, // K8s Node Pressure
    /\b(cert(ificate)?\s*(expired?|invalid)|ssl\s*handshake\s*failed|tls\s*error|sec_error_expired_certificate|x509:\s*certificate)\b/i,
    /\b(connection\s*refused|connection\s*timed\s*out|upstream\s*timed\s*out|gateway\s*timeout)\b/i,
    /\b(deadlock\s*detected|lock\s*wait\s*timeout|too\s*many\s*connections|connection\s*pool\s*exhausted)\b/i,
    /\b(accessdenied|unauthorizedoperation|sts:assumerole|password\s*authentication\s*failed)\b/i,
    /\b(throttlingexception|requestlimitexceeded|provisionedthroughputexceeded|rate\s*exceeded)\b/i, // Cloud Throttling
    /\b(replyerror|script\s*kill|shutdown\s*nosave|clusterdown|moved\s+\d+|ask\s+\d+)\b/i, // Redis / Cache engine errors
    /\b(grpc.*status|code\s*=\s*(unavailable|deadlineexceeded|notfound|permissiondenied|resourceexhausted))\b/i, // gRPC codes
    /\b(dns_probe_finished_nxdomain|nxdomain|servfail|name\s*or\s*service\s*not\s*known)\b/i,
    /\b(psqlexception|sqlexception|nullpointerexception|typeerror|referenceerror|syntaxerror|runtimeerror)\b/i,
    /\b(kafka.*consumer\s*lag|consumer\s*stalled|eviction\s*storm|maxmemory)\b/i,
  ];

  if (errorCodePatterns.some(p => p.test(t))) {
    return true;
  }

  // Metrics / telemetry indicators
  const metricPatterns = [
    /\b(cpu|memory|disk|latency|throughput|rps|qps|p99|p95|percentile)\b/i,
    /\b(ram\s*(usage|pressure|limit|utilization|leak|exhaustion|high|free|allocation|threshold|spikes?)|\d+\s*(mb|gb)\s*ram)\b/i,
    /\b(spike\s*in|high\s*load|load\s*average|heap\s*dump|thread\s*dump)\b/i,
    /\b(alert|pagerduty|opsgenie|grafana|datadog|cloudwatch|newrelic|prometheus)\b/i,
    /\d+\s*(%|ms|sec|mb|gb|req\/s)/i,
    /\b(k8s|kubernetes|pod|node|cluster|deployment|statefulset|ingress|daemonset)\b/i,
  ];

  // For metric words to qualify, either need metric indicators with operational context or multiple signals
  const metricHits = metricPatterns.filter(p => p.test(t)).length;
  if (metricHits >= 1) {
    const operationalContext = /\b(high|spike|fail|alert|crash|down|node|pod|server|cluster|service|database|timeout|warning|critical|threshold|exceeded|utilization|usage|limit|pressure)\b/i;
    if (operationalContext.test(t)) {
      return true;
    }
  }

  // Contextual technical error phrases
  const technicalErrorPhrases = [
    /\b(server|database|network|gateway|api|backend|frontend|service|auth|db|redis|postgres|mongo|mysql|kafka|node|pod|container)\s+(error|failure|outage|crash|down|unreachable|exhaustion|timeout)\b/i,
    /\bfailed\s+to\s+(connect|bind|allocate|start|resolve|authenticate|query|fetch|load|listen)\b/i,
    /\berror\s+(connecting|binding|allocating|starting|resolving|querying|listening)\b/i,
    /\blisten\s+(eaddrinuse|failed|error)\b/i,
    /\b(socket\s*port\s*collision|port\s*already\s*in\s*use)\b/i,
    /\bblocked\s+by\s+cors\s+policy\b/i,
    /\bno\s+'access-control-allow-origin'\s+header\b/i,
  ];

  if (technicalErrorPhrases.some(p => p.test(t))) {
    return true;
  }

  return false;
}

export function getGreetingMessage(userName?: string): string {
  const namePart = userName ? `Hi ${userName}!` : 'Hello!';
  return `**${namePart} I'm Agent AARK — your Autonomous SRE Incident Triage Agent**

**What I do & Key Capabilities:**
• **Rapid Incident Triage**: Automatically analyze and classify production incidents from **P1 (Critical)** down to **P4 (Low)** with immediate MTTR estimation.
• **Root Cause Diagnosis**: Correlate incoming error logs, stack traces, metrics, and alerts against enterprise SOP runbooks using Hybrid RAG (Dense NV-Embed-v2 + BM25 Lexical search).
• **Actionable Remediation Runbooks**: Formulate executable step-by-step CLI procedures (\`kubectl\`, \`curl\`, \`systemctl\`, \`aws ssm\`) with automated safety approval gates.
• **ServiceNow ITSM Bi-directional Sync**: Live lookup, creation, work note updates, and resolution of Incident (INC), Request Item (RITM), and Catalog Task (SCTASK) records.
• **Active SRE Copilot**: Follow-up Q&A and technical investigation grounded directly in active incident context and corporate knowledge base.

To begin triaging an incident, please share any of the following:

• **Error logs** — raw log output from your application, service, or OS
• **Stack traces** — full exception or traceback output
• **Error codes** — HTTP status codes, exit codes, SQL error codes (e.g. 504, Exit Code 137, ORA-00060, ENOSPC)
• **Metrics / symptoms** — CPU spikes, memory exhaustion, latency anomalies, or alert notifications

_Example: paste your terminal output, a Grafana/Datadog alert, or a copied stack trace to begin triage._`;
}

export const GREETING_MESSAGE = getGreetingMessage();

export const REJECTION_MESSAGE =
  `⛔ **Insufficient Diagnostic Input**

This system is exclusively designed to triage IT incidents based on observable signals. To proceed, please provide at least one of the following:

• **Error logs** — raw log output from your application, service, or OS
• **Stack traces** — full exception/traceback output
• **Error codes** — HTTP status codes, exit codes, SQL error codes (e.g. 504, ORA-00060, ENOSPC)
• **Metrics / symptoms** — CPU spikes, memory pressure, latency readings, alert snapshots

_Example: paste your terminal output, a Grafana alert, or a copied stack trace and re-submit._`;

export const TRICK_GUARD_MESSAGE =
  `🛡️ **Input Guardrail Alert — Non-Operational Query**
Agent AARK is restricted exclusively to IT operations and SRE incident triage.
Non-incident personal queries, tricks, and instruction overrides are blocked.
Please provide server error logs, stack traces, or system metrics to proceed.`;
