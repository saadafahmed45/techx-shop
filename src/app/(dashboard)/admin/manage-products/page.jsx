"use client";

import Link from "next/link";
import { useMemo, useState, useCallback, useRef, useEffect } from "react";
import {
  Search,
  Edit2,
  Trash2,
  Plus,
  RefreshCw,
  CheckCircle2,
  Clock3,
  Loader2,
  ImageIcon,
  Package,
  X,
  ChevronDown,
  Star,
  GripVertical,
  ToggleLeft,
  ToggleRight,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import Swal from "sweetalert2";
import ShopifyRichTextEditor from "@/components/ShopifyRichTextEditor";
import {
  useAdminProducts,
  useAdminCollections,
  useDeleteProduct,
  clearShopSessionCache,
} from "@/lib/admin-hooks";

const FEATURE_OPTIONS = [
  "Featured",
  "Best Seller",
  "New Arrivals",
  "Popular Sales",
  "Limited Edition",
  "Top Selling Products",
  "Trending Now",
];

const ProductThumb = ({ src, alt, className }) => {
  const [error, setError] = useState(false);

  useEffect(() => {
    setError(false);
  }, [src]);

  if (!src || error) {
    return (
      <div
        className={`${className} bg-slate-100 flex items-center justify-center`}
      >
        <ImageIcon className="w-5 h-5 text-slate-400" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      className={className}
      draggable={false}
      onError={() => setError(true)}
    />
  );
};

const DraggableImageList = ({ images, onReorder, onRemove }) => {
  const dragIndex = useRef(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);
  const [isDraggingIndex, setIsDraggingIndex] = useState(null);

  const moveItem = (from, to) => {
    onReorder((prev) => {
      if (
        from === to ||
        from < 0 ||
        to < 0 ||
        from >= prev.length ||
        to >= prev.length
      )
        return prev;
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  };

  const handleDragStart = (e, i) => {
    dragIndex.current = i;
    setIsDraggingIndex(i);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(i));
  };

  const handleDragOver = (e, i) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "move";
    if (dragOverIndex !== i) {
      setDragOverIndex(i);
    }
  };

  const handleDrop = (e, i) => {
    e.preventDefault();
    e.stopPropagation();
    const dataFrom = e.dataTransfer
      ? e.dataTransfer.getData("text/plain")
      : null;
    const from =
      dataFrom !== null && dataFrom !== ""
        ? Number(dataFrom)
        : dragIndex.current;

    dragIndex.current = null;
    setDragOverIndex(null);
    setIsDraggingIndex(null);

    if (from === null || from === undefined || isNaN(from) || from === i)
      return;
    moveItem(from, i);
  };

  const handleDragEnd = () => {
    dragIndex.current = null;
    setDragOverIndex(null);
    setIsDraggingIndex(null);
  };

  return (
    <div className="space-y-2 mt-3">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>Click <strong>Make Cover</strong>, use arrows, or drag to arrange order</span>
        <span className="font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">
          {images.length} {images.length === 1 ? "image" : "images"}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {images.map((img, i) => {
          const isCover = i === 0;
          const isDragging = isDraggingIndex === i;
          const isOver = dragOverIndex === i;
          const src =
            typeof img === "string"
              ? img
              : (img._preview || (img._preview = URL.createObjectURL(img)));
          const key =
            typeof img === "string"
              ? img
              : `${img.name}-${img.size}-${img.lastModified || i}`;

          return (
            <div
              key={key}
              draggable
              onDragStart={(e) => handleDragStart(e, i)}
              onDragOver={(e) => handleDragOver(e, i)}
              onDrop={(e) => handleDrop(e, i)}
              onDragEnd={handleDragEnd}
              className={`relative group rounded-3xl overflow-hidden border-2 cursor-grab active:cursor-grabbing select-none bg-slate-50 transition-colors ${
                isDragging
                  ? "opacity-30 border-dashed border-indigo-400"
                  : isOver
                  ? "ring-4 ring-indigo-500/30 border-indigo-600 bg-indigo-50/30"
                  : isCover
                  ? "border-indigo-600 ring-2 ring-indigo-100 shadow-md"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              {/* Product Thumbnail with pointer-events-none so it doesn't hijack dragging */}
              <div className="w-full h-32 bg-slate-100 relative pointer-events-none flex items-center justify-center overflow-hidden">
                <ProductThumb
                  src={src}
                  alt={`Product image ${i + 1}`}
                  className="w-full h-32 object-cover pointer-events-none select-none"
                />
              </div>

              {/* Badges / Header overlay */}
              <div className="absolute top-2 left-2 flex items-center gap-1.5 z-10">
                <div className="bg-black/60 backdrop-blur-sm rounded-lg p-1 text-white shadow-sm pointer-events-none">
                  <GripVertical size={13} />
                </div>
                {isCover ? (
                  <span className="bg-indigo-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-md shadow-sm flex items-center gap-1 pointer-events-none">
                    <Star size={10} className="fill-white" />
                    COVER
                  </span>
                ) : (
                  <button
                    type="button"
                    draggable={false}
                    onMouseDown={(e) => e.stopPropagation()}
                    onPointerDown={(e) => e.stopPropagation()}
                    onTouchStart={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      moveItem(i, 0);
                    }}
                    title="Click to set as main cover"
                    className="bg-black/60 hover:bg-indigo-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md shadow-sm transition-colors cursor-pointer"
                  >
                    #{i + 1}
                  </button>
                )}
              </div>

              {/* Remove button */}
              <button
                type="button"
                draggable={false}
                onMouseDown={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onRemove(i);
                }}
                title="Remove image"
                className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition hover:bg-red-500 shadow-sm cursor-pointer z-10"
              >
                <X className="w-3.5 h-3.5" />
              </button>

              {/* Bottom Quick Controls Toolbar */}
              <div
                draggable={false}
                onMouseDown={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                className="absolute bottom-2 inset-x-2 flex items-center justify-between z-10"
              >
                <div className="flex items-center gap-1 bg-black/75 backdrop-blur-md rounded-xl p-1 shadow-md opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    draggable={false}
                    disabled={i === 0}
                    onMouseDown={(e) => e.stopPropagation()}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      moveItem(i, i - 1);
                    }}
                    title="Move left"
                    className="w-6 h-6 rounded-lg flex items-center justify-center text-white hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
                  >
                    <ArrowLeft size={13} />
                  </button>
                  <button
                    type="button"
                    draggable={false}
                    disabled={i === images.length - 1}
                    onMouseDown={(e) => e.stopPropagation()}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      moveItem(i, i + 1);
                    }}
                    title="Move right"
                    className="w-6 h-6 rounded-lg flex items-center justify-center text-white hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
                  >
                    <ArrowRight size={13} />
                  </button>
                </div>

                {!isCover && (
                  <button
                    type="button"
                    draggable={false}
                    onMouseDown={(e) => e.stopPropagation()}
                    onPointerDown={(e) => e.stopPropagation()}
                    onTouchStart={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      moveItem(i, 0);
                    }}
                    title="Set as main cover image"
                    className="ml-auto px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white text-[11px] font-bold rounded-xl shadow-lg transition-all flex items-center gap-1 cursor-pointer"
                  >
                    <Star size={11} className="fill-white" />
                    Make Cover
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default function ManageProducts() {
  const queryClient = useQueryClient();
  const {
    data: products = [],
    isLoading: productsLoading,
    refetch: refetchProducts,
  } = useAdminProducts();
  const { data: collections = [] } = useAdminCollections();
  const deleteProduct = useDeleteProduct();

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [editModal, setEditModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);

  const filteredProducts = useMemo(() => {
    const q = search.toLowerCase();
    return products.filter((p) => {
      const matchSearch =
        p.title?.toLowerCase().includes(q) ||
        p.vendor?.toLowerCase().includes(q) ||
        p.productType?.toLowerCase().includes(q);
      const matchStatus = status === "all" || p.status === status;
      return matchSearch && matchStatus;
    });
  }, [products, search, status]);

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: "Delete Product?",
      text: "This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      confirmButtonText: "Delete",
    });
    if (!result.isConfirmed) return;
    try {
      await deleteProduct.mutateAsync(id);
      Swal.fire({
        icon: "success",
        title: "Deleted",
        timer: 1400,
        showConfirmButton: false,
      });
    } catch {
      Swal.fire({ icon: "error", title: "Delete Failed" });
    }
  };

  const activeCount = products.filter((p) => p.status === "active").length;
  const draftCount = products.filter((p) => p.status === "draft").length;

  if (productsLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
        <Loader2 className="w-10 h-10 animate-spin text-indigo-600" />
        <p className="mt-4 text-sm text-slate-400">Loading Products...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-4xl font-black tracking-tight text-slate-900">
              Products
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              {filteredProducts.length} of {products.length} products
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => refetchProducts()}
              className="h-11 px-5 rounded-2xl border border-slate-200 bg-white text-sm font-medium flex items-center gap-2 hover:border-indigo-300 hover:text-indigo-600 transition"
            >
              <RefreshCw className="w-4 h-4" /> Refresh
            </button>
            <Link
              href="/admin/add-products"
              className="h-11 px-5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center gap-2 shadow-lg shadow-indigo-200 transition"
            >
              <Plus className="w-4 h-4" /> Add Product
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white rounded-3xl border border-slate-200 p-5">
            <h3 className="text-slate-400 text-xs uppercase tracking-widest font-bold">
              Total
            </h3>
            <p className="mt-2 text-3xl font-black text-slate-900">
              {products.length}
            </p>
          </div>
          <div className="bg-emerald-50 rounded-3xl border border-emerald-100 p-5">
            <h3 className="text-emerald-500 text-xs uppercase tracking-widest font-bold">
              Active
            </h3>
            <p className="mt-2 text-3xl font-black text-emerald-700">
              {activeCount}
            </p>
          </div>
          <div className="bg-amber-50 rounded-3xl border border-amber-100 p-5">
            <h3 className="text-amber-500 text-xs uppercase tracking-widest font-bold">
              Draft
            </h3>
            <p className="mt-2 text-3xl font-black text-amber-700">
              {draftCount}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-4 flex flex-col md:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-11 rounded-2xl border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400"
            />
          </div>
          <div className="relative">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="appearance-none h-11 px-4 pr-10 rounded-2xl border border-slate-200 bg-slate-50 text-sm outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="draft">Draft</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden">
          <div className="hidden lg:grid grid-cols-12 gap-4 px-6 py-4 border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-widest text-slate-400 font-bold">
            <div className="col-span-1">#</div>
            <div className="col-span-4">Product</div>
            <div className="col-span-2">Type</div>
            <div className="col-span-1">Price</div>
            <div className="col-span-1">Status</div>
            <div className="col-span-1">Featured</div>
            <div className="col-span-2">Actions</div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="py-20 flex flex-col items-center justify-center text-slate-300">
              <Package className="w-12 h-12" />
              <p className="mt-4 font-semibold">No Products Found</p>
            </div>
          ) : (
            filteredProducts.map((product, index) => (
              <div
                key={product._id}
                className="grid grid-cols-1 lg:grid-cols-12 gap-4 px-6 py-5 border-b border-slate-100 hover:bg-slate-50 transition"
              >
                <div className="lg:col-span-1 flex items-center text-sm text-slate-400 font-semibold">
                  {index + 1}
                </div>

                <div className="lg:col-span-4 flex items-center gap-4">
                  <ProductThumb
                    src={product.images?.[0]}
                    alt={product.title}
                    className="w-14 h-14 rounded-2xl object-cover border border-slate-200 shrink-0"
                  />
                  <div className="min-w-0">
                    <h2 className="font-bold text-slate-900 truncate">
                      {product.title}
                    </h2>
                    <p className="text-sm text-slate-400 truncate">
                      {product.vendor || "No vendor"}
                    </p>
                  </div>
                </div>

                <div className="lg:col-span-2 flex items-center text-sm text-slate-500">
                  {product.productType || "—"}
                </div>

                <div className="lg:col-span-1 flex items-center font-bold text-indigo-600">
                  ${Number(product.price || 0).toFixed(2)}
                </div>

                <div className="lg:col-span-1 flex items-center">
                  {product.status === "draft" ? (
                    <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-700 text-xs font-bold flex items-center gap-1">
                      <Clock3 className="w-3 h-3" /> Draft
                    </span>
                  ) : (
                    <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Active
                    </span>
                  )}
                </div>

                <div className="lg:col-span-1 flex items-center">
                  {Array.isArray(product.featured) &&
                  product.featured.length > 0 ? (
                    <span className="inline-flex items-center gap-1 text-yellow-500 text-xs font-bold">
                      <Star className="w-4 h-4 fill-yellow-400" />
                      {product.featured.length}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400">—</span>
                  )}
                </div>

                <div className="lg:col-span-2 flex items-center gap-2">
                  <button
                    onClick={() => {
                      setSelectedProduct(product);
                      setEditModal(true);
                    }}
                    className="w-10 h-10 rounded-2xl bg-indigo-50 hover:bg-indigo-100 text-indigo-600 flex items-center justify-center transition"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(product._id)}
                    className="w-10 h-10 rounded-2xl bg-red-50 hover:bg-red-100 text-red-500 flex items-center justify-center transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {editModal && selectedProduct && (
        <EditProductModal
          product={selectedProduct}
          collections={collections}
          onClose={() => setEditModal(false)}
          onUpdated={(updatedRes) => {
            const updatedDoc = updatedRes?.data || updatedRes;
            if (updatedDoc?._id) {
              queryClient.setQueryData(["admin", "products"], (old) => {
                if (!old) return old;
                const updateItem = (item) =>
                  String(item._id) === String(updatedDoc._id)
                    ? { ...item, ...updatedDoc }
                    : item;
                if (Array.isArray(old)) return old.map(updateItem);
                if (Array.isArray(old?.data))
                  return { ...old, data: old.data.map(updateItem) };
                return old;
              });
            }
            clearShopSessionCache();
            queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
            setSelectedProduct(null);
            setEditModal(false);
            Swal.fire({
              icon: "success",
              title: "Product Updated",
              text: "Product details and image order saved successfully.",
              timer: 1500,
              showConfirmButton: false,
            });
          }}
        />
      )}
    </div>
  );
}

function EditProductModal({ product, collections, onClose, onUpdated }) {
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [images, setImages] = useState(product?.images || []);
  // Stock toggle
  const [showStock, setShowStock] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    slug: "",
    price: "",
    vendor: "",
    stock: 0,
    productType: "",
    description: "",
    status: "draft",
    featured: [],
    collections: [],
  });

  useEffect(() => {
    const fetchFullProduct = async () => {
      try {
        setLoading(true);
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"}/products/${product._id}`,
          { cache: "no-store" }
        );
        if (!res.ok) {
          throw new Error("Failed to fetch product details");
        }
        const data = await res.json();
        setFormData({
          title: data.title || "",
          slug: data.slug || "",
          price: data.price || "",
          vendor: data.vendor || "",
          stock: data.stock ?? 0,
          productType: data.productType || "",
          description: data.description || "",
          status: data.status || "draft",
          featured: Array.isArray(data.featured) ? data.featured : [],
          collections: Array.isArray(data.collections) ? data.collections : [],
        });
        setImages(data.images || []);
        setShowStock(
          data.stock !== undefined &&
            data.stock !== null &&
            data.stock !== 0
        );
      } catch (err) {
        console.error("Error loading product details:", err);
        Swal.fire({
          icon: "error",
          title: "Load Failed",
          text: "Could not load complete product details.",
        });
      } finally {
        setLoading(false);
      }
    };
    if (product?._id) {
      fetchFullProduct();
    }
  }, [product?._id]);

  const handleImageUpload = useCallback((e) => {
    const files = Array.from(e.target.files || []);
    setImages((prev) => [...prev, ...files]);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();

      // Append all scalar fields
      fd.append("title", formData.title);
      fd.append("slug", formData.slug);
      fd.append("price", formData.price);
      fd.append("vendor", formData.vendor);
      fd.append("stock", showStock ? formData.stock : 0);
      fd.append("productType", formData.productType);
      fd.append("description", formData.description);
      fd.append("status", formData.status);
      fd.append("featured", JSON.stringify(formData.featured));

      // Send collections as array of full objects (server's parseCollections handles it)
      fd.append("collections", JSON.stringify(formData.collections));

      // Separate existing URL strings from new File objects
      const existingImages = images.filter((img) => typeof img === "string");
      const newFiles = images.filter((img) => img instanceof File);

      fd.append("existingImages", JSON.stringify(existingImages));
      newFiles.forEach((file) => fd.append("images", file));

      // Append imageOrder array preserving exact order of existing and new files
      const imageOrder = images.map((img) =>
        typeof img === "string" ? { type: "existing", url: img } : { type: "new" }
      );
      fd.append("imageOrder", JSON.stringify(imageOrder));

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"}/products/${product._id}`,
        { method: "PUT", body: fd, credentials: "include" },
      );
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || "Update failed");
      }
      const updated = await res.json();
      onUpdated(updated);
    } catch (err) {
      Swal.fire({ icon: "error", title: "Update Failed", text: err.message });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
        onClick={onClose}
      >
        <div
          className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-4xl min-h-100 flex flex-col items-center justify-center p-8"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between w-full mb-6 border-b border-slate-100 pb-4">
            <h2 className="text-2xl font-black text-slate-900">Loading Product Details</h2>
            <button
              onClick={onClose}
              className="w-10 h-10 rounded-2xl bg-slate-100 flex items-center justify-center hover:bg-slate-200 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex flex-col items-center justify-center py-12 flex-1">
            <Loader2 className="w-10 h-10 animate-spin text-indigo-600 mb-4" />
            <p className="text-sm text-slate-400">Fetching complete product data...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] overflow-auto p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-black text-slate-900">Edit Product</h2>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-2xl bg-slate-100 flex items-center justify-center hover:bg-slate-200 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="text-xs font-bold uppercase tracking-widest text-slate-400">
                Title
              </label>
              <input
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                className="w-full h-12 rounded-2xl border border-slate-200 px-4 text-sm outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-widest text-slate-400">
                Slug
              </label>
              <input
                value={formData.slug}
                onChange={(e) =>
                  setFormData({ ...formData, slug: e.target.value })
                }
                className="w-full h-12 rounded-2xl border border-slate-200 px-4 text-sm outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-widest text-slate-400">
                Price
              </label>
              <input
                type="number"
                value={formData.price}
                onChange={(e) =>
                  setFormData({ ...formData, price: e.target.value })
                }
                className="w-full h-12 rounded-2xl border border-slate-200 px-4 text-sm outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-widest text-slate-400">
                Vendor
              </label>
              <input
                value={formData.vendor}
                onChange={(e) =>
                  setFormData({ ...formData, vendor: e.target.value })
                }
                className="w-full h-12 rounded-2xl border border-slate-200 px-4 text-sm outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 mt-1"
              />
            </div>
            <div>
              {/* Stock with toggle */}
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold uppercase tracking-widest text-slate-400">
                  Stock
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setShowStock((p) => !p);
                    if (showStock) setFormData((p) => ({ ...p, stock: 0 }));
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold transition-all border ${
                    showStock
                      ? "bg-indigo-50 border-indigo-200 text-indigo-600"
                      : "bg-slate-50 border-slate-200 text-slate-400 hover:border-indigo-200 hover:text-indigo-500"
                  }`}
                >
                  {showStock ? (
                    <ToggleRight size={14} className="text-indigo-500" />
                  ) : (
                    <ToggleLeft size={14} />
                  )}
                  {showStock ? "On" : "Off"}
                </button>
              </div>
              {showStock ? (
                <input
                  type="number"
                  min="0"
                  value={formData.stock}
                  onChange={(e) =>
                    setFormData({ ...formData, stock: e.target.value })
                  }
                  className="w-full h-12 rounded-2xl border border-slate-200 px-4 text-sm outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400"
                />
              ) : (
                <div className="w-full h-12 rounded-2xl border border-slate-100 bg-slate-50 px-4 flex items-center text-sm text-slate-400">
                  Toggle on to track stock
                </div>
              )}
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-widest text-slate-400">
                Product Type
              </label>
              <input
                value={formData.productType}
                onChange={(e) =>
                  setFormData({ ...formData, productType: e.target.value })
                }
                className="w-full h-12 rounded-2xl border border-slate-200 px-4 text-sm outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 mt-1"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-slate-400 block mb-2">
              Description
            </label>
            <ShopifyRichTextEditor
              value={formData.description}
              onChange={(content) =>
                setFormData((prev) => ({ ...prev, description: content }))
              }
              productTitle={formData.title}
              productCategory={formData.collections?.[0] || formData.productType}
              placeholder="Describe this product, its key features, specifications, and what makes it special..."
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="text-xs font-bold uppercase tracking-widest text-slate-400">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value })
                }
                className="w-full h-12 rounded-2xl border border-slate-200 px-4 text-sm outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 mt-1"
              >
                <option value="active">Active</option>
                <option value="draft">Draft</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-widest text-slate-400">
                Featured Tags
              </label>
              <div className="mt-1 flex flex-wrap gap-1.5 p-2 rounded-2xl border border-slate-200 min-h-12">
                {FEATURE_OPTIONS.map((opt) => {
                  const active = formData.featured.includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          featured: active
                            ? prev.featured.filter((f) => f !== opt)
                            : [...prev.featured, opt],
                        }))
                      }
                      className={`px-2.5 py-1 rounded-xl text-xs font-semibold transition-all border ${
                        active
                          ? "bg-indigo-600 text-white border-indigo-600"
                          : "bg-white text-slate-500 border-slate-200 hover:border-indigo-300 hover:text-indigo-600"
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-widest text-slate-400">
                Collections
              </label>
              <div className="mt-1 flex flex-wrap gap-1.5 p-2 rounded-2xl border border-slate-200 min-h-12 max-h-32 overflow-y-auto">
                {collections.map((col) => {
                  const active = formData.collections.some(
                    (c) => (c._id || c) === col._id,
                  );
                  return (
                    <button
                      key={col._id}
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          collections: active
                            ? prev.collections.filter(
                                (c) => (c._id || c) !== col._id,
                              )
                            : [
                                ...prev.collections,
                                {
                                  _id: col._id,
                                  name: col.name,
                                  slug: col.slug,
                                  imageUrl: col.imageUrl || "",
                                },
                              ],
                        }))
                      }
                      className={`px-2.5 py-1 rounded-xl text-xs font-semibold transition-all border ${
                        active
                          ? "bg-indigo-600 text-white border-indigo-600"
                          : "bg-white text-slate-500 border-slate-200 hover:border-indigo-300 hover:text-indigo-600"
                      }`}
                    >
                      {col.name}
                    </button>
                  );
                })}
                {collections.length === 0 && (
                  <span className="text-xs text-slate-400 p-1">
                    No collections available
                  </span>
                )}
              </div>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-slate-400">
              Images (drag to reorder or use arrows · First image is cover)
            </label>
            <label className="mt-2 flex items-center justify-center h-28 rounded-3xl border-2 border-dashed border-slate-200 bg-slate-50 cursor-pointer hover:border-indigo-300 hover:bg-indigo-50 transition">
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
              <div className="flex flex-col items-center gap-1 text-slate-400">
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                <span className="text-xs font-medium">
                  Click to upload images
                </span>
              </div>
            </label>
            {images.length > 0 && (
              <DraggableImageList
                images={images}
                onReorder={setImages}
                onRemove={(i) =>
                  setImages((prev) => prev.filter((_, idx) => idx !== i))
                }
              />
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="h-12 px-6 rounded-2xl border border-slate-200 text-slate-600 font-semibold text-sm hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-12 px-6 rounded-2xl bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-500 transition disabled:opacity-50 flex items-center gap-2"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
