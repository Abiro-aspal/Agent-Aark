async function testModel() {
  const key = process.env.NVIDIA_API_KEY;
  if (!key) {
    console.error('NVIDIA_API_KEY not found');
    process.exit(1);
  }

  for (const inputType of ['query', 'passage']) {
    try {
      const res = await fetch('https://integrate.api.nvidia.com/v1/embeddings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model: 'nvidia/nemotron-3-embed-1b',
          input: [`Test input text for ${inputType}`],
          input_type: inputType,
        }),
      });

      console.log(`inputType: "${inputType}" -> HTTP ${res.status}`);
      if (res.ok) {
        const data = await res.json();
        const dim = data.data?.[0]?.embedding?.length;
        console.log(`  Vector dimension: ${dim}`);
      } else {
        const err = await res.text();
        console.log(`  Error: ${err.slice(0, 200)}`);
      }
    } catch (e: any) {
      console.error(`  Fetch error: ${e.message}`);
    }
  }
}

testModel();
