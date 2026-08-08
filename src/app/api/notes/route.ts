import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET() {
  const notes = await db.note.findMany({ orderBy: { createdAt: 'desc' } })
  return NextResponse.json(notes)
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { title, content, priority, reminderDate, reminderTime, linkedType, linkedId, tags } = body
    if (!title || typeof title !== 'string' || title.trim().length === 0) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 })
    }
    const note = await db.note.create({
      data: { title: title.trim(), content: content || null, priority: priority || 'none', reminderDate: reminderDate ? new Date(reminderDate) : null, reminderTime: reminderTime || null, linkedType: linkedType || null, linkedId: linkedId || null, tags: tags || '' },
    })
    return NextResponse.json(note, { status: 201 })
  } catch (error) {
    console.error('Create note error:', error)
    return NextResponse.json({ error: 'Failed to create note' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json()
    const { id, title, content, priority, isCompleted, reminderDate, reminderTime, linkedType, linkedId, tags } = body
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    const existing = await db.note.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Note not found' }, { status: 404 })
    const data: Record<string, unknown> = {}
    if (title !== undefined) data.title = title.trim()
    if (content !== undefined) data.content = content || null
    if (priority !== undefined) data.priority = priority
    if (isCompleted !== undefined) data.isCompleted = isCompleted
    if (reminderDate !== undefined) data.reminderDate = reminderDate ? new Date(reminderDate) : null
    if (reminderTime !== undefined) data.reminderTime = reminderTime || null
    if (linkedType !== undefined) data.linkedType = linkedType || null
    if (linkedId !== undefined) data.linkedId = linkedId || null
    if (tags !== undefined) data.tags = tags
    const updated = await db.note.update({ where: { id }, data })
    return NextResponse.json(updated)
  } catch (error) {
    console.error('Update note error:', error)
    return NextResponse.json({ error: 'Failed to update note' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    await db.note.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete note error:', error)
    return NextResponse.json({ error: 'Failed to delete note' }, { status: 500 })
  }
}
