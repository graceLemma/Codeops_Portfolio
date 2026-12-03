import { IsString, IsInt, Min, IsIn, Matches, IsOptional } from "class-validator";
import type { Area } from "../order.types.js";

export class CreateOrderDto {
  @IsString()
  customer!: string;

  @IsIn(["Bole", "Kazanchis", "Piassa", "CMC"])
  area!: Area;

  @IsOptional()
  @IsInt()
  @Min(1)
  restaurantId?: number;

  @IsInt()
  @Min(1)
  totalSantim!: number;

  @IsOptional()
  @Matches(/^(?:\+251|0)9\d{8}$/, {
    message: "phone must be a valid TeleBirr number",
  })
  phone?: string;
}