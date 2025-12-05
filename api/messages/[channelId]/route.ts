import { type NextRequest, NextResponse } from "next/server"

function getAuthToken(request: NextRequest) {
  const authHeader = request.headers.get("authorization")
  return authHeader?.replace("Bearer ", "")
}

export async function GET(request: NextRequest, { params }: { params: { channelId: string } }) {
  try {
    const token = getAuthToken(request)
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const page = searchParams.get("page") || "1"
    const limit = searchParams.get("limit") || "20"

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"
    const response = await fetch(`${apiUrl}/messages/${params.channelId}?page=${page}&limit=${limit}`, {
      headers: { Authorization: `Bearer ${token}` },
    })

    if (!response.ok) {
      return NextResponse.json({ error: "Failed to fetch messages" }, { status: response.status })
    }

    const data = await response.json()
    return NextResponse.json(data)
  } catch (error) {
    console.error("Get messages error:", error)
    return NextResponse.json({ error: "An error occurred" }, { status: 500 })
  }
}
