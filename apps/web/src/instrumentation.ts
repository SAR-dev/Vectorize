export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") {
    return;
  }

  if (process.env.MOCK_MODE !== "1" && process.env.MOCK_MODE !== "true") {
    return;
  }

  const { initMockDatabase } = await import("./server/mock-db");
  await initMockDatabase();
}
