import { SSMClient, SendCommandCommand, GetCommandInvocationCommand, DescribeInstanceInformationCommand } from '@aws-sdk/client-ssm';

async function testSSM() {
  const region = process.env.AWS_REGION || 'eu-north-1';
  const instanceId = process.env.TARGET_SERVER_INSTANCE_ID || 'i-08fd130ed7f937022';

  console.log(`Testing AWS SSM connection to instance ${instanceId} in region ${region}...`);

  const ssm = new SSMClient({ region });

  try {
    // 1. Check if the instance is registered in SSM and online
    try {
      console.log('Checking SSM managed instances status...');
      const infoCmd = new DescribeInstanceInformationCommand({
        Filters: [{ Key: 'InstanceIds', Values: [instanceId] }],
      });
      const infoRes = await ssm.send(infoCmd);

      const instances = infoRes.InstanceInformationList || [];
      if (instances.length === 0) {
        console.warn(`\n⚠️ Instance ${instanceId} is not showing up in SSM Managed Instances yet.`);
      } else {
        const inst = instances[0];
        console.log(`✅ Instance found in SSM! Ping status: ${inst.PingStatus}, Platform: ${inst.PlatformName} ${inst.PlatformVersion}`);
      }
    } catch (infoErr: any) {
      console.warn(`(DescribeInstanceInformation check skipped/denied: ${infoErr.message})`);
    }

    // 2. Try sending a lightweight command (uptime & top cpu)
    console.log('\nSending test shell command (uptime & top cpu processes)...');
    const sendCmd = new SendCommandCommand({
      InstanceIds: [instanceId],
      DocumentName: 'AWS-RunShellScript',
      Parameters: {
        commands: [
          'echo "=== HOSTNAME & UPTIME ==="',
          'hostname',
          'uptime',
          'echo "=== TOP CPU PROCESSES ==="',
          'ps -eo pid,ppid,cmd,%cpu --sort=-%cpu | head -n 6'
        ],
      },
    });

    const sendRes = await ssm.send(sendCmd);
    const commandId = sendRes.Command?.CommandId;
    console.log(`Command sent! Command ID: ${commandId}`);

    if (!commandId) {
      throw new Error('No command ID returned from SSM SendCommand');
    }

    // Poll for invocation output
    console.log('Waiting for command execution on the Linux instance...');
    let output = '';
    let status = 'Pending';
    for (let i = 0; i < 15; i++) {
      await new Promise((r) => setTimeout(r, 2000));
      try {
        const getCmd = new GetCommandInvocationCommand({
          CommandId: commandId,
          InstanceId: instanceId,
        });
        const getRes = await ssm.send(getCmd);
        status = getRes.Status || 'Unknown';
        if (status === 'Success' || status === 'Failed') {
          output = getRes.StandardOutputContent || getRes.StandardErrorContent || '';
          break;
        }
      } catch (err: any) {
        // Invocation may not be immediately ready
      }
    }

    console.log(`\nExecution Status: ${status}`);
    console.log('Output from Linux server:\n----------------------------------------');
    console.log(output || '(No output or still executing)');
    console.log('----------------------------------------');

    if (status === 'Success') {
      console.log('\n🎉 SUCCESS: AGENT AARK can execute commands on your EC2 Linux server via IAM!');
    }
  } catch (err: any) {
    console.error('SSM Test Error:', err.message || err);
  }
}

testSSM();

