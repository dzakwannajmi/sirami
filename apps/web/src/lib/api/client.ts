const apiUrl = process.env.NEXT_PUBLIC_API_URL;

if (!apiUrl) {
  throw new Error(
    "Missing NEXT_PUBLIC_API_URL environment variable. Set it in apps/web/.env.local, e.g. http://localhost:3001"
  );
}

export async function setPumpStatus(pumpOn: boolean): Promise<void> {
  const response = await fetch(`${apiUrl}/control/pump`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pump_on: pumpOn }),
  });

  if (!response.ok) {
    throw new Error(`Failed to update pump status (HTTP ${response.status})`);
  }
}
