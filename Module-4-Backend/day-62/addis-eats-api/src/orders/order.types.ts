export type Area =
  | "Bole"
  | "Kazanchis"
  | "Piassa"
  | "CMC";

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PREPARING"
  | "DELIVERED"
  | "CANCELLED";

export type Dish = {
  name: string;
  price: number;
};

export type Order = {
  readonly id: number;
  ownerId: string;
  restaurantId: number;
  name: string;
  area: Area;
  status: OrderStatus;
  dishes: Dish[];
  phone?: string;
  total: number;
};