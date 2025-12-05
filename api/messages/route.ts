import { type NextRequest, NextResponse } from "next/server"

function getAuthToken(request: NextRequest) {
  const authHeader = request.headers.get("authorization")
  return authHeader?.replace("Bearer ", "")
}

export async function POST(request: NextRequest) {
  try {
    const token = getAuthToken(request)
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { channelId, text } = await request.json()

    if (!channelId || !text) {
      return NextResponse.json({ error: "Channel ID and message text are required" }, { status: 400 })
    }

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"
    const response = await fetch(`${apiUrl}/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ channelId, text }),
    })

    if (!response.ok) {
      const error = await response.json()
      return NextResponse.json({ error: error.message || "Failed to send message" }, { status: response.status })
    }

    const data = await response.json()
    return NextResponse.json(data)
  } catch (error) {
    console.error("Send message error:", error)
    return NextResponse.json({ error: "An error occurred" }, { status: 500 })
  }
}
