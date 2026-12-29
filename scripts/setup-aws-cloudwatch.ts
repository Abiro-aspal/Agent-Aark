import fs from 'fs';
import path from 'path';
import {
  CloudWatchClient,
  PutMetricAlarmCommand,
  DescribeAlarmsCommand,
  ComparisonOperator,
  Statistic,
} from '@aws-sdk/client-cloudwatch';
import { SNSClient, CreateTopicCommand, ListTopicsCommand } from '@aws-sdk/client-sns';

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx > 0) {
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

loadEnvLocal();

async function setupAWS() {
  console.log('====================================================');
  console.log('⚡ AWS CLOUDWATCH & SNS PROVISIONER');
  console.log('====================================================\n');

  const region = process.env.AWS_REGION || 'eu-north-1';
  const credentials = {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
  };

  const sns = new SNSClient({ region, credentials });
  const cw = new CloudWatchClient({ region, credentials });

  // 1. Create or Find SNS Topic
  console.log('1. Setting up Amazon SNS Topic: "agent-nivi-incident-alerts"...');
  const topicRes = await sns.send(
    new CreateTopicCommand({
      Name: 'agent-nivi-incident-alerts',
    })
  );
  const topicArn = topicRes.TopicArn;
  console.log(`✅ SNS Topic Ready! ARN: ${topicArn}\n`);

  // 2. Create CloudWatch Metric Alarm
  const alarmName = 'High-CPU-Utilization-Over-50';
  console.log(`2. Setting up CloudWatch Alarm: "${alarmName}" (Threshold: >50% CPU)...`);

  await cw.send(
    new PutMetricAlarmCommand({
      AlarmName: alarmName,
      AlarmDescription: 'Triggers when CPU Utilization exceeds 50% for enterprise SRE automated triage',
      ActionsEnabled: true,
      AlarmActions: topicArn ? [topicArn] : [],
      MetricName: 'CPUUtilization',
      Namespace: 'AWS/EC2',
      Statistic: Statistic.Average,
      Dimensions: [
        {
          Name: 'InstanceId',
          Value: 'i-0a89b7cf91prod',
        },
      ],
      Period: 60, // 1 minute
      EvaluationPeriods: 1,
      Threshold: 50.0,
      ComparisonOperator: ComparisonOperator.GreaterThanThreshold,
    })
  );

  console.log(`✅ CloudWatch Metric Alarm Created & Linked to SNS Topic!\n`);

  // 3. Verify in AWS
  console.log('3. Verifying Alarm in AWS CloudWatch...');
  const alarmStatus = await cw.send(
    new DescribeAlarmsCommand({
      AlarmNames: [alarmName],
    })
  );

  const alarm = alarmStatus.MetricAlarms?.[0];
  if (alarm) {
    console.log(`- Alarm Name:   ${alarm.AlarmName}`);
    console.log(`- State:        ${alarm.StateValue}`);
    console.log(`- Metric:       ${alarm.Namespace} / ${alarm.MetricName} (> ${alarm.Threshold}%)`);
    console.log(`- Actions ARN:  ${alarm.AlarmActions?.join(', ')}`);
  }

  console.log('\n====================================================');
  console.log('🎉 AWS INFRASTRUCTURE READY FOR AUTOMATION & TESTING');
  console.log('====================================================\n');
}

setupAWS().catch((err) => {
  console.error('❌ Setup failed:', err);
  process.exit(1);
});
