import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET() {
  const categories = await db.category.findMany({ orderBy: { name: 'asc' } })
  return NextResponse.json(categories)
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { name, type, icon, color } = body
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return NextResponse.json({ error: 'Category name is required' }, { status: 400 })
    }
    if (!type || !['income', 'expense'].includes(type)) {
      return NextResponse.json({ error: 'Type must be income or expense' }, { status: 400 })
    }
    const category = await db.category.create({
      data: { name: name.trim(), type, icon: typeof icon === 'string' && icon.trim() ? icon.trim() : 'tag', color: typeof color === 'string' && color.trim() ? color.trim() : '#10b981' },
    })
    return NextResponse.json(category, { status: 201 })
  } catch (error) {
    console.error('Create category error:', error)
    return NextResponse.json({ error: 'Failed to create category' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json()
    const { id, name, color, icon } = body
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    const existing = await db.category.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Category not found' }, { status: 404 })
    const data: Record<string, unknown> = {}
    if (name !== undefined && typeof name === 'string' && name.trim()) data.name = name.trim()
    if (color !== undefined && typeof color === 'string' && color.trim()) data.color = color.trim()
    if (icon !== undefined && typeof icon === 'string' && icon.trim()) data.icon = icon.trim()
    const updated = await db.category.update({ where: { id }, data })
    return NextResponse.json(updated)
  } catch (error) {
    console.error('Update category error:', error)
    return NextResponse.json({ error: 'Failed to update category' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    const txCount = await db.transaction.count({ where: { categoryId: id } })
    if (txCount > 0) {
      return NextResponse.json({ error: 'Cannot delete: has linked transactions' }, { status: 400 })
    }
    await db.category.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete category error:', error)
    return NextResponse.json({ error: 'Failed to delete category' }, { status: 500 })
  }
}
