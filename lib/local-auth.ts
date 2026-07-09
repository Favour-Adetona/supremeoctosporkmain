import crypto from "crypto"

// In-memory storage for development/testing
// In production, this would be a real database
export const authStore = {
  users: new Map<string, UserRecord>(),
  sessions: new Map<string, SessionRecord>(),
}

export interface UserRecord {
  id: string
  email: string
  username: string
  passwordHash: string
  role: "admin" | "staff"
  store_id: string
  password_setup_required: boolean
  created_at: Date
  updated_at: Date
}

export interface SessionRecord {
  id: string
  userId: string
  token: string
  expiresAt: Date
  createdAt: Date
}

// Hash password using crypto
export function hashPassword(password: string): string {
  return crypto.pbkdf2Sync(password, "salt", 1000, 64, "sha512").toString("hex")
}

// Verify password
export function verifyPassword(password: string, hash: string): boolean {
  const testHash = hashPassword(password)
  return testHash === hash
}

// Generate temporary password
export function generateTempPassword(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%"
  let password = ""
  for (let i = 0; i < 12; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return password
}

// Generate session token
export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString("hex")
}

// Create user
export function createUser(userData: {
  email: string
  username: string
  password: string
  role: "admin" | "staff"
  store_id: string
  password_setup_required: boolean
}): UserRecord {
  const id = crypto.randomUUID()
  const user: UserRecord = {
    id,
    email: userData.email,
    username: userData.username,
    passwordHash: hashPassword(userData.password),
    role: userData.role,
    store_id: userData.store_id,
    password_setup_required: userData.password_setup_required,
    created_at: new Date(),
    updated_at: new Date(),
  }

  authStore.users.set(id, user)
  return user
}

// Find user by email
export function getUserByEmail(email: string): UserRecord | undefined {
  for (const user of authStore.users.values()) {
    if (user.email === email) {
      return user
    }
  }
  return undefined
}

// Find user by ID
export function getUserById(id: string): UserRecord | undefined {
  return authStore.users.get(id)
}

// Update user password
export function updateUserPassword(userId: string, newPassword: string): boolean {
  const user = authStore.users.get(userId)
  if (!user) return false

  user.passwordHash = hashPassword(newPassword)
  user.password_setup_required = false
  user.updated_at = new Date()
  authStore.users.set(userId, user)
  return true
}

// Create session
export function createSession(userId: string): SessionRecord {
  const sessionId = crypto.randomUUID()
  const token = generateSessionToken()
  const session: SessionRecord = {
    id: sessionId,
    userId,
    token,
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
    createdAt: new Date(),
  }

  authStore.sessions.set(token, session)
  return session
}

// Get session
export function getSession(token: string): SessionRecord | undefined {
  const session = authStore.sessions.get(token)
  if (!session) return undefined

  if (session.expiresAt < new Date()) {
    authStore.sessions.delete(token)
    return undefined
  }

  return session
}

// Delete session
export function deleteSession(token: string): boolean {
  return authStore.sessions.delete(token)
}
