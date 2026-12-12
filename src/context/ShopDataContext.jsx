"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";
import { usePathname } from "next/navigation";

const ShopDataContext = createContext(null);

const CACHE_KEY_PRODUCTS = "shopdata_products_v2";
const CACHE_KEY_COLLECTIONS = "shopdata_collections_v2";
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

const readCache = (key) => {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const { data, expiresAt } = JSON.parse(raw);
    if (Date.now() > expiresAt) {
      sessionStorage.removeItem(key);
      return null;
    }
    return data;
  } catch {
    return null;
  }
};

const writeCache = (key, data) => {
  try {
    sessionStorage.setItem(
      key,
      JSON.stringify({ data, expiresAt: Date.now() + CACHE_TTL_MS })
    );
  } catch {
    // sessionStorage quota exceeded — silently ignore
  }
};

export const ShopDataProvider = ({ children }) => {
  const pathname = usePathname();
  const [products, setProducts] = useState([]);
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(false);

  const inFlightRef = useRef(null);
  const seededRef = useRef(false);

  const API =
    process.env.NEXT_PUBLIC_API_URL || "https://techx-server-tau.vercel.app";

  const seedData = useCallback((initialProducts, initialCollections) => {
    const hasProds =
      Array.isArray(initialProducts) && initialProducts.length > 0;
    const hasCols =
      Array.isArray(initialCollections) && initialCollections.length > 0;

    if (!hasProds && !hasCols) return;

    seededRef.current = true;

    if (hasProds) {
      setProducts(initialProducts);
      writeCache(CACHE_KEY_PRODUCTS, initialProducts);
    }
    if (hasCols) {
      setCollections(initialCollections);
      writeCache(CACHE_KEY_COLLECTIONS, initialCollections);
    }
  }, []);

  const fetchData = useCallback(
    async (force = false) => {
      if (!force) {
        if (seededRef.current && products.length > 0 && collections.length > 0) {
          return;
        }
        const cachedProducts = readCache(CACHE_KEY_PRODUCTS);
        const cachedCollections = readCache(CACHE_KEY_COLLECTIONS);
        if (cachedProducts && cachedCollections) {
          setProducts(cachedProducts);
          setCollections(cachedCollections);
          return;
        }
      }

      if (inFlightRef.current) {
        return inFlightRef.current;
      }

      const promise = (async () => {
        try {
          setLoading(true);
          const [productRes, collectionRes] = await Promise.all([
            fetch(`${API}/products?limit=200`, {
              signal: AbortSignal.timeout(15000),
            }),
            fetch(`${API}/collections?limit=200`, {
              signal: AbortSignal.timeout(15000),
            }),
          ]);

          if (!productRes.ok)
            throw new Error(`Products API responded with ${productRes.status}`);
          if (!collectionRes.ok)
            throw new Error(
              `Collections API responded with ${collectionRes.status}`
            );

          const [productJson, collectionData] = await Promise.all([
            productRes.json(),
            collectionRes.json(),
          ]);

          const nextProducts = Array.isArray(productJson)
            ? productJson
            : productJson?.data || [];
          const nextCollections = Array.isArray(collectionData)
            ? collectionData
            : collectionData?.data || [];

          setProducts(nextProducts);
          setCollections(nextCollections);
          writeCache(CACHE_KEY_PRODUCTS, nextProducts);
          writeCache(CACHE_KEY_COLLECTIONS, nextCollections);
        } catch (error) {
          console.error("❌ Failed to fetch shop data:", error.message);
        } finally {
          setLoading(false);
          inFlightRef.current = null;
        }
      })();

      inFlightRef.current = promise;
      return promise;
    },
    [API, products.length, collections.length]
  );

  useEffect(() => {
    // Admin routes fetch via React Query; skip storefront background catalog fetches there
    if (pathname?.startsWith("/admin")) return;

    const cachedProducts = readCache(CACHE_KEY_PRODUCTS);
    const cachedCollections = readCache(CACHE_KEY_COLLECTIONS);
    if (cachedProducts && cachedCollections) {
      setProducts(cachedProducts);
      setCollections(cachedCollections);
      return;
    }

    if (seededRef.current) return;
    fetchData();
  }, [pathname, fetchData]);

  return (
    <ShopDataContext.Provider
      value={{
        products,
        collections,
        loading,
        seedData,
        refreshData: () => fetchData(true),
      }}
    >
      {children}
    </ShopDataContext.Provider>
  );
};

export const useShopData = () => {
  const context = useContext(ShopDataContext);
  if (!context) {
    throw new Error("useShopData must be used within a ShopDataProvider");
  }
  return context;
};
