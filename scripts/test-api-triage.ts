async function testApiTriage() {
  const payload = {
    input: "Create an incident",
    stream: false,
  };

  try {
    const res = await fetch("http://localhost:3000/api/triage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    console.log("Status Code:", res.status);
    const data = await res.json();
    console.log("Response Body:", JSON.stringify(data, null, 2));
  } catch (err) {
    console.error("Fetch error:", err);
  }
}

testApiTriage();
