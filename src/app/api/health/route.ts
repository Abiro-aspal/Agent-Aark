import { NextRequest, NextResponse } from 'next/server';
import { getLogger } from '../../../lib/logger';
import { authenticateRequest } from '@/lib/auth';

interface ServiceHealth {
  status: 'UP' | 'DOWN' | 'DEGRADED';
  latency: number;
  error?: string;
  timestamp?: string;
}

interface HealthStatus {
  status: 'UP' | 'DOWN' | 'DEGRADED';
  timestamp: string;
  uptime: number;
  services: Record<string, ServiceHealth>;
  version: string;
}

async function checkService(
  name: string,
  checkFn: () => Promise<void>,
  timeoutMs: number = 5000
): Promise<[string, ServiceHealth]> {
  const start = Date.now();
  try {
    await Promise.race([
      checkFn(),
      new Promise<void>((_, reject) =>
        setTimeout(() => reject(new Error('Health check timeout')), timeoutMs)
      ),
    ]);

    return [
      name,
      {
        status: 'UP',
        latency: Date.now() - start,
        timestamp: new Date().toISOString(),
      },
    ];
  } catch (error) {
    getLogger('health-api').warn({ service: name, err: error }, 'Service health check failed');
    return [
      name,
      {
        status: 'DOWN',
        latency: Date.now() - start,
        error: 'Health check failed',
        timestamp: new Date().toISOString(),
      },
    ];
  }
}

// Real health check implementations with a short-lived cache so frequent
// K8s liveness/readiness polling doesn't hammer metered external APIs
// (NVIDIA) or burn ServiceNow session quota.
const CHECK_CACHE_TTL_MS = 15_000;
const checkCache = new Map<string, { result: Error | undefined; expiresAt: number }>();

async function withCache(key: string, fn: () => Promise<void>): Promise<void> {
  const cached = checkCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    if (cached.result instanceof Error) throw cached.result;
    return;
  }
  try {
    await fn();
    checkCache.set(key, { result: undefined, expiresAt: Date.now() + CHECK_CACHE_TTL_MS });
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));
    checkCache.set(key, { result: error, expiresAt: Date.now() + CHECK_CACHE_TTL_MS });
    throw error;
  }
}

async function checkSupabase() {
  return withCache('supabase', async () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) throw new Error('Supabase env vars not configured');
    const sbHeaders: Record<string, string> = { apikey: key };
    sbHeaders['Authorization'] = 'Bearer ' + key;
    const res = await fetch(`${url.replace(/\/$/, '')}/rest/v1/sre_knowledge_documents?select=id&limit=1`, {
      headers: sbHeaders,
    });
    if (!res.ok) throw new Error(`Supabase REST returned ${res.status}`);
  });
}

async function checkServiceNow() {
  return withCache('servicenow', async () => {
    const instanceUrl = process.env.SERVICENOW_INSTANCE_URL;
    const user = process.env.SERVICENOW_USERNAME;
    const pass = process.env.SERVICENOW_PASSWORD;
    if (!instanceUrl || !user || !pass) throw new Error('ServiceNow env vars not configured');
    const basicAuth = Buffer.from(`${user}:${pass}`).toString('base64');
    const res = await fetch(`${instanceUrl.replace(/\/+$/, '')}/api/now/table/sys_user?sysparm_limit=1`, {
      headers: { Authorization: `Basic ${basicAuth}`, Accept: 'application/json' },
    });
    if (!res.ok) throw new Error(`ServiceNow API returned ${res.status}`);
  });
}

async function checkNvidiaAPI() {
  return withCache('nvidia_api', async () => {
    const apiKey = process.env.NVIDIA_API_KEY;
    if (!apiKey) throw new Error('NVIDIA_API_KEY not configured');
    const nvHeaders: Record<string, string> = {};
    nvHeaders['Authorization'] = 'Bearer ' + apiKey;
    const res = await fetch('https://integrate.api.nvidia.com/v1/models', {
      headers: nvHeaders,
    });
    if (!res.ok) throw new Error(`NVIDIA API returned ${res.status}`);
  });
}

export async function GET(req: NextRequest) {
  const logger = getLogger();
  const startTime = Date.now();
  // Unauthenticated callers (load balancers, k8s probes) only get status; dependency detail needs auth.
  const authenticated = authenticateRequest(req) !== null;

  try {
    const serviceChecks = await Promise.all([
      checkService('supabase', checkSupabase, 5000),
      checkService('servicenow', checkServiceNow, 5000),
      checkService('nvidia_api', checkNvidiaAPI, 5000),
    ]);

    const services = Object.fromEntries(serviceChecks);
    const criticalServices = ['supabase', 'nvidia_api'];
    const allCriticalUp = criticalServices.every((s) => services[s].status === 'UP');

    // Determine overall status
    let overallStatus: 'UP' | 'DOWN' | 'DEGRADED' = 'UP';
    if (!allCriticalUp) {
      overallStatus = 'DOWN';
    } else if (Object.values(services).some((s) => s.status !== 'UP')) {
      overallStatus = 'DEGRADED';
    }

    const health: HealthStatus = {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      services,
      version: process.env.APP_VERSION || '1.0.0-dev',
    };

    logger.info({ health }, `Health check completed: ${overallStatus}`);

    const statusCode = overallStatus === 'UP' ? 200 : overallStatus === 'DEGRADED' ? 200 : 503;

    return NextResponse.json(
      authenticated ? health : { status: overallStatus, timestamp: health.timestamp },
      {
        status: statusCode,
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
        },
      },
    );
  } catch (error) {
    logger.error({ error: error instanceof Error ? error.message : String(error) }, 'Health check failed');

    const errorHealth: HealthStatus = {
      status: 'DOWN',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      services: {},
      version: process.env.APP_VERSION || '1.0.0-dev',
    };

    return NextResponse.json(authenticated ? errorHealth : { status: 'DOWN', timestamp: errorHealth.timestamp }, {
      status: 503,
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
      },
    });
  }
}
