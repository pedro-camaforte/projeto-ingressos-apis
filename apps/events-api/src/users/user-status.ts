// Bloqueado navega e clica, mas não compra
export const UserStatus = {
  ACTIVE: 'active',
  BLOCKED: 'blocked',
} as const

export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus]
