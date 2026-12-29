# Agentnivi Security Engineering
## Implemented controls, how they work, and what remains

**Internal presentation | 11 November 2026**

> **Executive caveat:** This is a progress presentation, not a penetration-test report or security certification. Several important controls are implemented and tested, but tenant isolation is not implemented. The application must not be described as production-ready or multi-tenant-ready.

The checklist references OWASP ASVS 5.0.0, but a complete control-by-control ASVS assessment or attestation has not been completed.

---

## Slide 1 - The security objective

Agentnivi accepts user and webhook input, calls external services, retrieves operational knowledge, and can invoke agent tools that change ServiceNow records or terminate a process through AWS Systems Manager.

The security work therefore focuses on protecting:

- **Accounts and sessions** from password guessing, theft, and reuse.
- **APIs and integrations** from unauthenticated access, malformed requests, and abuse.
- **Operational systems** from unauthorized or unintended agent actions.
- **Secrets and data** from accidental exposure or unsafe fallback behavior.
- **Build and deployment paths** from vulnerable dependencies, leaked secrets, and unsafe images.

**Presenter note:** Controls are enforced server-side. A button being hidden in the UI is not treated as authorization.

---

## Slide 2 - Security posture at a glance

| Area | Current status |
|---|---|
| Password hashing, login throttling, session expiry/revocation | Implemented; automated tests pass |
| Default-deny API authentication, request validation, admin checks | Implemented for covered routes; full object-level review remains open |
| Human approval for high-impact remediation | Implemented with Redis-backed, single-use approvals |
| Prompt-injection defenses and agent action policy | Implemented as layered defenses; not a guarantee against all attacks |
| Browser headers, container controls, CI security scans | Implemented in configuration; deployment-specific validation remains |
| Privileged knowledge-store access | Server-side Supabase service-role key required; production failures do not silently store custom data locally |
| Tenant isolation and tenant-specific credentials | **Not implemented** |
| Production identity database and invitations | **Not implemented**; production signup is disabled until shared persistence exists |

**Bottom line:** Meaningful controls are in place, but critical architecture and operational work is still required before launch.

---

## Slide 3 - Passwords and account creation

### What was added

- Passwords are hashed with Node.js `scrypt`, using a random per-password salt and explicit work parameters (`N=32768`, `r=8`, `p=1`, 64-byte derived key).
- Signup enforces a 12-128 character password, blocks a short common-password list and repetitive values, and rejects passwords equal to the user's email or name.
- Login checks environment-configured accounts and, in non-production, the interim JSON user store. A dummy hash is checked for unknown emails to reduce timing differences.
- The JSON store uses restrictive file permissions and atomic replacement. Signup never grants administrator privileges.
- Password-free demo profiles are allowlisted and gated by `DEMO_LOGIN_ENABLED`; the endpoint is hard-disabled in production.

### Threats reduced

Password disclosure from a user-store leak, trivial password guessing, some account enumeration through login timing, and accidental exposure of the demo login path to production.

### Important limits

- `scrypt` is the current implementation; it is not Argon2id.
- There is no MFA, email verification, breached-password service, or password-reset workflow.
- The JSON user store is not shared or production-safe. Production ignores file-backed users and signup returns unavailable until shared user storage is configured.
- Static `AUTH_USERS` remains a transition mechanism and must be replaced with managed shared identity.

**Evidence:** [auth.ts](./src/lib/auth.ts), [validation.ts](./src/lib/validation.ts), [userStore.ts](./src/lib/userStore.ts), [signup route](./src/app/api/auth/signup/route.ts), [demo route](./src/app/api/auth/demo/route.ts).

---

## Slide 4 - Session security and revocation

### How it works

- The server issues a signed session with a unique session ID (`jti`), issue time, and expiration.
- The signing secret must be at least 32 characters.
- Sessions have an **eight-hour absolute lifetime** and a **30-minute idle timeout**.
- An active-session record is registered in Redis, refreshed during authenticated API activity, and deleted at logout. Revoked or missing records are rejected.
- Browser cookies are `HttpOnly`, `SameSite=Strict`, path-scoped, and `Secure` in production.
- API responses are configured `no-store` to reduce accidental caching of authenticated data.

### Threats reduced

Long-lived abandoned sessions, session reuse after logout, JavaScript reading the session cookie, and some cross-site cookie submission.

### Operational requirement

Production needs a reachable shared Redis service. The application fails closed when Redis is missing or unavailable; local in-memory fallback is for development/test only.

**Limit:** SameSite is a useful CSRF mitigation, but there is no separate synchronizer-token CSRF design. Session signing-key rotation and MFA remain open.

**Evidence:** [auth.ts](./src/lib/auth.ts), [sharedRedis.ts](./src/lib/sharedRedis.ts), [middleware.ts](./src/middleware.ts).

---

## Slide 5 - API access, authorization, and abuse controls

### Access control

- API middleware is **deny-by-default**: protected routes require a valid session or a matching internal bearer token.
- Public exceptions are explicit (for example login, signup, minimal health, and webhook entry points); those handlers still perform their own validation or secret checks.
- Sensitive ServiceNow actions require a server-side administrator check.
- Internal bearer-token comparison uses a constant-time comparison. This token is highly privileged and must be protected and rotated.

### Rate limiting

- Redis Lua scripts implement atomic shared counters, so multiple app replicas use the same limits.
- Current examples include: login by IP (30 per 15 minutes), repeated failures per account (5 per 15 minutes), signup (5 per hour per IP), demo login (30 per 15 minutes per IP), and triage/Copilot (30 per user per minute).
- Sensitive ServiceNow remediation has an additional per-user limit.
- Production returns a service-unavailable response when the shared limiter cannot be used rather than silently accepting unlimited traffic.

### Threats reduced

Unauthenticated API use, privilege escalation through UI-only controls, password guessing, and some automated request/cost exhaustion.

**Deployment note:** Forwarded IP headers are trusted only when `TRUST_PROXY=true`; enable that only if the ingress overwrites those headers.

**Evidence:** [middleware.ts](./src/middleware.ts), [apiSecurity.ts](./src/lib/apiSecurity.ts), [rateLimit.ts](./src/lib/rateLimit.ts), [sharedRedis.ts](./src/lib/sharedRedis.ts).

---

## Slide 6 - Request validation and safe error handling

### What was added

- Zod schemas validate JSON shape, types, enums, and field lengths on covered authentication, triage, Copilot, telemetry, SNS, ServiceNow, RAGAS, MLflow, and knowledge-base write routes.
- The shared parser enforces both declared and actually-read byte limits; route-specific limits are used for larger or smaller payload types.
- ServiceNow dashboard drill-down parameters and sensitive action inputs receive server-side validation.
- Most API failures return generic client messages while details are logged server-side.

### Threats reduced

Malformed payloads, oversized-body memory pressure, many unexpected input types, and some injection or resource-abuse paths caused by unconstrained request data.

### Remaining coverage work

Validation is not yet a complete API contract review. Response-size caps, pagination consistency, CORS allowlisting, API versioning, and object-level authorization are not complete for every integration.

**Evidence:** [apiSecurity.ts](./src/lib/apiSecurity.ts), [ServiceNow route](./src/app/api/servicenow/route.ts), [triage route](./src/app/api/triage/route.ts).

---

## Slide 7 - Webhooks and server-side request forgery

### SNS webhook

- The handler checks a shared secret using a constant-time comparison and validates the message shape and size.
- Subscription-confirmation URLs must be HTTPS on a genuine `sns.<region>.amazonaws.com` or `.com.cn` host, with no custom port or URL credentials.
- The fetch refuses redirects and has a 10-second timeout.

### ServiceNow webhook

- The handler checks `SERVICENOW_WEBHOOK_SECRET` before processing the body.
- The event is schema- and size-validated; diagnostic text is sanitized before it is returned or traced.

### Threats reduced

SSRF via attacker-controlled webhook URLs, unauthenticated webhook forgery, oversized webhook payloads, and common secret leakage from inbound diagnostics.

**Evidence:** [snsValidation.ts](./src/lib/snsValidation.ts), [SNS route](./src/app/api/sns/route.ts), [ServiceNow webhook](./src/app/api/servicenow/webhook/route.ts).

---

## Slide 8 - AI input, retrieval, and output safeguards

### Layered defenses

- User prompts and ServiceNow text are checked for known prompt-injection patterns and non-operational tricks.
- Ticket fields and retrieved/tool content are treated as untrusted; tool text is sanitized and diagnostic content is wrapped in an explicitly untrusted envelope.
- A credential sanitizer redacts common patterns such as AWS keys, bearer/JWT tokens, database URLs, private-key blocks, and common API-key formats before selected processing and audit paths.
- Agent intent is parsed deterministically from the user's command rather than trusting ticket text or model output to grant permissions.
- Structured agent output is validated against a Zod schema; invalid output is rejected rather than filled with fabricated defaults.
- Agent cycles are capped (six per run) to limit loops and resource use.

### Threats reduced

Direct or indirect prompt injection, instruction override from ticket text, sensitive-data leakage through common credential patterns, unbounded agent loops, and malformed model output.

### Limit

These are defense-in-depth heuristics and schema checks, but they do not prove that prompt injection is solved. Sanitization patterns cannot identify every secret or every malicious document.

**Evidence:** [promptGuard.ts](./src/lib/promptGuard.ts), [guard.ts](./src/lib/agent/guard.ts), [sanitizer.ts](./src/lib/sanitizer.ts), [strandsAgent.ts](./src/lib/agent/strandsAgent.ts).

---

## Slide 9 - Controlling agent actions

### Policy and authorization

- The policy engine distinguishes read tools from write/state-changing tools and evaluates action intent and target record on the server.
- Sensitive ServiceNow ingestion, triage, remediation, resolution, and rejection actions require administrator authorization.
- Explicit user intent and record binding are checked for state changes; higher-risk or ambiguous operations are routed to human approval.
- Work-note write-back is behind `AGENT_WRITEBACK`; when disabled, the operation is a dry run.
- Autonomous close is disabled in production, even if `AUTO_CLOSE=true`.

### Process termination approval

- Termination requires a random approval token with a five-minute lifetime, bound to the incident, observed PID, and instance.
- The approval is single-use and atomically consumed in Redis; only a hash of the bearer approval ID is used as the Redis key.
- The executor requires a server-derived administrator identity and a bounded numeric PID. A request-provided operator string cannot authorize execution.
- If live diagnostics no longer match the approved PID/instance, a new approval is required.

### Threats reduced

Unauthorized tool execution, prompt-driven privilege escalation, stale approvals, replay of an approval, command injection through a PID, and accidental autonomous production closure.

**Evidence:** [policy.ts](./src/lib/agent/policy.ts), [remediationApprovals.ts](./src/lib/agent/remediationApprovals.ts), [multiAgentOrchestrator.ts](./src/lib/agent/multiAgentOrchestrator.ts), [AWS SSM executor](./src/lib/agent/executors/awsSsmExecutor.ts).

---

## Slide 10 - Data access and secret handling

### Knowledge-store safeguards

- Privileged server-side Supabase access requires `SUPABASE_SERVICE_ROLE_KEY`; the public anon key is no longer accepted for these server operations.
- Production ingestion does not silently store custom documents in process memory if Supabase is missing or fails.
- Production search/list operations surface Supabase failures rather than disguising them as successful local-only results.
- Production does not keep custom uploaded documents in a process-wide in-memory cache.

### Threats reduced

Accidental use of a public client key for privileged data access, silent data loss, and inconsistent per-process custom knowledge.

### Critical limitation

The Supabase service-role key bypasses Row Level Security. The current schema and hybrid-search RPC are global. **Tenant isolation is not implemented**, so private documents, caches, ServiceNow records, and user memberships are not yet segregated for multiple customers.

### Secret management status

Secrets are still supplied through environment configuration for the current setup. AWS Secrets Manager retrieval and per-tenant ServiceNow credential routing are not implemented or verified. Do not put secret values in slides, source code, or client bundles.

**Evidence:** [vectorStore.ts](./src/lib/vectorStore.ts), [Supabase schema](./supabase/schema.sql), [embedding migration](./supabase/migrations/20261020052600_embedding_v2.sql).

---

## Slide 11 - Browser and HTTP protections

### Configured controls

- Content Security Policy defaults to same-origin resources; plugins/objects are disabled, framing is blocked, and form/base targets are restricted.
- Additional headers include `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, Referrer Policy, Permissions Policy, COOP, CORP, and HSTS.
- API routes receive `Cache-Control: no-store`; the framework banner is disabled and production browser source maps are disabled.
- Session cookies are HttpOnly and SameSite Strict.

### Threats reduced

Clickjacking, MIME confusion, some cross-origin data exposure, accidental caching of API responses, and some script/resource injection paths.

### Known browser-security gaps

- The CSP still permits `'unsafe-inline'` for scripts/styles; development also permits `'unsafe-eval'`. A nonce-based policy remains a follow-up.
- SameSite reduces CSRF exposure but is not a full CSRF-token strategy.
- CORS has not been comprehensively allowlisted or validated.

**Evidence:** [next.config.mjs](./next.config.mjs).

---

## Slide 12 - Containers, Kubernetes, and deployment

### Implemented configuration

- Docker uses separate dependency, build, and runtime stages; the runtime installs production dependencies only.
- The runtime uses a non-root account and `dumb-init`, and exposes a health check.
- Docker Compose binds development and dependency-service ports to localhost, requires secrets via environment variables instead of insecure defaults, and configures password-protected Redis.
- Kubernetes runs as non-root UID 1001, disables privilege escalation, drops Linux capabilities, and makes the root filesystem read-only.
- Kubernetes defines resource requests/limits, health probes, a PodDisruptionBudget, and autoscaling.
- Kubernetes expects an externally provisioned Secret; the manifest contains no secret values and uses an immutable-tag placeholder.
- A NetworkPolicy restricts ingress to the ingress controller and limits egress protocols/ports. Actual destination scope and cluster enforcement must still be reviewed.
- Docker helper scripts reject `latest`; CI builds an image tagged with the commit SHA.

### Threats reduced

Container privilege escalation, accidental secret commits in deployment YAML, unbounded container resource use, and deployment of mutable `latest` tags.

### Deployment caveats

The external Kubernetes Secret, immutable tag, Redis service, and trusted ingress must be provisioned. The workload's namespace-scoped Role can read ConfigMaps and Secrets; narrow this to required objects where the deployment permits. The current cluster policies and images still require deployment-side validation; no live production-cluster validation is claimed.

**Evidence:** [Dockerfile](./Dockerfile), [docker-compose.yml](./docker-compose.yml), [Kubernetes manifest](./k8s-deployment.yaml), [image helper](./scripts/docker-image.cjs).

---

## Slide 13 - CI/CD and dependency controls

The GitHub workflow is configured to run:

- Dependency installation, linting, TypeScript checking, and tests.
- Gitleaks secret scanning.
- `npm audit` with high-severity production dependency findings blocking the workflow.
- CodeQL JavaScript/TypeScript analysis.
- Trivy scanning of the Docker image for high/critical findings before it is pushed.
- Commit-SHA image tagging and AWS role assumption through OIDC for build/deploy.

The previously reported PostCSS advisory was addressed with a dependency override; the recorded production-dependency audit returned zero findings.

### Threats reduced

Known vulnerable production dependencies, committed credentials, common static-code issues, and high/critical image vulnerabilities reaching the registry.

### Not covered yet

No SBOM/signing, comprehensive DAST, infrastructure-as-code scanning, mandatory-review policy verification, or independent penetration test is evidenced by this configuration alone.

**Evidence:** [deploy workflow](./.github/workflows/deploy.yml), [package.json](./package.json).

---

## Slide 14 - Logging, audit, and health visibility

### Implemented

- Structured application logs record authentication, rate limiting, and operational failures.
- Agent audit events capture policy decisions, tool calls, blocks, approval requests, retrieval degradation, and write-back outcomes.
- Audit payloads redact common secret/token patterns and are truncated to a bounded size.
- An in-memory ring buffer is paired with local JSONL audit files; OpenTelemetry spans support request/agent tracing.
- Unauthenticated health checks return only minimal status/time data; fuller health detail requires authentication.
- Metrics endpoints are protected by authentication.

### Threats reduced

Undetected policy denials, approval flows, and suspicious request patterns; accidental exposure of some common credential forms in logs.

### Limits

Local JSONL and process memory are not tamper-proof, durable, or centralized audit storage. Redaction is pattern-based. SIEM integration, retention/alerting rules, and immutable audit storage need operational work.

**Evidence:** [audit.ts](./src/lib/agent/audit.ts), [health route](./src/app/api/health/route.ts), [metrics route](./src/app/api/metrics/route.ts).

---

## Slide 15 - Verification evidence

Recent verification recorded for the implemented changes:

- **67 automated tests passed**, including password hashing, session tampering/expiry/revocation, API default-deny behavior, rate limits, payload validation, SNS SSRF rejection, admin checks, single-use approvals, unsafe PID rejection, production auto-close denial, production user-store restrictions, and Supabase key selection.
- TypeScript type-check passed.
- `git diff --check` passed.
- A prior production build passed.
- A prior `npm audit --omit=dev --audit-level=high` run reported zero production dependency vulnerabilities.
- Earlier local smoke tests confirmed unauthenticated protected APIs return 401, health returns minimal output, and rate-limited paths return 429.

### What this evidence does not establish

Tests do not prove tenant isolation, correctness of live Redis failover, security of a production AWS account/cluster, or resistance to an independent penetration test. Live Redis integration and Docker image build validation were unavailable in the recorded environment.

---

## Slide 16 - Production blockers and recommended sequence

### Blockers before serving multiple customers

1. Implement shared database-backed tenants, users, roles, memberships, and single-use invitations.
2. Scope every knowledge query, document list/ingest path, cache, ServiceNow call, approval, and API response to a server-verified tenant.
3. Migrate legacy custom documents to the private `development` tenant and prove cross-tenant denial with tests.
4. Implement per-tenant ServiceNow secrets and session caches; verify AWS Secrets Manager permissions without exposing secret values.

### Blockers before production launch

5. Provision and integration-test highly available Redis and production session/rate-limit behavior.
6. Replace static `AUTH_USERS` and local JSON signup with shared production identity storage; do not enable signup until then.
7. Rotate all deployment credentials and confirm least-privilege AWS/Supabase/ServiceNow permissions.
8. Address MFA/account recovery, nonce-based CSP, CSRF design, CORS, and remaining API object-level checks.
9. Validate Docker/Kubernetes/network policies in the target environment; configure a trusted ingress and external secrets.
10. Establish security incident response, backup/restore, monitoring alerts, and independent security testing.

---

## Closing message

**What we can say:** The application now has meaningful, testable controls across identity, API access, input handling, AI action authorization, shared operational state, browser headers, containers, and CI security gates.

**What we cannot say:** The application is fully secure, tenant-isolated, independently audited, or ready for production.

**Decision requested:** Treat tenant isolation, shared identity storage, Secrets Manager integration, and production Redis validation as release gates, not post-launch enhancements.

---

## Technical references

- [Security checklist and implementation notes](./Security.md)
- [Authentication and sessions](./src/lib/auth.ts)
- [Shared Redis controls](./src/lib/sharedRedis.ts)
- [API middleware and validation](./src/middleware.ts), [apiSecurity.ts](./src/lib/apiSecurity.ts)
- [Agent policy and approvals](./src/lib/agent/policy.ts), [remediationApprovals.ts](./src/lib/agent/remediationApprovals.ts)
- [Knowledge store](./src/lib/vectorStore.ts) and [Supabase schema](./supabase/schema.sql)
- [Container and Kubernetes configuration](./Dockerfile), [k8s-deployment.yaml](./k8s-deployment.yaml)
- [CI/CD security workflow](./.github/workflows/deploy.yml)
