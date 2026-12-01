"use client";

import { create } from "zustand";
import { checkout } from "@/application/checkout";
import {
  couponRate,
  initialState,
  ownedItems,
  type CommerceState,
} from "@/domain/commerce";
import { catalog } from "@/infrastructure/data/catalog-repository";
import { localCommerce } from "@/infrastructure/persistence/local-commerce";
import { mascotOutcome } from "@/presentation/mascot/reactions";

type CommerceUI = {
  snapshot: CommerceState;
  ready: boolean;
  durable: boolean;
  notice: string;
  drawer: boolean;
  hydrate: () => void;
  setDrawer: (open: boolean) => void;
  notify: (notice: string) => void;
  add: (slug: string) => boolean;
  remove: (slug: string) => void;
  empty: () => void;
  toggleFavorite: (slug: string) => void;
  applyCoupon: (code: string) => boolean;
  updateProfile: (profile: Partial<CommerceState["profile"]>) => void;
  purchase: (
    attempt: Parameters<typeof checkout>[2],
  ) => Promise<ReturnType<typeof checkout>>;
};

export const useCommerce = create<CommerceUI>((set, get) => {
  const current = () =>
    get().durable ? (localCommerce.read() ?? get().snapshot) : get().snapshot;
  const save = (snapshot: CommerceState) =>
    set({ snapshot, durable: localCommerce.write(snapshot) });
  return {
    snapshot: initialState,
    ready: false,
    durable: true,
    notice: "",
    drawer: false,
    hydrate: () =>
      set({
        snapshot: localCommerce.read() ?? initialState,
        ready: true,
        durable: true,
      }),
    setDrawer: (drawer) => set({ drawer }),
    notify: (notice) => set({ notice }),
    add(slug) {
      const data = current();
      if (!catalog.find(slug)) return false;
      if (ownedItems(data.orders).has(slug)) {
        set({ notice: "Ya tienes este título en tu biblioteca." });
        return false;
      }
      if (data.cart.includes(slug)) {
        set({ notice: "Este título ya está en tu carrito." });
        return true;
      }
      save({ ...data, cart: [...data.cart, slug] });
      mascotOutcome("cart");
      set({ notice: "Producto agregado al carrito." });
      return true;
    },
    remove(slug) {
      const data = current();
      const cart = data.cart.filter((item) => item !== slug);
      save({ ...data, cart, coupon: cart.length ? data.coupon : "" });
    },
    empty: () => save({ ...current(), cart: [], coupon: "" }),
    toggleFavorite(slug) {
      const data = current();
      const selected = data.favorites.includes(slug);
      save({
        ...data,
        favorites: selected
          ? data.favorites.filter((item) => item !== slug)
          : [...data.favorites, slug],
      });
      if (!selected) mascotOutcome("love");
      set({
        notice: selected ? "Eliminado de favoritos." : "Guardado en favoritos.",
      });
    },
    applyCoupon(code) {
      const coupon = code.trim().toUpperCase();
      if (coupon && !couponRate(coupon)) return false;
      save({ ...current(), coupon });
      return true;
    },
    updateProfile(profile) {
      const data = current();
      save({ ...data, profile: { ...data.profile, ...profile } });
    },
    async purchase(attempt) {
      const finish = () => {
        const data = current();
        const result = checkout(data, catalog, attempt);
        if (result) {
          save(result.state);
          if (result.state !== data) {
            if (result.order.status === "Aprobado") mascotOutcome("approved");
            if (result.order.status === "Rechazado") mascotOutcome("rejected");
          }
        }
        return result;
      };
      return navigator.locks
        ? navigator.locks.request("nexus-commerce-checkout", finish)
        : finish();
    },
  };
});
