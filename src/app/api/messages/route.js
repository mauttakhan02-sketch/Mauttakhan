import { NextResponse } from 'next/server';
import { listMessages, addMessage } from '../../../lib/store';

export async function GET() {
  const messages = await listMessages();
  return NextResponse.json({ messages });
}

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const { name, message } = body;

  if (!message || typeof message !== 'string' || !message.trim()) {
    return NextResponse.json({ error: 'Message is required.' }, { status: 400 });
  }

  const entry = await addMessage({
    name: typeof name === 'string' ? name.trim().slice(0, 100) : '',
    message: message.trim().slice(0, 1000),
  });

  return NextResponse.json({ message: entry }, { status: 201 });
}
