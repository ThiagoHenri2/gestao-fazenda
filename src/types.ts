export type Farm = { id: string; name: string; active: boolean }

export type Role = 'admin' | 'user'

export type AppUser = { id: string; username: string; role: Role }
