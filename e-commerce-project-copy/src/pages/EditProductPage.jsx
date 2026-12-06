import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { getProduct, updateProduct } from "../APIS/products.api";
import { normalizeProduct, buildProductPayload, CATEGORIES } from "../utils/product";
import "./ProductsPage.css";
import "./EditProductPage.css";

const Icon = ({ d, size = 18 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={d} />
  </svg>
);
const IMG_PLUS = "M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7M16 5h6M19 2v6M21 15l-5-5L5 21M8.5 8.5h.01";
const CLOSE = "M18 6L6 18M6 6l12 12";
const BACK = "M19 12H5M12 19l-7-7 7-7";

let uid = 0;
const nextKey = () => `img-${++uid}`;

export default function EditProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [product, setProduct] = useState(location.state?.product ?? null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (product) return;
    let cancelled = false;
    getProduct(id)
      .then(({ data }) => {
        if (!cancelled) setProduct(normalizeProduct(data?.data ?? data?.product ?? data));
      })
      .catch((err) => {
        if (!cancelled) setError(err.response?.data?.message ?? err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [id, product]);

  if (error) return <div className="edit-page"><p className="state error">Failed to load product: {error}</p></div>;
  if (!product) return <div className="edit-page"><p className="state">Loading product...</p></div>;

  return <EditForm key={product.id} product={product} onDone={() => navigate("/")} />;
}

function EditForm({ product, onDone }) {
  const fileInput = useRef(null);
  const initialImages = product.images.length
    ? product.images
    : product.image
      ? [product.image]
      : [];
  const [gallery, setGallery] = useState(() =>
    initialImages.map((src) => ({ key: nextKey(), src, file: null }))
  );

  const categories = CATEGORIES.some((c) => c.toLowerCase() === String(product.category).toLowerCase())
    ? CATEGORIES
    : [product.category, ...CATEGORIES];

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      name: product.name,
      shortDescription: product.shortDescription,
      description: product.description,
      price: product.price,
      discountPrice: product.discountPrice,
      stock: product.stock,
      sku: product.sku,
      category:
        categories.find((c) => c.toLowerCase() === String(product.category).toLowerCase()) ??
        categories[0],
      subcategory: product.subcategory,
      brand: product.brand,
    },
  });

  const galleryRef = useRef(gallery);
  useEffect(() => {
    galleryRef.current = gallery;
  }, [gallery]);
  useEffect(
    () => () =>
      galleryRef.current.forEach((g) => g.file && URL.revokeObjectURL(g.src)),
    []
  );

  const addFiles = (e) => {
    const files = [...e.target.files];
    e.target.value = "";
    setGallery((prev) => [
      ...prev,
      ...files.map((file) => ({ key: nextKey(), src: URL.createObjectURL(file), file })),
    ]);
  };

  const removeImage = (key) =>
    setGallery((prev) => {
      const item = prev.find((g) => g.key === key);
      if (item?.file) URL.revokeObjectURL(item.src);
      return prev.filter((g) => g.key !== key);
    });

  async function onSubmit(values) {
    const fields = {
      name: values.name.trim(),
      shortDescription: values.shortDescription.trim(),
      description: values.description.trim(),
      price: values.price,
      discountPrice: values.discountPrice,
      stock: values.stock,
      sku: values.sku.trim(),
      category: values.category,
      subcategory: values.subcategory.trim(),
      brand: values.brand.trim(),
    };
    const payload = buildProductPayload(fields, gallery);

    try {
      await updateProduct(product.id, payload);
      toast.success(`${fields.name} updated`);
      onDone();
    } catch (err) {
      toast.error(err.response?.data?.message ?? err.message ?? "Something went wrong");
    }
  }

  const num = { valueAsNumber: true };

  return (
    <div className="edit-page">
      <header className="edit-hero">
        <button type="button" className="edit-back" onClick={onDone} aria-label="Back to products">
          <Icon d={BACK} />
        </button>
        <div>
          <p className="edit-eyebrow">EDIT PRODUCT</p>
          <h1>{product.name}</h1>
        </div>
      </header>

      <form className="edit-grid" onSubmit={handleSubmit(onSubmit)} noValidate>
        <section className="edit-panel gallery-panel">
          <div className="panel-head">
            <span className="panel-ico"><Icon d={IMG_PLUS} size={22} /></span>
            <div>
              <h2>Product Gallery</h2>
              <p>Keep existing images, add new ones, or remove selected assets before saving.</p>
            </div>
          </div>

          {gallery.length > 0 && (
            <div className="gallery">
              {gallery.map((g, i) => (
                <figure key={g.key} className="gallery-item">
                  <img src={g.src} alt={`Image ${i + 1}`} />
                  <button
                    type="button"
                    className="gallery-x"
                    onClick={() => removeImage(g.key)}
                    aria-label={`Remove image ${i + 1}`}
                  >
                    <Icon d={CLOSE} size={14} />
                  </button>
                  <figcaption>IMAGE {i + 1}{g.file ? " · NEW" : ""}</figcaption>
                </figure>
              ))}
            </div>
          )}

          <button type="button" className="dropzone" onClick={() => fileInput.current.click()}>
            <Icon d={IMG_PLUS} size={26} />
            <strong>Add more images</strong>
            <span>PNG, JPG, WEBP • multiple files supported</span>
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple
            hidden
            onChange={addFiles}
          />
        </section>

        <section className="edit-panel form-panel">
          <label className="e-field">
            <span>Product Name</span>
            <input type="text" {...register("name", { required: "Name is required" })} />
            {errors.name && <em>{errors.name.message}</em>}
          </label>

          <label className="e-field">
            <span>Short Description</span>
            <input type="text" {...register("shortDescription")} />
          </label>

          <label className="e-field">
            <span>Description</span>
            <textarea rows="6" {...register("description")} />
          </label>

          <div className="e-row">
            <label className="e-field">
              <span>Price</span>
              <input
                type="number"
                min="0"
                step="any"
                {...register("price", { ...num, required: "Price is required", min: { value: 0, message: "Must be 0 or more" } })}
              />
              {errors.price && <em>{errors.price.message}</em>}
            </label>
            <label className="e-field">
              <span>Discount Price</span>
              <input
                type="number"
                min="0"
                step="any"
                {...register("discountPrice", {
                  setValueAs: (v) => (v === "" || v == null ? "" : Number(v)),
                })}
              />
            </label>
          </div>

          <div className="e-row">
            <label className="e-field">
              <span>Stock</span>
              <input
                type="number"
                min="0"
                step="1"
                {...register("stock", { ...num, required: "Stock is required", min: { value: 0, message: "Must be 0 or more" } })}
              />
              {errors.stock && <em>{errors.stock.message}</em>}
            </label>
            <label className="e-field">
              <span>SKU</span>
              <input type="text" {...register("sku")} />
            </label>
          </div>

          <div className="e-row">
            <label className="e-field">
              <span>Category</span>
              <select {...register("category")}>
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="e-field">
              <span>Subcategory</span>
              <input type="text" {...register("subcategory")} />
            </label>
          </div>

          <label className="e-field">
            <span>Brand</span>
            <input type="text" {...register("brand")} />
          </label>

          <div className="edit-actions">
            <button type="button" className="btn-ghost" onClick={onDone}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}
