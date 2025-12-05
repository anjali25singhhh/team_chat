"use client"

import type React from "react"

import { useState } from "react"

interface LoginFormProps {
  setUser: (user: any) => void
}

export default function LoginForm({ setUser }: LoginFormProps) {
  const [isSignup, setIsSignup] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
  })

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const endpoint = isSignup ? "/api/auth/signup" : "/api/auth/login"
      const payload = isSignup ? formData : { email: formData.email, password: formData.password }

      const response = await fetch(`http://localhost:5000${endpoint}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || "Authentication failed")
        console.log("[v0] Auth failed:", { status: response.status, error: data.error })
        return
      }

      console.log("[v0] Auth successful, user:", data.user)
      setUser(data.user)
      // Reset form
      setFormData({ username: "", email: "", password: "" })
    } catch (err) {
      setError("An error occurred. Please try again.")
      console.error("[v0] Auth error:", err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-accent/10 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-xl shadow-lg p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-foreground mb-2">TeamChat</h1>
            <p className="text-muted">Real-time team communication</p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Username (Signup only) */}
            {isSignup && (
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Username</label>
                <input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  placeholder="Choose a username"
                  required={isSignup}
                  className="input-field"
                />
              </div>
            )}

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Email</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="your@email.com"
                required
                className="input-field"
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Password</label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="••••••••"
                required
                className="input-field"
              />
            </div>

            {/* Error message */}
            {error && <div className="p-3 bg-destructive/10 text-destructive rounded-lg text-sm">{error}</div>}

            {/* Submit button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Loading..." : isSignup ? "Sign Up" : "Log In"}
            </button>
          </form>

          {/* Toggle signup/login */}
          <div className="mt-6 text-center">
            <p className="text-muted text-sm">
              {isSignup ? "Already have an account?" : "Don't have an account?"}{" "}
              <button
                onClick={() => {
                  setIsSignup(!isSignup)
                  setError("")
                }}
                className="text-primary font-medium hover:underline"
              >
                {isSignup ? "Log In" : "Sign Up"}
              </button>
            </p>
          </div>

          {/* Demo users info */}
          <div className="mt-6 p-3 bg-secondary rounded-lg">
            <p className="text-xs font-medium text-foreground mb-2">Demo Users:</p>
            <p className="text-xs text-muted">Email: alice@example.com</p>
            <p className="text-xs text-muted">Password: password123</p>
          </div>
        </div>
      </div>
    </div>
  )
}
