import { NextResponse } from "next/server";
import { z } from "zod";

const genericMessage = "If this address can sign in, we sent you an email.";
const requestSchema = z.object({ email: z.string().email() });

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = requestSchema.safeParse(body);

  // The response is deliberately identical for known, unknown, and malformed addresses. Token
  // creation and delivery land in S1-06; until then this endpoint must not reveal account state.
  void parsed;

  return NextResponse.json({ message: genericMessage }, { status: 202 });
}
