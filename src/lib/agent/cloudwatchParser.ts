export interface CloudWatchAlarmDimension {
  name: string;
  value: string;
}

export interface CloudWatchAlarmTrigger {
  MetricName: string;
  Namespace: string;
  Statistic?: string;
  Unit?: string;
  Period?: number;
  EvaluationPeriods?: number;
  ComparisonOperator?: string;
  Threshold: number;
  Dimensions?: CloudWatchAlarmDimension[];
}

export interface CloudWatchAlarmNotification {
  AlarmName: string;
  AlarmDescription?: string;
  AWSAccountId?: string;
  NewStateValue: 'ALARM' | 'OK' | 'INSUFFICIENT_DATA';
  NewStateReason: string;
  StateChangeTime?: string;
  Region?: string;
  Trigger: CloudWatchAlarmTrigger;
}

export interface TicketClassification {
  recordType: 'incident' | 'sctask';
  priority: '1' | '2' | '3' | '4';
  urgency: '1' | '2' | '3';
  impact: '1' | '2' | '3';
  category: string;
  shortDescription: string;
  targetHost: string;
}

/**
 * Extracts the primary compute target (e.g. InstanceId, ClusterName, ServiceName)
 */
export function extractTargetHost(dimensions?: CloudWatchAlarmDimension[]): string {
  if (!dimensions || dimensions.length === 0) return 'unknown-host';
  const instance = dimensions.find((d) => d.name.toLowerCase() === 'instanceid');
  if (instance) return instance.value;
  const pod = dimensions.find((d) => d.name.toLowerCase() === 'pod' || d.name.toLowerCase() === 'podname');
  if (pod) return pod.value;
  const service = dimensions.find((d) => d.name.toLowerCase() === 'servicename');
  if (service) return service.value;
  return dimensions[0].value;
}

/**
 * Parses and maps CloudWatch Alarm payload to enterprise ServiceNow ITSM severity & record type
 */
export function classifyAlarmSeverity(alarm: CloudWatchAlarmNotification): TicketClassification {
  const metric = (alarm.Trigger?.MetricName || '').toLowerCase();
  const threshold = alarm.Trigger?.Threshold ?? 50;
  const host = extractTargetHost(alarm.Trigger?.Dimensions);
  const isAlarmState = alarm.NewStateValue === 'ALARM';

  // High CPU or Memory metric
  if (metric.includes('cpu') || metric.includes('memory') || metric.includes('utilization')) {
    if (threshold >= 80) {
      return {
        recordType: 'incident',
        priority: '1', // P1 Critical Outage Risk
        urgency: '1',
        impact: '1',
        category: 'Cloud & Infrastructure',
        shortDescription: `[CRITICAL OUTAGE RISK] ${alarm.AlarmName} on ${host} (${threshold}% threshold exceeded)`,
        targetHost: host,
      };
    }

    return {
      recordType: 'incident',
      priority: '2', // P2 High Degradation
      urgency: '2',
      impact: '2',
      category: 'Cloud & Infrastructure',
      shortDescription: `[Agent Nivi Alert] ${alarm.AlarmName} on ${host} (Threshold > ${threshold}%)`,
      targetHost: host,
    };
  }

  // Latency, 5xx errors, or HTTP errors
  if (metric.includes('latency') || metric.includes('5xx') || metric.includes('error')) {
    return {
      recordType: 'incident',
      priority: '2',
      urgency: '2',
      impact: '2',
      category: 'Networking & Gateway',
      shortDescription: `[SLO DEGRADATION] Elevated ${metric} detected by ${alarm.AlarmName} on ${host}`,
      targetHost: host,
    };
  }

  // Non-critical or maintenance tasks
  return {
    recordType: 'sctask',
    priority: '3',
    urgency: '3',
    impact: '3',
    category: 'Cloud & Infrastructure',
    shortDescription: `[Automated Task] Operational review for ${alarm.AlarmName} on ${host}`,
    targetHost: host,
  };
}
