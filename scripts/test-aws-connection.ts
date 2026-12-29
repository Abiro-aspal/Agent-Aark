import fs from 'fs';
import path from 'path';
import { CloudWatchClient, DescribeAlarmsCommand } from '@aws-sdk/client-cloudwatch';
import { SNSClient, ListTopicsCommand } from '@aws-sdk/client-sns';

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

async function main() {
  console.log('Testing AWS Credentials...');
  const region = process.env.AWS_REGION || 'eu-north-1';
  console.log(`Region configured: ${region}`);
  console.log(`Access Key ID present: ${!!process.env.AWS_ACCESS_KEY_ID}`);
  console.log(`Secret Access Key present: ${!!process.env.AWS_SECRET_ACCESS_KEY}`);

  try {
    const cw = new CloudWatchClient({
      region,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
      },
    });

    const cwRes = await cw.send(new DescribeAlarmsCommand({ MaxRecords: 1 }));
    console.log('✅ CloudWatch connection successful! Alarms count:', cwRes.MetricAlarms?.length ?? 0);

    const sns = new SNSClient({
      region,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
      },
    });

    const snsRes = await sns.send(new ListTopicsCommand({}));
    console.log('✅ SNS connection successful! Topics count:', snsRes.Topics?.length ?? 0);

    console.log('\n🚀 AWS Integration Verified Successfully!');
  } catch (err: any) {
    console.error('❌ AWS Connection Error:', err.message);
    process.exit(1);
  }
}

main();
