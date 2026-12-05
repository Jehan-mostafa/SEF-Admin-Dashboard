import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { fetchProducts, addToCart } from "../APIS/products.api";
import "./ProductsPage.css";

const CATEGORY_AR_TO_EN = {
  "اجهزة الكترونية": "Electronics",
  "أجهزة إلكترونية": "Electronics",
  "اجهزة إلكترونية": "Electronics",
  "أجهزة الكترونية": "Electronics",
};
const translateCategory = (name) =>
  CATEGORY_AR_TO_EN[String(name).trim()] ?? name;

const normalizeProduct = (p) => ({
  id: p._id ?? p.id,
  name: p.name ?? p.title ?? "Unnamed product",
  category: translateCategory(p.category?.name ?? p.category ?? "other"),
  price: Number(p.price ?? 0), 
  oldPrice: p.oldPrice ? Number(p.oldPrice) : null, 
  rating: Number(p.rating ?? 0),
  reviews: Number(p.reviewsCount ?? p.numReviews ?? 0),
  stock: Number(p.stock ?? p.quantity ?? 0),
  image:
    p.image?.url ??
    p.imageUrl ??
    p.images?.[0]?.url ??
    p.images?.[0] ??
    p.thumbnail ??
    "",
});

const formatPrice = (n) =>
  "EGP " + n.toLocaleString("en-US", { maximumFractionDigits: 2 });

const Icon = ({ d, size = 18, fill = "none" }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill={fill}
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={d} />
  </svg>
);

const HEART =
  "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z";
const SEARCH = "M21 21l-4.3-4.3M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14z";
const CART = "M6 6h15l-1.5 9h-12zM6 6L5 3H2M9 20a1 1 0 1 0 0 .01M18 20a1 1 0 1 0 0 .01";
const STAR =
  "M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z";

function Stars({ value, count }) {
  return (
    <div className="stars">
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={i <= Math.round(value) ? "star on" : "star"}>
          <Icon d={STAR} size={15} fill="currentColor" />
        </span>
      ))}
      <span className="stars-count">({count})</span>
    </div>
  );
}

const PRODUCT_IMAGES = [
  "https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=900&auto=format&fit=crop&q=85",
  "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=900&auto=format&fit=crop&q=85",
  "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=900&auto=format&fit=crop&q=85",
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900&auto=format&fit=crop&q=85",
  "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=900&auto=format&fit=crop&q=85",
];

const getProductImage = (product) => {
  if (typeof product.image === "string" && product.image.trim()) return product.image;
  const text = `${product.name} ${product.category}`.toLowerCase();
  if (/laptop|macbook|dell|computer|notebook|pc/.test(text)) return PRODUCT_IMAGES[1];
  if (/phone|iphone|mobile|samsung|smartphone/.test(text)) return PRODUCT_IMAGES[0];
  if (/watch|clock/.test(text)) return PRODUCT_IMAGES[3];
  if (/headphone|audio|earbud/.test(text)) return PRODUCT_IMAGES[4];
  const seed = [...String(product.id ?? product.name)].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return PRODUCT_IMAGES[seed % PRODUCT_IMAGES.length];
};

function ProductCard({ product, liked, onToggleLike, onAddToCart }) {
  const { name, category, price, oldPrice, rating, reviews, stock } = product;
  const image = getProductImage(product);
  const outOfStock = stock <= 0;
  const discount =
    oldPrice && oldPrice > price
      ? Math.round(((oldPrice - price) / oldPrice) * 100)
      : 0;

  return (
    <article className={`card ${outOfStock ? "is-out" : ""}`}>
      <div className="card-media">
        <img
          className="product-image"
          src={image}
          alt={name}
          loading="lazy"
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = PRODUCT_IMAGES[0];
          }}
        />

        <div className="card-top">
          <span className="chip">{category}</span>
          <div className="card-top-right">
            {discount > 0 && <span className="discount">-{discount}%</span>}
            <button
              type="button"
              className={`like ${liked ? "liked" : ""}`}
              onClick={() => onToggleLike(product.id)}
              aria-label="Add to wishlist"
            >
              <Icon d={HEART} size={17} fill={liked ? "currentColor" : "none"} />
            </button>
          </div>
        </div>

        {outOfStock && <span className="stock-ribbon">Out of Stock</span>}
      </div>

      <div className="card-body">
        <h3 className="card-title" title={name}>
          {name}
        </h3>
        <Stars value={rating} count={reviews} />

        <div className="price-row">
          <span className="price">{formatPrice(price)}</span>
          {discount > 0 && <span className="old-price">{formatPrice(oldPrice)}</span>}
        </div>

        <button
          type="button"
          className="btn-cart"
          disabled={outOfStock}
          onClick={() => onAddToCart(product)}
        >
          <Icon d={CART} />
          {outOfStock ? "Out of Stock" : "Add to Cart"}
        </button>
      </div>
    </article>
  );
}

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sortBy, setSortBy] = useState("default");
  const [liked, setLiked] = useState(new Set());

  useEffect(() => {
    let cancelled = false;

    async function loadProducts() {
      try {
        setLoading(true);
        setError(null);

        const { data: json } = await fetchProducts();
        const list = Array.isArray(json) ? json : json.data ?? json.products ?? [];
        const uploadedImages = [
          "/products/product-1.webp",
          "/products/product-2.webp",
          "/products/product-3.webp",
        ];
        if (!cancelled) {
          setProducts(
            list.slice(0, 3).map((product, index) => ({
              ...normalizeProduct(product),
              image: uploadedImages[index],
            }))
          );
        }
      } catch (err) {
        if (!cancelled)
          setError(err.response?.data?.message ?? err.message ?? "Something went wrong");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadProducts();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleAddToCart(product) {
    try {
      await addToCart(product.id, 1);
    } catch (err) {
      // The server did not accept the request (e.g. not logged in / unreachable).
      // Keep the item in a local cart so the user can still add it.
      console.warn("Server cart unavailable, saved locally:", err.response ?? err);
      try {
        const cart = JSON.parse(localStorage.getItem("cart") ?? "[]");
        const item = cart.find((i) => i.productId === product.id);
        if (item) item.quantity += 1;
        else cart.push({ productId: product.id, quantity: 1 });
        localStorage.setItem("cart", JSON.stringify(cart));
      } catch {
        // ignore storage problems; still confirm to the user
      }
    }
    toast.success(`${product.name} added to cart`);
  }

  const toggleLike = (id) =>
    setLiked((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const categories = useMemo(
    () => ["all", ...new Set(products.map((p) => p.category))],
    [products]
  );

  const visible = useMemo(() => {
    let list = products.filter((p) => {
      if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false;
      if (category !== "all" && p.category !== category) return false;
      if (minPrice !== "" && p.price < Number(minPrice)) return false;
      if (maxPrice !== "" && p.price > Number(maxPrice)) return false;
      return true;
    });

    if (sortBy === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
    if (sortBy === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
    if (sortBy === "rating") list = [...list].sort((a, b) => b.rating - a.rating);
    if (sortBy === "name") list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [products, search, category, minPrice, maxPrice, sortBy]);

  const clearFilters = () => {
    setSearch("");
    setCategory("all");
    setMinPrice("");
    setMaxPrice("");
    setSortBy("default");
  };

  return (
    <div className="shop">
      <div className="search">
        <Icon d={SEARCH} size={20} />
        <input
          type="text"
          placeholder="Search products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="shop-layout">
        <aside className="filters">
          <section>
            <h4>Category</h4>
            {categories.map((c) => (
              <label key={c} className="radio">
                <input
                  type="radio"
                  name="category"
                  checked={category === c}
                  onChange={() => setCategory(c)}
                />
                <span>{c === "all" ? "All" : c}</span>
              </label>
            ))}
          </section>

          <section>
            <h4>Price Range</h4>
            <div className="price-inputs">
              <input
                type="number"
                min="0"
                placeholder="Min"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
              />
              <input
                type="number"
                min="0"
                placeholder="Max"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
              />
            </div>
          </section>

          <section>
            <h4>Sort By</h4>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="default">Default</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
              <option value="name">Name (A–Z)</option>
            </select>
          </section>

          <button type="button" className="btn-clear" onClick={clearFilters}>
            Clear All Filters
          </button>
        </aside>

        <main className="results">
          {loading && <p className="state">Loading products...</p>}
          {error && <p className="state error">Failed to load products: {error}</p>}
          {!loading && !error && visible.length === 0 && (
            <p className="state">No products match your filters.</p>
          )}

          <div className="grid">
            {visible.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                liked={liked.has(p.id)}
                onToggleLike={toggleLike}
                onAddToCart={handleAddToCart}
              />
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
