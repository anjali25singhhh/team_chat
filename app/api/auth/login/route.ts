import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"
    const response = await fetch(`${apiUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    })

    const contentType = response.headers.get("content-type")
    if (!contentType?.includes("application/json")) {
      console.error("[v0] Backend returned non-JSON response:", response.status, response.statusText)
      return NextResponse.json(
        { error: "Backend server error. Please check if the backend is running." },
        { status: 500 },
      )
    }

    const data = await response.json()

    if (!response.ok) {
      return NextResponse.json({ error: data.error || "Login failed" }, { status: response.status })
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error("[v0] Login error:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "An error occurred during login" },
      { status: 500 },
    )
  }
}
