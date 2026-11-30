// Papéis de quem usa o sistema. Hoje só a Carla (admin) existe; o user fica de exemplo.
export const Role = {
  ADMIN: 'admin',
  USER: 'user',
} as const

export type Role = (typeof Role)[keyof typeof Role]
