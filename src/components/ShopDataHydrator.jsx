"use client";

import { useEffect } from "react";
import { useShopData } from "@/context/ShopDataContext";

export default function ShopDataHydrator({ products, collections }) {
  const { seedData } = useShopData();

  useEffect(() => {
    seedData(products, collections);
  }, [products, collections, seedData]);

  return null;
}
