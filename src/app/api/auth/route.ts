import { NextRequest, NextResponse } from "next/server";
import { verifyPassword, getExpectedSessionHash, setSessionCookie, clearSessionCookie } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { password } = body;

  if (!verifyPassword(password)) {
    return NextResponse.json({ error: "Invalid password" }, { status: 401 });
  }

  const sessionValue = getExpectedSessionHash();
  await setSessionCookie(sessionValue);

  return NextResponse.json({ success: true });
}

export async function DELETE() {
  await clearSessionCookie();
  return NextResponse.json({ success: true });
}
