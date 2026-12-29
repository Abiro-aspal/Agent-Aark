# Agent AARK Production Deployment Runbook

## Overview
This runbook provides step-by-step procedures for deploying Agent AARK to production Kubernetes clusters with proper observability, security, and rollback capabilities.

---

## Table of Contents
1. [Pre-Deployment Checklist](#pre-deployment-checklist)
2. [Environment Setup](#environment-setup)
3. [Secrets Management](#secrets-management)
4. [Build & Push Docker Image](#build--push-docker-image)
5. [Kubernetes Deployment](#kubernetes-deployment)
6. [Post-Deployment Verification](#post-deployment-verification)
7. [Monitoring & Alerting](#monitoring--alerting)
8. [Rollback Procedures](#rollback-procedures)

---

## Pre-Deployment Checklist

### Code & Config Review
- [ ] All environment variables defined in `.env.example` (no secrets)
- [ ] No exposed credentials in source code (run: `npm audit`, `snyk test`)
- [ ] Security scanning passed (Trivy, SonarQube)
- [ ] Unit tests pass: `npm test`
- [ ] TypeScript compilation clean: `npx tsc --noEmit`
- [ ] Docker image builds locally: `docker build -t agent-aark:latest .`

### Infrastructure Readiness
- [ ] Kubernetes cluster is up (1.24+): `kubectl cluster-info`
- [ ] Namespace exists: `kubectl get ns agent-aark`
- [ ] ECR registry configured: `aws ecr describe-repositories --repository-names agent-aark`
- [ ] Database (Supabase) is accessible and migrations applied
- [ ] ServiceNow instance configured with webhook
- [ ] NVIDIA API key is valid and rate-limited quotas set
- [ ] AWS IAM roles configured with least privilege

### Credentials Rotated
- [ ] ✅ **CRITICAL**: Old NVIDIA API key deleted from https://build.nvidia.com
- [ ] ✅ **CRITICAL**: AWS access keys rotated (if using IAM user)
- [ ] ✅ **CRITICAL**: ServiceNow password changed
- [ ] ✅ **CRITICAL**: New SESSION_SECRET, INTERNAL_API_TOKEN, SERVICENOW_WEBHOOK_SECRET generated

---

## Environment Setup

### 1. Prepare Kubernetes Namespace

```bash
# Create namespace if not exists
kubectl create namespace agent-aark --dry-run=client -o yaml | kubectl apply -f -

# Verify namespace
kubectl get namespace agent-aark
```

### 2. Create ConfigMap with Non-Sensitive Configuration

```bash
kubectl create configmap agent-aark-config \
  --from-literal=NODE_ENV=production \
  --from-literal=LOG_LEVEL=info \
  --from-literal=PORT=3000 \
  --from-literal=ENABLE_STREAMING=true \
  --from-literal=AGENT_MODE=true \
  --from-literal=PROMETHEUS_PORT=9090 \
  --from-literal=ENABLE_SEMANTIC_CACHE=true \
  --from-literal=CACHE_TTL_MINUTES=60 \
  --from-literal=ENABLE_CIRCUIT_BREAKER=true \
  --from-literal=CIRCUIT_BREAKER_FAILURE_THRESHOLD=5 \
  -n agent-aark \
  --dry-run=client -o yaml | kubectl apply -f -
```

---

## Secrets Management

### ⚠️ CRITICAL: Credential Rotation (Manual Action Required)

**DO NOT PROCEED** without completing these steps:

#### Step 1: Rotate NVIDIA API Key
1. Go to https://build.nvidia.com/admin/keys
2. Delete the old key (the one exposed in `.env`)
3. Generate a new key
4. Note the new key

#### Step 2: Rotate AWS Access Keys (if using IAM user)
1. Login to AWS Console → IAM → Users
2. Select the user running Agent AARK
3. Delete old access keys
4. Create new access key pair
5. Store securely

#### Step 3: Generate New Application Secrets

```bash
# Generate cryptographically-secure secrets
INTERNAL_API_TOKEN=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
SESSION_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
SERVICENOW_WEBHOOK_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")

echo "INTERNAL_API_TOKEN=$INTERNAL_API_TOKEN"
echo "SESSION_SECRET=$SESSION_SECRET"
echo "SERVICENOW_WEBHOOK_SECRET=$SERVICENOW_WEBHOOK_SECRET"
```

#### Step 4: Create Kubernetes Secrets (Option A: AWS Secrets Manager)

```bash
aws secretsmanager create-secret \
  --name agent-aark-prod-secrets \
  --region us-east-1 \
  --secret-string '{
    "NVIDIA_API_KEY": "nvapi-...",
    "SUPABASE_SERVICE_ROLE_KEY": "eyJ...",
    "SERVICENOW_PASSWORD": "...",
    "SERVICENOW_OAUTH_CLIENT_SECRET": "...",
    "INTERNAL_API_TOKEN": "'$INTERNAL_API_TOKEN'",
    "SESSION_SECRET": "'$SESSION_SECRET'",
    "SERVICENOW_WEBHOOK_SECRET": "'$SERVICENOW_WEBHOOK_SECRET'",
    "AWS_ACCESS_KEY_ID": "AKIA...",
    "AWS_SECRET_ACCESS_KEY": "..."
  }'
```

#### Step 5: Create Kubernetes Secrets (Option B: Direct kubectl)

```bash
kubectl create secret generic agent-aark-secrets \
  --from-literal=NVIDIA_API_KEY="nvapi-..." \
  --from-literal=SUPABASE_SERVICE_ROLE_KEY="eyJ..." \
  --from-literal=SERVICENOW_PASSWORD="..." \
  --from-literal=SERVICENOW_OAUTH_CLIENT_SECRET="..." \
  --from-literal=INTERNAL_API_TOKEN="$INTERNAL_API_TOKEN" \
  --from-literal=SESSION_SECRET="$SESSION_SECRET" \
  --from-literal=SERVICENOW_WEBHOOK_SECRET="$SERVICENOW_WEBHOOK_SECRET" \
  --from-literal=AWS_ACCESS_KEY_ID="AKIA..." \
  --from-literal=AWS_SECRET_ACCESS_KEY="..." \
  -n agent-aark \
  --dry-run=client -o yaml | kubectl apply -f -

# Verify secret (shows only key names, not values)
kubectl get secret agent-aark-secrets -n agent-aark -o yaml
```

---

## Build & Push Docker Image

### 1. Build Docker Image Locally

```bash
# Build with tag matching ECR registry
docker build \
  -t 123456789.dkr.ecr.us-east-1.amazonaws.com/agent-aark:latest \
  -t 123456789.dkr.ecr.us-east-1.amazonaws.com/agent-aark:v1.0.0 \
  -f Dockerfile .

# Verify image
docker images | grep agent-aark
```

### 2. Authenticate with AWS ECR

```bash
# Login to ECR (valid for 12 hours)
aws ecr get-login-password --region us-east-1 | \
  docker login --username AWS --password-stdin 123456789.dkr.ecr.us-east-1.amazonaws.com

# Or using aws-vault (if configured)
aws-vault exec prod -- aws ecr get-login-password --region us-east-1 | \
  docker login --username AWS --password-stdin 123456789.dkr.ecr.us-east-1.amazonaws.com
```

### 3. Push Image to ECR

```bash
docker push 123456789.dkr.ecr.us-east-1.amazonaws.com/agent-aark:latest
docker push 123456789.dkr.ecr.us-east-1.amazonaws.com/agent-aark:v1.0.0

# Verify push
aws ecr describe-images \
  --repository-name agent-aark \
  --region us-east-1
```

### 4. Scan Image for Vulnerabilities (Trivy)

```bash
# Scan locally before push
trivy image 123456789.dkr.ecr.us-east-1.amazonaws.com/agent-aark:latest

# Or enable ECR image scanning
aws ecr start-image-scan \
  --repository-name agent-aark \
  --image-id imageTag=latest \
  --region us-east-1
```

---

## Kubernetes Deployment

### 1. Update k8s-deployment.yaml

Update the image tag in `k8s-deployment.yaml`:

```yaml
spec:
  template:
    spec:
      containers:
      - name: agent-aark
        image: 123456789.dkr.ecr.us-east-1.amazonaws.com/agent-aark:v1.0.0  # Update tag
```

### 2. Apply Manifests

```bash
# First apply ConfigMap and Secrets
kubectl apply -f k8s-deployment.yaml -n agent-aark

# Verify resources created
kubectl get configmap -n agent-aark
kubectl get secret -n agent-aark
kubectl get deployment -n agent-aark
kubectl get service -n agent-aark
kubectl get hpa -n agent-aark
```

### 3. Monitor Rollout

```bash
# Watch pod creation
kubectl rollout status deployment/agent-aark -n agent-aark --timeout=5m

# Check pod status
kubectl get pods -n agent-aark -w

# View pod logs
kubectl logs -n agent-aark -l app=agent-aark --tail=100 -f

# Describe pod for errors
kubectl describe pod <pod-name> -n agent-aark
```

### 4. Wait for Readiness Probes

Kubernetes will wait for readiness probes to pass before accepting traffic:
- Startup probe: Check GET /api/health (30s timeout)
- Readiness probe: Check GET /api/health (10s timeout, 3 consecutive passes)
- Liveness probe: Check GET /api/health (10s timeout, restart if fails 3x)

```bash
# View probe status
kubectl get pods -n agent-aark -o jsonpath='{.items[*].status.containerStatuses[*].readinessProbes}'
```

---

## Post-Deployment Verification

### 1. Service Health Checks

```bash
# Get service endpoint
kubectl get svc agent-aark -n agent-aark -o jsonpath='{.status.loadBalancer.ingress[0].hostname}'

# Test health check
curl -H "Authorization: Bearer $INTERNAL_API_TOKEN" \
  http://agent-aark.agent-aark.svc.cluster.local:3000/api/health

# Test metrics
curl http://agent-aark.agent-aark.svc.cluster.local:3000/api/metrics
```

### 2. Pod Resource Usage

```bash
# Check CPU/memory allocation vs actual usage
kubectl top pods -n agent-aark

# If metrics unavailable, install metrics-server
kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/latest/download/components.yaml
```

### 3. Verify Secrets Mounted

```bash
# Exec into pod and verify env vars
kubectl exec -it <pod-name> -n agent-aark -- env | grep -E '(NVIDIA|SUPABASE|SERVICENOW)'
```

### 4. Test Triage Endpoint (Smoke Test)

```bash
# Get pod name
POD=$(kubectl get pods -n agent-aark -l app=agent-aark -o jsonpath='{.items[0].metadata.name}')

# Port forward
kubectl port-forward $POD 3000:3000 -n agent-aark &

# Test triage API
curl -X POST http://localhost:3000/api/triage \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $INTERNAL_API_TOKEN" \
  -d '{
    "input": "Database connection timeout on prod-db-01, error: timeout after 30s",
    "source": "cloudwatch"
  }'
```

### 5. View Application Logs

```bash
# View logs from all pods
kubectl logs -n agent-aark -l app=agent-aark --all-containers=true --tail=200 -f

# Filter by severity
kubectl logs -n agent-aark -l app=agent-aark | grep -E '"level":"error"' | head -20
```

---

## Monitoring & Alerting

### 1. Prometheus Scrape Configuration

Add to Prometheus `prometheus.yml`:

```yaml
scrape_configs:
  - job_name: 'agent-aark'
    kubernetes_sd_configs:
      - role: pod
        namespaces:
          names:
            - agent-aark
    relabel_configs:
      - source_labels: [__meta_kubernetes_pod_container_port_name]
        action: keep
        regex: metrics
      - source_labels: [__meta_kubernetes_pod_name]
        action: replace
        target_label: pod
      - source_labels: [__meta_kubernetes_namespace]
        action: replace
        target_label: namespace
```

### 2. Grafana Dashboard

Import `monitoring/grafana-agent-aark-dashboard.json`:

```bash
# Get Grafana admin password
kubectl get secret -n monitoring grafana -o jsonpath='{.data.admin-password}' | base64 -d

# Port forward to Grafana
kubectl port-forward -n monitoring svc/grafana 3001:80

# Open http://localhost:3001 and import dashboard JSON
```

### 3. Critical Alerts (Prometheus AlertManager)

Configure alerts for:
- **Pod restarts**: `rate(increase(kube_pod_container_status_restarts_total[15m])) > 0`
- **Error rate high**: `rate(http_requests_total{status=~"5.."}[5m]) > 0.05`
- **Health check failing**: `health_status != 1`
- **Circuit breaker open**: `circuit_breaker_state{state="OPEN"} > 0`
- **API latency high**: `histogram_quantile(0.99, http_request_duration_seconds_bucket) > 2`

See `monitoring/alert-rules.yaml` for complete ruleset.

### 4. OpenTelemetry Tracing

View traces in Jaeger:

```bash
kubectl port-forward -n observability svc/jaeger-query 16686:16686
# Open http://localhost:16686
# Search for service: agent-aark
```

---

## Rollback Procedures

### Scenario 1: Pod Crash Loop

```bash
# Check pod status
kubectl get pods -n agent-aark

# Check pod logs
kubectl logs <pod-name> -n agent-aark --previous

# Roll back deployment
kubectl rollout undo deployment/agent-aark -n agent-aark

# Verify rollback
kubectl rollout status deployment/agent-aark -n agent-aark
```

### Scenario 2: Bad Configuration (OOMKilled, CrashLoopBackOff)

```bash
# Scale down to 0 to stop crash loop
kubectl scale deployment agent-aark --replicas=0 -n agent-aark

# Fix ConfigMap or Secret
kubectl edit configmap agent-aark-config -n agent-aark
kubectl edit secret agent-aark-secrets -n agent-aark

# Redeploy with fix
kubectl apply -f k8s-deployment.yaml -n agent-aark

# Scale back up
kubectl scale deployment agent-aark --replicas=3 -n agent-aark
```

### Scenario 3: High Error Rate (5xx responses)

```bash
# Check logs for error pattern
kubectl logs -n agent-aark -l app=agent-aark | grep "error\|Error\|ERROR" | tail -50

# Possible causes:
# 1. External service down (Supabase, NVIDIA, ServiceNow) → wait and monitor
# 2. Secret not rotated → re-create secret with new credentials
# 3. Circuit breaker open → wait for recovery (default 60s)
# 4. Memory leak → restart pods manually

# Force restart pods
kubectl delete pods -l app=agent-aark -n agent-aark

# Monitor recovery
kubectl logs -n agent-aark -l app=agent-aark -f
```

### Scenario 4: Complete Rollback to Previous Version

```bash
# View rollout history
kubectl rollout history deployment/agent-aark -n agent-aark

# Rollback to previous revision
kubectl rollout undo deployment/agent-aark -n agent-aark --to-revision=1

# Verify
kubectl rollout status deployment/agent-aark -n agent-aark
```

---

## Scaling & Capacity Planning

### Manual Scaling

```bash
# Scale to 5 replicas
kubectl scale deployment agent-aark --replicas=5 -n agent-aark

# Verify
kubectl get pods -n agent-aark | wc -l
```

### Auto-Scaling Status

```bash
# Check HPA status
kubectl get hpa -n agent-aark

# View HPA metrics
kubectl describe hpa agent-aark -n agent-aark

# Watch scaling events
kubectl get hpa -n agent-aark -w
```

---

## Post-Deployment Checklist

- [ ] All pods are running and ready
- [ ] Health checks passing
- [ ] Metrics being scraped by Prometheus
- [ ] Logs visible in centralized logging (CloudWatch/ELK)
- [ ] Smoke test passed (test triage endpoint)
- [ ] Alerting rules enabled and firing correctly
- [ ] PagerDuty/Slack notification configured
- [ ] Runbook URL documented in alert
- [ ] Database backups configured
- [ ] Disaster recovery tested

---

## Troubleshooting

### Pod stuck in Pending

```bash
kubectl describe pod <pod-name> -n agent-aark
# Check: Node resources, PVC binding, image pull errors
```

### ImagePullBackOff

```bash
# Verify ECR credentials
kubectl get secret regcred -n agent-aark -o yaml

# Test image pull
docker pull 123456789.dkr.ecr.us-east-1.amazonaws.com/agent-aark:latest
```

### Connection timeout to Supabase/NVIDIA

```bash
# Check network policy
kubectl get networkpolicies -n agent-aark

# Test connectivity from pod
kubectl exec <pod-name> -n agent-aark -- curl -v https://api.supabase.co/health
```

### Out of Memory (OOMKilled)

```bash
# Check memory requests/limits
kubectl get pods -n agent-aark -o json | jq '.items[].spec.containers[].resources'

# View memory usage
kubectl top pods -n agent-aark

# Increase limits if needed
kubectl set resources deployment agent-aark --limits=memory=2Gi -n agent-aark
```

---

## Support & Escalation

For issues not covered in this runbook:

1. Check application logs: `kubectl logs -n agent-aark -l app=agent-aark -f`
2. Check Kubernetes events: `kubectl get events -n agent-aark --sort-by='.lastTimestamp'`
3. Check metrics/alerts in Prometheus/Grafana
4. Review Jaeger traces for request failures
5. Escalate to SRE oncall with:
   - Pod logs
   - Recent metrics (CPU, memory, error rate)
   - Deployment/rollout history
   - Recent changes to config/secrets

---

**Last Updated**: 2025-01-15
**Owner**: SRE Team
**On-Call Runbook**: [Link to PagerDuty]
