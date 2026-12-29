---
doc_id: INDEX-ALERTS
doc_type: index
title: "Alert to Runbook Mapping"
---
# Alert to Runbook Mapping

Used by SOP-001 step 2. Match the alert name, load the runbook, then follow its SOPs.

| Alert | Runbook | Default severity |
|---|---|---|
| APIHighP99Latency | RB-001 | SEV2 |
| CheckoutLatencySLOBurn | RB-001 | SEV2 |
| Http5xxRateHigh | RB-002 | SEV1 |
| CheckoutErrorRatioHigh | RB-002 | SEV1 |
| KubePodCrashLooping | RB-003 | SEV2 |
| ContainerOOMKilled | RB-003 | SEV2 |
| PostgresConnectionsHigh | RB-004 | SEV1 |
| PgBouncerWaitingClients | RB-004 | SEV1 |
| RedisMemoryHigh | RB-005 | SEV2 |
| RedisEvictionsHigh | RB-005 | SEV2 |
| KafkaConsumerLagHigh | RB-006 | SEV2 |
| KafkaConsumerStalled | RB-006 | SEV2 |
| KubeNodeNotReady | RB-007 | SEV2 |
| NodeMemoryPressure | RB-007 | SEV2 |
| NodeCPUSaturation | RB-007 | SEV2 |
| DiskUsageHigh | RB-008 | SEV2 |
| PredictDiskFull4h | RB-008 | SEV2 |
| CertExpiringSoon | RB-009 | SEV1 |
| TLSHandshakeErrors | RB-009 | SEV1 |
| PostDeployErrorSpike | RB-010 | SEV2 |
| CanaryAnalysisFailed | RB-010 | SEV2 |
