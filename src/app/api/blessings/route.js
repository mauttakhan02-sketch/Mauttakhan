import { NextResponse } from 'next/server';
import { listBlessings, addBlessing } from '../../../lib/store';

export async function GET() {
  const blessings = await listBlessings();
  return NextResponse.json({ blessings });
}

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const { name, text } = body;

  if (!text || typeof text !== 'string' || !text.trim()) {
    return NextResponse.json({ error: 'Blessing text is required.' }, { status: 400 });
  }

  const entry = await addBlessing({
    name: typeof name === 'string' ? name.trim().slice(0, 100) : '',
    text: text.trim().slice(0, 1000),
  });

  return NextResponse.json({ blessing: entry }, { status: 201 });
}
