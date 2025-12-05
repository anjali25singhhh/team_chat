import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { name, email, password } = await request.json()

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"
    console.log("[v0] Attempting to connect to backend at:", apiUrl)

    const response = await fetch(`${apiUrl}/api/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
      signal: AbortSignal.timeout(10000), // 10 second timeout
    })

    const contentType = response.headers.get("content-type")
    if (!contentType?.includes("application/json")) {
      console.error("[v0] Backend returned non-JSON response:", response.status, response.statusText)
      return NextResponse.json(
        {
          error: `Backend server error at ${apiUrl}. Please ensure your backend is running and accessible.`,
        },
        { status: 503 },
      )
    }

    const data = await response.json()

    if (!response.ok) {
      return NextResponse.json({ error: data.error || "Signup failed" }, { status: response.status })
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error("[v0] Signup error:", error)

    let message = "An error occurred during signup"

    if (error instanceof TypeError && error.message.includes("fetch")) {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"
      message = `Cannot connect to backend at ${apiUrl}. Make sure your backend server is running.`
    } else if (error instanceof Error) {
      if (error.name === "AbortError") {
        message = "Backend server took too long to respond. Please try again."
      } else {
        message = error.message
      }
    }

    return NextResponse.json({ error: message }, { status: 503 })
  }
}
