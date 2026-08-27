import { NextResponse } from 'next/server';
import { listRsvps, addRsvp, deleteRsvp, clearRsvps } from '../../../lib/store';
import { isAdminRequest } from '../../../lib/adminAuth';

// GET is admin-only: this is the data every guest's RSVP feeds into, so it
// must not be publicly readable.
export async function GET(request) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const rsvps = await listRsvps();
  return NextResponse.json({ rsvps });
}

// POST is public: any guest can submit their own RSVP.
export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const { name, guests, attending, message } = body;

  if (!name || typeof name !== 'string' || !name.trim()) {
    return NextResponse.json({ error: 'Name is required.' }, { status: 400 });
  }
  const guestCount = Number(guests);
  // Enforced server-side (the original only had an unenforced HTML `max`
  // attribute, so someone could submit e.g. 999 guests).
  if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 10) {
    return NextResponse.json(
      { error: 'Number of guests must be between 1 and 10.' },
      { status: 400 }
    );
  }
  if (attending !== 'yes' && attending !== 'no') {
    return NextResponse.json({ error: 'Please indicate whether you are attending.' }, { status: 400 });
  }

  const entry = await addRsvp({
    name: name.trim().slice(0, 200),
    guests: guestCount,
    attending,
    message: typeof message === 'string' ? message.trim().slice(0, 1000) : '',
  });

  return NextResponse.json({ rsvp: entry }, { status: 201 });
}

// DELETE is admin-only: delete a single response (?id=...) or all of them
// (?all=true).
export async function DELETE(request) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  const all = searchParams.get('all');

  if (all === 'true') {
    await clearRsvps();
    return NextResponse.json({ ok: true });
  }
  if (!id) {
    return NextResponse.json({ error: 'id is required' }, { status: 400 });
  }
  await deleteRsvp(id);
  return NextResponse.json({ ok: true });
}
