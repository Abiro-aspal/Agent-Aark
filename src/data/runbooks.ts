import { KBArticle } from '../types';

export const RUNBOOKS: KBArticle[] = [
  {
    id: 'RB-001',
    title: 'High API Latency (p99 SLO Breach)',
    category: 'Networking & Gateway',
    level: 'L1',
    team: 'Network',
    autoResolvable: true,
    errorCodes: ['APIHighP99Latency', 'CheckoutLatencySLOBurn', 'p99 latency breach', 'latency SLO burn'],
    keywords: ['api latency', 'p99 latency', 'slow api', 'slo breach', 'gateway timeout', 'checkout latency'],
    severity: 'P2 - HIGH',
    summary: 'p99 latency exceeds 1.5s SLO threshold, burning error budget at elevated rate across checkout and gateway endpoints.',
    rootCause: 'Downstream microservice bottleneck, database connection pool contention, or saturated worker threads.',
    symptoms: [
      'p99 latency > 1.5s for 5+ min',
      'Error budget burn rate > 6x',
      'Client timeouts rising'
    ],
    estimatedResolutionMinutes: 15,
    affectedServices: ['API Gateway', 'Checkout Core'],
    escalationPath: 'Escalate to Platform Team on-call',
    authoritativeDocUrl: 'https://docs.enterprise-it.internal/runbooks/RB-001-latency',
    steps: [
      {
        id: 'rb-001-step-1',
        stepNumber: 1,
        title: 'Identify the Slow Hop',
        action: 'Check distributed tracing spans and pod CPU consumption across production.',
        command: 'kubectl top pods -n production --sort-by=cpu',
        expectedOutput: 'Identify which service pods are throttling or at 100% CPU capacity.',
        risk: 'diagnostic'
      },
      {
        id: 'rb-001-step-2',
        stepNumber: 2,
        title: 'Check Database Saturation',
        action: 'Query active database activity for slow queries or connection spikes.',
        command: 'SELECT count(*), state FROM pg_stat_activity GROUP BY state;',
        expectedOutput: 'Check for high active or waiting connection counts (>90%).',
        risk: 'diagnostic'
      },
      {
        id: 'rb-001-step-3',
        stepNumber: 3,
        title: 'Check Cache Health',
        action: 'Query Redis memory statistics to rule out key eviction storms or cache misses.',
        command: 'redis-cli INFO stats | grep -E "evicted|keyspace_misses"',
        expectedOutput: 'Confirm eviction rate is steady and keyspace misses are minimal.',
        risk: 'diagnostic'
      },
      {
        id: 'rb-001-step-4',
        stepNumber: 4,
        title: 'Emergency HPA Scale-Out',
        action: 'Scale out API Gateway replicas to absorb incoming request queue volume.',
        command: 'kubectl scale deployment api-gateway -n production --replicas=15',
        expectedOutput: 'deployment.apps/api-gateway scaled',
        risk: 'safe_change'
      }
    ]
  },
  {
    id: 'RB-002',
    title: 'Elevated 5xx Error Rate',
    category: 'Networking & Gateway',
    level: 'L1',
    team: 'Software',
    autoResolvable: true,
    errorCodes: ['Http5xxRateHigh', 'CheckoutErrorRatioHigh', '5xx', 'HTTP 500', 'HTTP 502', 'HTTP 503'],
    keywords: ['5xx error rate', 'http 5xx', 'elevated 5xx', 'checkout error ratio', 'upstream error'],
    severity: 'P1 - CRITICAL',
    summary: 'HTTP 5xx error ratio exceeds 2% across ingress and payment microservices, risking active user checkout failure.',
    rootCause: 'Ingress routing failure, unhandled backend service exceptions, or cascading upstream timeouts.',
    symptoms: [
      '5xx ratio > 2% for 3 min',
      'Spikes of 502/503/504 from ingress',
      'Payment failures reported by support'
    ],
    estimatedResolutionMinutes: 10,
    affectedServices: ['Ingress ALB', 'Checkout Service'],
    escalationPath: 'Page On-Call Tier 1 Incident Commander & Service Lead',
    authoritativeDocUrl: 'https://docs.enterprise-it.internal/runbooks/RB-002-errors',
    steps: [
      {
        id: 'rb-002-step-1',
        stepNumber: 1,
        title: 'Inspect Ingress Controller Error Logs',
        action: 'Stream live ingress controller error logs to isolate the failing upstream target group and response codes.',
        command: 'kubectl logs -n ingress-nginx -l app.kubernetes.io/name=ingress-nginx --tail=100 | grep " 5[0-9][0-9] "',
        expectedOutput: 'Identify failing upstream IP, endpoint path, and HTTP error code.',
        risk: 'diagnostic'
      },
      {
        id: 'rb-002-step-2',
        stepNumber: 2,
        title: 'Inspect Backend Microservice Error Logs',
        action: 'Query production application logs for unhandled stack traces or connection errors.',
        command: 'kubectl logs -n production -l app=checkout --tail=200 | grep -E "ERROR|FATAL"',
        expectedOutput: 'Look for unhandled exceptions or failed database handshakes.',
        risk: 'diagnostic'
      },
      {
        id: 'rb-002-step-3',
        stepNumber: 3,
        title: 'Restart Failing Upstream Deployment',
        action: 'Trigger rolling restart of upstream deployment pods to clear zombie connections.',
        command: 'kubectl rollout restart deployment/checkout -n production',
        expectedOutput: 'deployment.apps/checkout restarted',
        risk: 'safe_change'
      }
    ]
  },
  {
    id: 'RB-003',
    title: 'Pod CrashLoopBackOff / OOMKilled',
    category: 'Kubernetes & Containers',
    level: 'L1',
    team: 'ITSM Engineering',
    autoResolvable: true,
    errorCodes: ['KubePodCrashLooping', 'ContainerOOMKilled', 'CrashLoopBackOff', 'OOMKilled', 'Exit Code 137'],
    keywords: ['pod crashloopbackoff', 'container oomkilled', 'kubepodcrashlooping', 'pod restarting', 'cgroup memory'],
    severity: 'P2 - HIGH',
    summary: 'Container pod repeatedly terminates unexpectedly or exceeds container cgroup limits.',
    rootCause: 'Application runtime panic, container memory limit exceeded, or unhandled startup dependency failure.',
    symptoms: [
      'Pod restarts > 3 in 10 min',
      'Last state reason OOMKilled or Error',
      'Replicas below desired count'
    ],
    estimatedResolutionMinutes: 12,
    affectedServices: ['K8s Workloads', 'App Microservices'],
    escalationPath: 'Page Container Platform Team',
    authoritativeDocUrl: 'https://docs.enterprise-it.internal/runbooks/RB-003-kubernetes',
    steps: [
      {
        id: 'rb-003-step-1',
        stepNumber: 1,
        title: 'Describe Failing Pod & Inspect Termination Reason',
        action: 'Run describe on the crashing pod to extract termination reason and last exit code.',
        command: 'kubectl describe pod -n production <pod-name>',
        expectedOutput: 'Check Last State Reason: OOMKilled or Error with Exit Code.',
        risk: 'diagnostic'
      },
      {
        id: 'rb-003-step-2',
        stepNumber: 2,
        title: 'Inspect Previous Container Crash Logs',
        action: 'Tail logs from the previous crashed container instance before restart.',
        command: 'kubectl logs -n production <pod-name> --previous --tail=100',
        expectedOutput: 'Fatal error stack trace or memory allocation panic.',
        risk: 'diagnostic'
      },
      {
        id: 'rb-003-step-3',
        stepNumber: 3,
        title: 'Increase Container Memory Limits',
        action: 'Temporarily increase container cgroup limits from 2Gi to 4Gi to stabilize pod availability.',
        command: 'kubectl set resources deployment <deploy-name> -n production -c=<container-name> --limits=memory=4Gi',
        expectedOutput: 'deployment.apps updated',
        risk: 'safe_change'
      }
    ]
  },
  {
    id: 'RB-004',
    title: 'PostgreSQL Connection Pool Exhaustion',
    category: 'Database & Storage',
    level: 'L2',
    team: 'Database',
    autoResolvable: false,
    errorCodes: ['PostgresConnectionsHigh', 'PgBouncerWaitingClients', 'FATAL: remaining connection slots are reserved', 'too many connections'],
    keywords: ['pgbouncer pool', 'postgres connections high', 'connection pool exhaustion', 'pgbouncer waiting clients'],
    severity: 'P1 - CRITICAL',
    summary: 'Active database client connections exceeded 90% capacity or PgBouncer client wait queue is backed up.',
    rootCause: 'Leaked backend database sessions, slow queries holding locks, or unexpected traffic spike without connection pooling.',
    symptoms: [
      'Connections > 90% of max_connections',
      'PgBouncer cl_waiting > 0 for 2 min',
      'too many connections in app logs'
    ],
    estimatedResolutionMinutes: 15,
    affectedServices: ['PostgreSQL Primary', 'PgBouncer Pool'],
    escalationPath: 'Page On-Call DBA Lead',
    authoritativeDocUrl: 'https://docs.enterprise-it.internal/runbooks/RB-004-database',
    steps: [
      {
        id: 'rb-004-step-1',
        stepNumber: 1,
        title: 'Inspect Active Connection States',
        action: 'Query active database connections grouped by state to verify active vs idle counts.',
        command: 'SELECT count(*), state FROM pg_stat_activity GROUP BY state;',
        expectedOutput: 'Look for disproportionate number of active or idle in transaction sessions.',
        risk: 'diagnostic'
      },
      {
        id: 'rb-004-step-2',
        stepNumber: 2,
        title: 'Identify Oldest Running or Blocked Queries',
        action: 'Query non-idle sessions to locate queries running longer than 60 seconds.',
        command: 'SELECT pid, state, age(clock_timestamp(), query_start), query FROM pg_stat_activity WHERE state != \'idle\' ORDER BY query_start LIMIT 10;',
        expectedOutput: 'PIDs and SQL statements of queries causing pool backup.',
        risk: 'diagnostic'
      },
      {
        id: 'rb-004-step-3',
        stepNumber: 3,
        title: 'Terminate Orphaned Idle in Transaction Sessions',
        action: 'Safely terminate backend sessions holding open idle transactions longer than 5 minutes.',
        command: 'SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE state = \'idle in transaction\' AND age(clock_timestamp(), state_change) > interval \'5 minutes\';',
        expectedOutput: 'Terminated PID confirmation list.',
        risk: 'destructive'
      }
    ]
  },
  {
    id: 'RB-005',
    title: 'Redis Memory Pressure / Eviction Storm',
    category: 'Database & Storage',
    level: 'L2',
    team: 'Database',
    autoResolvable: false,
    errorCodes: ['RedisMemoryHigh', 'RedisEvictionsHigh', 'OOM command not allowed', 'eviction storm'],
    keywords: ['redis memory high', 'redis eviction storm', 'keyspace misses', 'redis cache pressure'],
    severity: 'P2 - HIGH',
    summary: 'Redis in-memory usage exceeded 90% maxmemory threshold, triggering volatile/allkeys key evictions and cache misses.',
    rootCause: 'Large unexpired cache keys, missing TTLs on session objects, or unbounded Pub/Sub buffers.',
    symptoms: [
      'used_memory > 90% maxmemory',
      'evicted_keys rate rising',
      'Cache hit ratio < 70%'
    ],
    estimatedResolutionMinutes: 10,
    affectedServices: ['Redis Cluster', 'Session Cache'],
    escalationPath: 'Escalate to Infrastructure Cache Team',
    authoritativeDocUrl: 'https://docs.enterprise-it.internal/runbooks/RB-005-cache',
    steps: [
      {
        id: 'rb-005-step-1',
        stepNumber: 1,
        title: 'Check Redis Memory Stats',
        action: 'Inspect used memory and maxmemory configuration on the primary Redis node.',
        command: 'redis-cli -h redis-primary INFO memory | grep -E "used_memory_human|maxmemory_human"',
        expectedOutput: 'Verify memory ratio against allocated container capacity.',
        risk: 'diagnostic'
      },
      {
        id: 'rb-005-step-2',
        stepNumber: 2,
        title: 'Identify Largest Keys Without TTL',
        action: 'Execute bigkeys scan to identify oversized cache keys or uncompressed payloads.',
        command: 'redis-cli --bigkeys',
        expectedOutput: 'Summary of largest strings, hashes, sets, and lists in the keyspace.',
        risk: 'diagnostic'
      },
      {
        id: 'rb-005-step-3',
        stepNumber: 3,
        title: 'Flush Non-Critical Cache DB Namespace',
        action: 'Asynchronously flush volatile cache partition (DB 2) to reclaim immediate memory buffer.',
        command: 'redis-cli -n 2 FLUSHDB ASYNC',
        expectedOutput: 'OK',
        risk: 'destructive'
      }
    ]
  },
  {
    id: 'RB-006',
    title: 'Kafka Consumer Lag',
    category: 'Cloud & Infrastructure',
    level: 'L1',
    team: 'Datacenter Engineering',
    autoResolvable: true,
    errorCodes: ['KafkaConsumerLagHigh', 'KafkaConsumerStalled', 'CommitFailedException', 'consumer rebalancing'],
    keywords: ['kafka consumer lag', 'kafka consumer stalled', 'consumer lag high', 'orders-consumer lag'],
    severity: 'P2 - HIGH',
    summary: 'Kafka consumer lag exceeds 50,000 unread partition messages, causing asynchronous job processing delays.',
    rootCause: 'Downstream processing thread deadlock, slow database writes during consumption, or consumer group frequent rebalances.',
    symptoms: [
      'Lag > 50k messages and growing for 10 min',
      'Consumer group rebalancing repeatedly',
      'Delayed order confirmations'
    ],
    estimatedResolutionMinutes: 20,
    affectedServices: ['Kafka Cluster', 'Orders Consumer'],
    escalationPath: 'Escalate to Event Streaming / Data Platform Team',
    authoritativeDocUrl: 'https://docs.enterprise-it.internal/runbooks/RB-006-kafka',
    steps: [
      {
        id: 'rb-006-step-1',
        stepNumber: 1,
        title: 'Describe Consumer Group Partition Lag',
        action: 'Identify which partitions are stalled or accumulating lag.',
        command: 'kafka-consumer-groups --bootstrap-server kafka:9092 --describe --group orders-consumer',
        expectedOutput: 'Table showing current offset, log-end-offset, and lag per partition.',
        risk: 'diagnostic'
      },
      {
        id: 'rb-006-step-2',
        stepNumber: 2,
        title: 'Scale Consumer Worker Replicas',
        action: 'Scale out consumer pods up to partition count to increase processing concurrency.',
        command: 'kubectl scale deployment orders-consumer -n production --replicas=8',
        expectedOutput: 'deployment.apps/orders-consumer scaled',
        risk: 'safe_change'
      },
      {
        id: 'rb-006-step-3',
        stepNumber: 3,
        title: 'Inspect Consumer Worker Logs',
        action: 'Tail consumer pod logs to verify whether messages are failing JSON deserialization or DB writes.',
        command: 'kubectl logs -n production -l app=orders-consumer --tail=100',
        expectedOutput: 'Look for DB lock timeouts or CommitFailedException.',
        risk: 'diagnostic'
      }
    ]
  },
  {
    id: 'RB-007',
    title: 'Kubernetes Node NotReady / Resource Exhaustion',
    category: 'Kubernetes & Containers',
    level: 'L2',
    team: 'ITSM Engineering',
    autoResolvable: false,
    errorCodes: [
      'KubeNodeNotReady',
      'NodeMemoryPressure',
      'NodeCPUSaturation',
      'Kubelet stopped posting status',
      'heartbeat timeout',
      'kernel worker daemons',
      'Ready is False',
      'System OOM killer'
    ],
    keywords: [
      'node notready',
      'kubenodenotready',
      'nodememorypressure',
      'node memory pressure',
      'kubelet heartbeat',
      'system oom killer',
      'node cpu saturation',
      'k8s node',
      'ec2 internal'
    ],
    severity: 'P1 - CRITICAL',
    summary: 'Kubernetes worker node entered NotReady state due to Kubelet heartbeat timeout, kernel OOM invocation, or severe host memory/CPU pressure.',
    rootCause: 'Host system memory exhaustion, kernel worker daemon OOM kill, or kubelet daemon failure to transmit status updates to the API server.',
    symptoms: [
      'Event: KubeNodeNotReady on worker node',
      'Condition: Ready is False. Kubelet stopped posting status due to heartbeat timeout',
      'Alert: NodeMemoryPressure is True. System OOM killer invoked on kernel worker daemons',
      'Pods evicted or Pending on affected node'
    ],
    estimatedResolutionMinutes: 10,
    affectedServices: ['K8s Worker Nodes', 'EC2 Host Infrastructure'],
    escalationPath: 'Page On-Call Cloud Infrastructure / Kubernetes Platform Team',
    authoritativeDocUrl: 'https://docs.enterprise-it.internal/runbooks/RB-007-kubernetes',
    steps: [
      {
        id: 'rb-007-step-1',
        stepNumber: 1,
        title: 'Identify Node & Check Conditions',
        action: 'Inspect node conditions including MemoryPressure, DiskPressure, and Kubelet status.',
        command: 'kubectl get nodes -o wide && kubectl describe node <node-name>',
        expectedOutput: 'Confirm Ready is False with Kubelet heartbeat timeout reason.',
        risk: 'diagnostic'
      },
      {
        id: 'rb-007-step-2',
        stepNumber: 2,
        title: 'Check Noisy Neighbor Pods by Memory Consumption',
        action: 'Query all pods sorted by memory to identify which workload exceeded host limits.',
        command: 'kubectl top pods --all-namespaces --sort-by=memory',
        expectedOutput: 'Identify top memory consuming pods on the affected worker instance.',
        risk: 'diagnostic'
      },
      {
        id: 'rb-007-step-3',
        stepNumber: 3,
        title: 'Cordon and Drain Degraded Worker Node',
        action: 'Prevent new pods from scheduling and safely evacuate existing pods to healthy nodes.',
        command: 'kubectl cordon <node-name> && kubectl drain <node-name> --ignore-daemonsets --delete-emptydir-data',
        expectedOutput: 'node/<node-name> cordoned; evicting pods confirmation list.',
        risk: 'destructive'
      },
      {
        id: 'rb-007-step-4',
        stepNumber: 4,
        title: 'Replace Node via Auto Scaling Group',
        action: 'Terminate unhealthy EC2 instance and trigger automated ASG replacement.',
        command: 'aws autoscaling terminate-instance-in-auto-scaling-group --instance-id <instance-id> --should-decrement-desired-capacity false',
        expectedOutput: 'Activity status: Terminating instance; new instance launching in healthy state.',
        risk: 'destructive'
      }
    ]
  },
  {
    id: 'RB-008',
    title: 'Disk Space Exhaustion',
    category: 'Database & Storage',
    level: 'L2',
    team: 'Datacenter Engineering',
    autoResolvable: false,
    errorCodes: ['DiskUsageHigh', 'PredictDiskFull4h', 'ENOSPC', 'No space left on device', 'filesystem read-only'],
    keywords: ['disk space exhaustion', 'diskusagehigh', 'predictdiskfull4h', 'disk full', 'no space left on device'],
    severity: 'P2 - HIGH',
    summary: 'Host volume or persistent disk usage exceeds 85% capacity or will fill completely within 4 hours.',
    rootCause: 'Unrotated application log files, runaway core dumps, or bloated database WAL / temporary tables.',
    symptoms: [
      'Filesystem > 85% or predicted full in 4h',
      'Write errors, read-only filesystem',
      'Slow IO operations and pod eviction'
    ],
    estimatedResolutionMinutes: 15,
    affectedServices: ['Host Volumes', 'PostgreSQL PVCs', 'Kafka Storage'],
    escalationPath: 'Escalate to Systems Infrastructure SRE',
    authoritativeDocUrl: 'https://docs.enterprise-it.internal/runbooks/RB-008-disk',
    steps: [
      {
        id: 'rb-008-step-1',
        stepNumber: 1,
        title: 'Identify Largest Directory Trees & Mount Points',
        action: 'Query disk utilization and inspect largest folders on the host.',
        command: 'df -h && du -sh /* 2>/dev/null | sort -hr | head -n 10',
        expectedOutput: 'Identify which mount point or directory contains bloated files.',
        risk: 'diagnostic'
      },
      {
        id: 'rb-008-step-2',
        stepNumber: 2,
        title: 'Truncate Uncompressed Rotated Logs',
        action: 'Purge rotated log files older than 3 days to immediately restore free space.',
        command: 'find /var/log -type f -name "*.log.*" -mtime +3 -delete',
        expectedOutput: 'Reclaimed gigabytes on root filesystem.',
        risk: 'safe_change'
      },
      {
        id: 'rb-008-step-3',
        stepNumber: 3,
        title: 'Prune Dangling Docker Images & Volumes',
        action: 'Execute Docker system cleanup to purge orphaned container layers and build cache.',
        command: 'docker system prune -af --volumes',
        expectedOutput: 'Total reclaimed space: > 10GB.',
        risk: 'destructive'
      }
    ]
  },
  {
    id: 'RB-009',
    title: 'TLS Certificate Expiry / Handshake Failures',
    category: 'Auth & Security',
    level: 'L1',
    team: 'IT Securities',
    autoResolvable: true,
    errorCodes: ['CertExpiringSoon', 'TLSHandshakeErrors', 'CERT_HAS_EXPIRED', 'x509: certificate has expired', 'SSL handshake failed'],
    keywords: ['tls certificate expiry', 'certexpiringsoon', 'tlshandshakeerrors', 'cert-manager renewal', 'ssl expired'],
    severity: 'P1 - CRITICAL',
    summary: 'SSL/TLS certificate on public domain or ingress has expired or will expire in less than 3 days, blocking HTTPS handshakes.',
    rootCause: 'cert-manager reconciliation failure, ACME DNS-01 webhook timeout, or forgotten manual cert rotation.',
    symptoms: [
      'Cert expires < 14 days (warning) / < 3 days (critical)',
      'Clients report SSL errors',
      'cert-manager Certificate not Ready'
    ],
    estimatedResolutionMinutes: 10,
    affectedServices: ['Ingress ALB', 'cert-manager', 'Edge Gateway'],
    escalationPath: 'Page Security & Ingress Operations On-Call',
    authoritativeDocUrl: 'https://docs.enterprise-it.internal/runbooks/RB-009-tls',
    steps: [
      {
        id: 'rb-009-step-1',
        stepNumber: 1,
        title: 'Check Remote Certificate Validity Window',
        action: 'Verify notAfter expiration date directly against the target domain.',
        command: 'echo | openssl s_client -servername api.domain.internal -connect api.domain.internal:443 2>/dev/null | openssl x509 -noout -dates',
        expectedOutput: 'notAfter timestamp past or expiring within 72 hours.',
        risk: 'diagnostic'
      },
      {
        id: 'rb-009-step-2',
        stepNumber: 2,
        title: 'Inspect cert-manager Resource Status',
        action: 'Inspect Kubernetes cert-manager order and challenge objects for failing ACME validations.',
        command: 'kubectl get certificate,certificaterequest,order -n production',
        expectedOutput: 'Look for READY=False or OrderFailed reason.',
        risk: 'diagnostic'
      },
      {
        id: 'rb-009-step-3',
        stepNumber: 3,
        title: 'Force Renew cert-manager Certificate',
        action: 'Trigger immediate reconciliation and renewal order via cert-manager CLI.',
        command: 'cmctl renew <cert-name> -n production',
        expectedOutput: 'Certificate renewed successfully.',
        risk: 'safe_change'
      }
    ]
  },
  {
    id: 'RB-010',
    title: 'Bad Deployment Detection and Rollback',
    category: 'Application Runtime',
    level: 'L2',
    team: 'Software',
    autoResolvable: false,
    errorCodes: ['PostDeployErrorSpike', 'CanaryAnalysisFailed', 'CrashLoopBackOff after deploy', 'DeploymentRollback'],
    keywords: ['bad deployment rollback', 'postdeployerrorspike', 'canaryanalysisfailed', 'rollout undo', 'canary analysis failed'],
    severity: 'P2 - HIGH',
    summary: 'Spike in error rate or latency regression detected within 30 minutes of a new deployment release.',
    rootCause: 'Uncaught software bug, schema incompatibility, or missing environment variable in new deployment version.',
    symptoms: [
      'Error/latency regression within 30 min of a deploy',
      'Canary failing',
      'New crash patterns after release'
    ],
    estimatedResolutionMinutes: 10,
    affectedServices: ['CI/CD Pipeline', 'All Services'],
    escalationPath: 'Page Release Engineer & Application Tech Lead',
    authoritativeDocUrl: 'https://docs.enterprise-it.internal/runbooks/RB-010-deploy',
    steps: [
      {
        id: 'rb-010-step-1',
        stepNumber: 1,
        title: 'Review Recent Deployment Rollout History',
        action: 'Inspect recent deployment revisions and timestamp of the offending release.',
        command: 'kubectl rollout history deployment -n production',
        expectedOutput: 'List of recent revisions with change causes.',
        risk: 'diagnostic'
      },
      {
        id: 'rb-010-step-2',
        stepNumber: 2,
        title: 'Immediately Undo Rollout to Previous Revision',
        action: 'Execute rollback to previous stable deployment revision.',
        command: 'kubectl rollout undo deployment/<service-name> -n production',
        expectedOutput: 'deployment.apps/<service-name> rolled back',
        risk: 'safe_change'
      },
      {
        id: 'rb-010-step-3',
        stepNumber: 3,
        title: 'Verify Rollback Status & Health Probes',
        action: 'Monitor rollout progress until all replacement pods report Ready=True.',
        command: 'kubectl rollout status deployment/<service-name> -n production',
        expectedOutput: 'deployment successfully rolled out',
        risk: 'diagnostic'
      }
    ]
  },
  {
    id: 'RB-011',
    title: 'AWS EC2 Linux High CPU Utilization & Runaway Process Remediation',
    category: 'Cloud & Infrastructure',
    level: 'L1',
    team: 'Cloud Operations / SRE',
    autoResolvable: true,
    errorCodes: [
      'High-CPU-Utilization-Over-50',
      'HighCPUUtilization',
      'agent-lnx-01',
      'CloudWatch CPU Alert',
      'EC2 CPU Spike',
      'CPU-Over-50',
      'Threshold Crossed',
      'i-08fd130ed7f937022'
    ],
    keywords: [
      'cloudwatch alert',
      'high-cpu-utilization-over-50',
      'high cpu utilization',
      'cpu utilization over 50',
      'i-08fd130ed7f937022',
      'agent-lnx-01',
      'high cpu',
      'runaway process',
      'linux server cpu',
      'threshold crossed'
    ],
    severity: 'P1 - CRITICAL',
    summary: 'CloudWatch alarm triggered due to host CPU utilization exceeding 50% threshold on EC2 Linux instance i-08fd130ed7f937022.',
    rootCause: 'Runaway compute workload or runaway background process on the Linux EC2 server consuming excessive CPU capacity.',
    symptoms: [
      'CloudWatch Alarm: High-CPU-Utilization-Over-50 is in ALARM state',
      'Datapoint > 50% host CPU utilization on i-08fd130ed7f937022',
      'Host system load average elevated above nominal baseline'
    ],
    estimatedResolutionMinutes: 5,
    affectedServices: ['EC2 Host Infrastructure (agent-lnx-01)', 'Application Tier'],
    escalationPath: 'Autonomous L1 SRE Multi-Agent Remediation via AWS Systems Manager',
    authoritativeDocUrl: 'https://docs.enterprise-it.internal/runbooks/RB-011-ec2-cpu',
    steps: [
      {
        id: 'rb-011-step-1',
        stepNumber: 1,
        title: 'Diagnose Host CPU & Identify Runaway Process via AWS SSM',
        action: 'Query instance process table and identify the top consuming CPU process and PID.',
        command: 'ps -eo pid,ppid,%cpu,cmd --sort=-%cpu | head -n 6 && uptime',
        expectedOutput: 'Identified rogue process PID, command name, and CPU percentage.',
        risk: 'diagnostic'
      },
      {
        id: 'rb-011-step-2',
        stepNumber: 2,
        title: 'Request Human SRE Approval for Process Kill',
        action: 'Halt automated loop to require explicit human operator confirmation before terminating process.',
        command: 'requestKillApproval({ pid, instanceId: "i-08fd130ed7f937022" })',
        expectedOutput: 'Operator authorization granted.',
        risk: 'safe_change'
      },
      {
        id: 'rb-011-step-3',
        stepNumber: 3,
        title: 'Execute Authorized Process Termination via AWS SSM',
        action: 'Execute kill -9 on the approved PID to terminate the runaway process.',
        command: 'kill -9 <PID>',
        expectedOutput: 'Process terminated.',
        risk: 'destructive'
      },
      {
        id: 'rb-011-step-4',
        stepNumber: 4,
        title: 'Verify Host CPU Recovery and Normalization',
        action: 'Inspect system load and confirm CPU utilization has dropped below 10%.',
        command: 'uptime && ps -eo pid,%cpu,cmd --sort=-%cpu | head -n 4',
        expectedOutput: 'Host CPU normalized.',
        risk: 'diagnostic'
      },
      {
        id: 'rb-011-step-5',
        stepNumber: 5,
        title: 'Resolve Incident in ServiceNow & Dispatch Email Notification',
        action: 'Transition incident to State 6 (Resolved) with solution notes and publish resolution event via AWS SNS.',
        expectedOutput: 'ServiceNow incident resolved and SRE email notification dispatched.',
        risk: 'diagnostic'
      }
    ]
  }
];
