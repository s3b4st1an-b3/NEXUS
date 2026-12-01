import { z } from "zod";
import { methods, statuses, type CommerceRepository } from "@/domain/commerce";

export const STORAGE_KEY = "nexus:v1:commerce";
const ids = z
  .array(z.string().min(1))
  .transform((items) => [...new Set(items)]);
const order = z.object({
  id: z.string().min(1),
  items: ids,
  total: z.number().int().nonnegative(),
  createdAt: z.iso.datetime(),
  method: z.enum(methods),
  status: z.enum(statuses),
});
const schema = z.object({
  version: z.literal(1),
  cart: ids,
  favorites: ids,
  coupon: z.string().max(24),
  orders: z.array(order),
  profile: z.object({
    name: z.string().max(24),
    avatar: z.string().max(4),
    motion: z.boolean(),
    mascot: z.boolean().optional(),
    mascotPaused: z.boolean().optional(),
    mascotDialogue: z.boolean().optional(),
    newsletter: z.boolean(),
  }),
});

export function decodeCommerce(raw: string | null) {
  if (!raw) return null;
  try {
    const result = schema.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export const localCommerce: CommerceRepository = {
  read() {
    try {
      return decodeCommerce(window.localStorage.getItem(STORAGE_KEY));
    } catch {
      return null;
    }
  },
  write(state) {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ ...state, version: 1 }),
      );
      return true;
    } catch {
      return false;
    }
  },
};
