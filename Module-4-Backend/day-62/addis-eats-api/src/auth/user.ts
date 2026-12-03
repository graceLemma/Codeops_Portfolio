export const USER_ROLES = [
  'admin',
  'staff',
  'restaurant-owner',
  'customer',
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export type User = {
  id: string;
  email: string;
  roles: UserRole[];
  restaurantId?: number;
};

export const SEEDED_USERS: User[] = [
  {
    id: 'admin-1',
    email: 'admin@addiseats.test',
    roles: ['admin'],
  },
  {
    id: 'staff-1',
    email: 'staff@addiseats.test',
    roles: ['staff'],
  },
  {
    id: 'restaurant-owner-1',
    email: 'owner@addiseats.test',
    roles: ['restaurant-owner'],
    restaurantId: 1,
  },
  {
    id: 'customer-1',
    email: 'customer1@addiseats.test',
    roles: ['customer'],
  },
  {
    id: 'customer-2',
    email: 'customer2@addiseats.test',
    roles: ['customer'],
  },
];
