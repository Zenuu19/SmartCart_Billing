import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import BillHistory from "./components/BillHistory";
import CartTable from "./components/CartTable";
import CheckoutPanel from "./components/CheckoutPanel";
import MetricCard from "./components/MetricCard";
import StoreSetupPanel from "./components/StoreSetupPanel";
import ToastStack from "./components/ToastStack";
import { useRealtimeCart } from "./hooks/useRealtimeCart";
import {
  addItem,
  checkout,
  createRazorpayOrder,
  deleteItem,
  fetchBills,
  fetchDashboardSummary,
  fetchStoreProfile,
  fetchTrolleyIds,
  fetchTrolleyItems,
  searchCustomers,
  searchProducts,
  updateStoreProfile,
  updateQuantity,
  verifyRazorpayPayment
} from "./services/api";

function formatMoney(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(amount || 0);
}

function loadRazorpayScript() {
  if (window.Razorpay) {
    return Promise.resolve(true);
  }

  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function App() {
  const [trolleyId, setTrolleyId] = useState("TROLLEY-01");
  const [trolleyOptions, setTrolleyOptions] = useState(["TROLLEY-01"]);
  const [activeSessionId, setActiveSessionId] = useState("");
  const [summary, setSummary] = useState(null);
  const [storeProfile, setStoreProfile] = useState(null);
  const [customerSuggestions, setCustomerSuggestions] = useState([]);
  const [billFilters, setBillFilters] = useState({
    mobile: "",
    paymentStatus: ""
  });
  const [items, setItems] = useState([]);
  const [bills, setBills] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [compactMode, setCompactMode] = useState(() => {
    return localStorage.getItem("compact_mode") === "1";
  });
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [loadingItems, setLoadingItems] = useState(true);
  const [loadingBills, setLoadingBills] = useState(true);
  const [productQuery, setProductQuery] = useState("");
  const [productSuggestions, setProductSuggestions] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [quickAddingProduct, setQuickAddingProduct] = useState(false);
  const productSearchInputRef = useRef(null);
  const [newItem, setNewItem] = useState({
    itemName: "",
    barcode: "",
    category: "General",
    quantity: 1,
    unitPrice: 0
  });

  const loadSummary = useCallback(async () => {
    setLoadingSummary(true);
    try {
      const data = await fetchDashboardSummary();
      setSummary(data.metrics);
    } finally {
      setLoadingSummary(false);
    }
  }, []);

  const loadItems = useCallback(async () => {
    setLoadingItems(true);
    try {
      const data = await fetchTrolleyItems(trolleyId);
      setItems(data.items || []);
      setActiveSessionId(data.sessionId || "");
    } finally {
      setLoadingItems(false);
    }
  }, [trolleyId]);

  const loadTrolleys = useCallback(async () => {
    const data = await fetchTrolleyIds();
    const ids = (data.trolleyIds || []).filter(Boolean);

    if (ids.length === 0) {
      setTrolleyOptions(["TROLLEY-01"]);
      setTrolleyId("TROLLEY-01");
      setActiveSessionId("");
      return;
    }

    setTrolleyOptions(ids);
    setTrolleyId((current) => (ids.includes(current) ? current : ids[0]));
  }, []);

  const loadBills = useCallback(async () => {
    setLoadingBills(true);
    try {
      const data = await fetchBills(billFilters);
      setBills(data.bills || []);
    } finally {
      setLoadingBills(false);
    }
  }, [billFilters]);

  const loadStoreProfile = useCallback(async () => {
    const data = await fetchStoreProfile();
    setStoreProfile(data.profile || null);
  }, []);

  async function handleStoreSave(payload) {
    const data = await updateStoreProfile(payload);
    setStoreProfile(data.profile);
    await loadSummary();
  }

  async function handleCustomerSearch(query) {
    const data = await searchCustomers(query);
    setCustomerSuggestions(data.customers || []);
  }

  const focusProductSearch = useCallback(() => {
    window.setTimeout(() => {
      productSearchInputRef.current?.focus();
    }, 30);
  }, []);

  const addCatalogProductToCart = useCallback(async (product) => {
    if (!product || quickAddingProduct) return;

    setQuickAddingProduct(true);

    try {
      const normalizedBarcode = String(product.barcode || "").trim();
      const existing = items.find(
        (item) => String(item.barcode || "").trim() === normalizedBarcode
      );

      if (existing) {
        await updateQuantity(existing._id, Number(existing.quantity || 0) + 1);
        await loadItems();
        await loadSummary();
        showToast(`${product.name} quantity increased`, "success");
      } else {
        await addItem({
          itemName: product.name,
          barcode: product.barcode,
          category: "General",
          quantity: 1,
          unitPrice: Number(product.unitPrice || 0),
          trolleyId,
          sessionId: activeSessionId || undefined
        });

        await loadItems();
        await loadSummary();
        showToast(`${product.name} added to ${trolleyId}`, "success");
      }

      setNewItem({
        itemName: "",
        barcode: "",
        category: "General",
        quantity: 1,
        unitPrice: 0
      });
      setProductQuery("");
      setProductSuggestions([]);
      focusProductSearch();
    } finally {
      setQuickAddingProduct(false);
    }
  }, [activeSessionId, focusProductSearch, items, loadItems, loadSummary, quickAddingProduct, trolleyId]);

  function isLikelyBarcode(value) {
    return /^[0-9]{8,20}$/.test(String(value || "").trim());
  }

  const handleProductSearch = useCallback(async (query) => {
    const nextQuery = String(query || "");
    setProductQuery(nextQuery);

    if (!nextQuery.trim()) {
      setProductSuggestions([]);
      return;
    }

    setLoadingProducts(true);
    try {
      const data = await searchProducts(nextQuery);
      const products = data.products || [];
      setProductSuggestions(products);

      const normalizedQuery = nextQuery.trim();
      if (isLikelyBarcode(normalizedQuery)) {
        const exactMatch = products.find(
          (product) => String(product.barcode || "").trim() === normalizedQuery
        );

        if (exactMatch) {
          await addCatalogProductToCart(exactMatch);
        }
      }
    } finally {
      setLoadingProducts(false);
    }
  }, [addCatalogProductToCart]);

  async function handleProductSearchEnter(event) {
    if (event.key !== "Enter") return;
    event.preventDefault();

    const query = String(productQuery || "").trim();
    if (!query) return;

    const exactMatch = productSuggestions.find(
      (product) => String(product.barcode || "").trim() === query
    );

    if (exactMatch) {
      await addCatalogProductToCart(exactMatch);
      return;
    }

    const data = await searchProducts(query);
    const products = data.products || [];
    const fromFetch = products.find((product) => String(product.barcode || "").trim() === query);

    if (fromFetch) {
      await addCatalogProductToCart(fromFetch);
      return;
    }

    showToast("No exact barcode match found.", "warning");
  }

  function pickProduct(product) {
    setNewItem((prev) => ({
      ...prev,
      itemName: product.name,
      barcode: product.barcode,
      unitPrice: product.unitPrice || 0
    }));

    setProductQuery(product.name || product.barcode || "");
    setProductSuggestions([]);
    showToast(`Selected ${product.name}`, "info");
  }

  function showToast(message, type = "info") {
    const id = `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
    setToasts((prev) => [...prev, { id, message, type }]);

    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }

  function dismissToast(id) {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }

  useEffect(() => {
    localStorage.setItem("compact_mode", compactMode ? "1" : "0");
  }, [compactMode]);

  useEffect(() => {
    focusProductSearch();
  }, [focusProductSearch]);

  useEffect(() => {
    loadTrolleys();
    loadStoreProfile();
    loadSummary();
    handleCustomerSearch("");
  }, [loadStoreProfile, loadSummary, loadTrolleys]);

  useEffect(() => {
    loadBills();
  }, [loadBills]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  useRealtimeCart(
    trolleyId,
    useCallback(() => {
      loadItems();
      loadTrolleys();
      loadSummary();
    }, [loadItems, loadSummary, loadTrolleys])
  );

  const subtotal = useMemo(
    () =>
      items.reduce((sum, item) => {
        const amount = item.quantity * item.unitPrice;
        const discount = (amount * (item.discountPercent || 0)) / 100;
        return sum + (amount - discount);
      }, 0),
    [items]
  );

  async function handleQuantityChange(itemId, quantity) {
    if (!Number.isFinite(quantity) || quantity <= 0) return;
    await updateQuantity(itemId, quantity);
    await loadItems();
  }

  async function handleDelete(itemId) {
    await deleteItem(itemId);
    await loadItems();
    await loadSummary();
  }

  async function handleAddItem(event) {
    event.preventDefault();

    await addItem({
      ...newItem,
      trolleyId,
      sessionId: activeSessionId || undefined,
      quantity: Number(newItem.quantity),
      unitPrice: Number(newItem.unitPrice)
    });

    setNewItem({
      itemName: "",
      barcode: "",
      category: "General",
      quantity: 1,
      unitPrice: 0
    });
    setProductQuery("");
    setProductSuggestions([]);

    await loadItems();
    await loadSummary();
  }

  async function handleCheckout(payload) {
    if (payload.paymentMethod && payload.paymentMethod !== "CASH") {
      showToast("Use Razorpay button for online payments.", "warning");
      return;
    }

    await checkout(payload);
    await loadItems();
    await loadSummary();
    await loadBills();
    showToast("Cash bill generated successfully.", "success");
  }

  async function handleRazorpayCheckout(payload) {
    const scriptLoaded = await loadRazorpayScript();

    if (!scriptLoaded) {
      showToast("Razorpay SDK failed to load. Try again.", "error");
      return;
    }

    let orderData;

    try {
      orderData = await createRazorpayOrder(payload);
    } catch (error) {
      showToast(error?.response?.data?.message || "Unable to create Razorpay order.", "error");
      return;
    }

    const options = {
      key: orderData.keyId,
      amount: orderData.order.amount,
      currency: orderData.order.currency,
      name: orderData.store?.storeName || "Super Mart",
      description: `Payment for ${payload.trolleyId}`,
      order_id: orderData.order.id,
      prefill: {
        name: payload.customerName,
        email: payload.customerEmail,
        contact: payload.customerMobile
      },
      theme: {
        color: "#0f766e"
      },
      handler: async function onPaymentSuccess(response) {
        try {
          await verifyRazorpayPayment({
            ...payload,
            sessionId: orderData.sessionId || payload.sessionId,
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature
          });

          await loadItems();
          await loadSummary();
          await loadBills();
          showToast("Payment successful. Bill generated.", "success");
        } catch (error) {
          showToast(error?.response?.data?.message || "Payment verification failed.", "error");
        }
      }
    };

    const razorpay = new window.Razorpay(options);
    razorpay.open();
  }

  return (
    <div className={`app-shell ${compactMode ? "compact-mode" : ""}`}>
      <div className="bg-orb bg-orb-1" />
      <div className="bg-orb bg-orb-2" />

      <header className="hero">
        <div>
          <p className="eyebrow">Smart Retail Command</p>
          <h1>NovaCart Billing Studio</h1>
          <p>
            A real-time MERN billing dashboard connected directly to your trolley-based MongoDB
            cart stream.
          </p>
        </div>

        <div className="trolley-switch">
          <label htmlFor="trolley">Active Trolley</label>
          <select
            id="trolley"
            value={trolleyId}
            onChange={(e) => setTrolleyId(e.target.value)}
          >
            {trolleyOptions.map((value) => {
              return (
                <option key={value} value={value}>
                  {value}
                </option>
              );
            })}
          </select>
          <button
            type="button"
            className="ghost-btn compact-toggle"
            onClick={() => setCompactMode((prev) => !prev)}
          >
            {compactMode ? "Normal Mode" : "Compact Mode"}
          </button>
        </div>
      </header>

      <section className="metrics-grid">
        <MetricCard
          label="Active Cart Items"
          value={summary?.activeItems ?? 0}
          hint="Current items waiting for billing"
          loading={loadingSummary}
        />
        <MetricCard
          label="Billed Items"
          value={summary?.billedItems ?? 0}
          hint="Items processed into invoices"
          loading={loadingSummary}
        />
        <MetricCard
          label="Revenue"
          value={formatMoney(summary?.totalRevenue ?? 0)}
          hint="Lifetime gross collection"
          loading={loadingSummary}
        />
        <MetricCard
          label="Live Trolley Subtotal"
          value={formatMoney(subtotal)}
          hint={`For ${trolleyId}`}
          loading={loadingItems}
        />
        <MetricCard
          label="Today Revenue"
          value={formatMoney(summary?.todayRevenue ?? 0)}
          hint={`${summary?.todayBills ?? 0} bills today`}
          loading={loadingSummary}
        />
        <MetricCard
          label="Outstanding"
          value={formatMoney(summary?.outstandingAmount ?? 0)}
          hint={`${summary?.unpaidBills ?? 0} unpaid or partial`}
          loading={loadingSummary}
        />
      </section>

      <main className="content-grid">
        <div className="left-column">
          <StoreSetupPanel profile={storeProfile} onSave={handleStoreSave} />

          <section className="panel">
            <div className="panel-head">
              <h2>Quick Add Item</h2>
              <span>Add from products catalog</span>
            </div>

            <div className="product-search-wrap">
              <input
                ref={productSearchInputRef}
                placeholder="Search product by name or barcode"
                value={productQuery}
                onChange={(e) => handleProductSearch(e.target.value)}
                onKeyDown={handleProductSearchEnter}
              />
              {loadingProducts && <span className="search-note">Searching products...</span>}
              {!loadingProducts && productQuery && productSuggestions.length === 0 && (
                <span className="search-note">No matching products found.</span>
              )}
              {productSuggestions.length > 0 && (
                <div className="product-suggestions">
                  {productSuggestions.slice(0, 6).map((product) => (
                    <button
                      type="button"
                      key={product._id}
                      className="product-option"
                      onClick={() => pickProduct(product)}
                    >
                      <strong>{product.name}</strong>
                      <span>{product.barcode}</span>
                      <span>Rs {Number(product.unitPrice || 0).toFixed(2)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <form className="quick-form" onSubmit={handleAddItem}>
              <input
                placeholder="Item Name"
                value={newItem.itemName}
                onChange={(e) => setNewItem((prev) => ({ ...prev, itemName: e.target.value }))}
                required
              />
              <input
                placeholder="Barcode"
                value={newItem.barcode}
                onChange={(e) => setNewItem((prev) => ({ ...prev, barcode: e.target.value }))}
              />
              <input
                placeholder="Category"
                value={newItem.category}
                onChange={(e) => setNewItem((prev) => ({ ...prev, category: e.target.value }))}
              />
              <input
                placeholder="Qty"
                type="number"
                min="1"
                value={newItem.quantity}
                onChange={(e) => setNewItem((prev) => ({ ...prev, quantity: e.target.value }))}
                required
              />
              <input
                placeholder="Unit Price"
                type="number"
                min="0"
                value={newItem.unitPrice}
                onChange={(e) => setNewItem((prev) => ({ ...prev, unitPrice: e.target.value }))}
                required
              />
              <button className="primary-btn" type="submit">
                Add Item
              </button>
            </form>
          </section>

          <CartTable
            items={items}
            onQtyChange={handleQuantityChange}
            onDelete={handleDelete}
            loading={loadingItems}
          />
          <BillHistory
            bills={bills}
            filters={billFilters}
            onFiltersChange={setBillFilters}
            loading={loadingBills}
          />
        </div>

        <CheckoutPanel
          trolleyId={trolleyId}
          sessionId={activeSessionId}
          items={items}
          storeProfile={storeProfile}
          customerSuggestions={customerSuggestions}
          onCustomerSearch={handleCustomerSearch}
          onCheckout={handleCheckout}
          onRazorpayCheckout={handleRazorpayCheckout}
        />
      </main>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
