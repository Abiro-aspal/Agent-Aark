import fs from 'fs';
import path from 'path';
import { CloudWatchClient, SetAlarmStateCommand } from '@aws-sdk/client-cloudwatch';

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

async function triggerAlarm(cpuPercent = 78.5) {
  const region = process.env.AWS_REGION || 'eu-north-1';
  const alarmName = 'High-CPU-Utilization-Over-50';
  console.log(`Setting CloudWatch Alarm "${alarmName}" to ALARM state (${cpuPercent}% CPU)...`);

  const cw = new CloudWatchClient({
    region,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
    },
  });

  await cw.send(
    new SetAlarmStateCommand({
      AlarmName: alarmName,
      StateValue: 'ALARM',
      StateReason: `Manual test spike: CPUUtilization measured at ${cpuPercent}%, breaching 50.0% threshold.`,
    })
  );

  console.log(`✅ CloudWatch Alarm "${alarmName}" is now in [ALARM] state in your AWS Account!`);
}

const targetCpu = process.argv[2] ? parseFloat(process.argv[2]) : 78.5;
triggerAlarm(targetCpu).catch(console.error);
