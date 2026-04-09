import { useEffect, useState } from "react";

const initialProfile = {
  storeName: "",
  branchName: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  postalCode: "",
  phone: "",
  email: "",
  gstin: "",
  invoicePrefix: "INV",
  taxPercent: 5,
  currencyCode: "INR",
  footerMessage: "",
  returnPolicy: ""
};

export default function StoreSetupPanel({ profile, onSave }) {
  const [form, setForm] = useState(initialProfile);

  useEffect(() => {
    if (profile) {
      setForm({ ...initialProfile, ...profile });
    }
  }, [profile]);

  async function handleSubmit(event) {
    event.preventDefault();
    await onSave({
      ...form,
      taxPercent: Number(form.taxPercent || 0)
    });
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Store Setup</h2>
        <span>Appears on receipt</span>
      </div>

      <form className="store-form" onSubmit={handleSubmit}>
        <input
          placeholder="Store Name"
          value={form.storeName}
          onChange={(e) => setForm((prev) => ({ ...prev, storeName: e.target.value }))}
          required
        />
        <input
          placeholder="Branch Name"
          value={form.branchName}
          onChange={(e) => setForm((prev) => ({ ...prev, branchName: e.target.value }))}
        />
        <input
          placeholder="Address Line 1"
          value={form.addressLine1}
          onChange={(e) => setForm((prev) => ({ ...prev, addressLine1: e.target.value }))}
        />
        <input
          placeholder="Address Line 2"
          value={form.addressLine2}
          onChange={(e) => setForm((prev) => ({ ...prev, addressLine2: e.target.value }))}
        />
        <input
          placeholder="City"
          value={form.city}
          onChange={(e) => setForm((prev) => ({ ...prev, city: e.target.value }))}
        />
        <input
          placeholder="State"
          value={form.state}
          onChange={(e) => setForm((prev) => ({ ...prev, state: e.target.value }))}
        />
        <input
          placeholder="Postal Code"
          value={form.postalCode}
          onChange={(e) => setForm((prev) => ({ ...prev, postalCode: e.target.value }))}
        />
        <input
          placeholder="Phone"
          value={form.phone}
          onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
        />
        <input
          placeholder="Email"
          value={form.email}
          onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
        />
        <input
          placeholder="GSTIN"
          value={form.gstin}
          onChange={(e) => setForm((prev) => ({ ...prev, gstin: e.target.value.toUpperCase() }))}
        />
        <input
          placeholder="Invoice Prefix"
          value={form.invoicePrefix}
          onChange={(e) => setForm((prev) => ({ ...prev, invoicePrefix: e.target.value.toUpperCase() }))}
        />
        <input
          type="number"
          min="0"
          max="30"
          placeholder="Tax %"
          value={form.taxPercent}
          onChange={(e) => setForm((prev) => ({ ...prev, taxPercent: e.target.value }))}
        />
        <input
          placeholder="Currency Code"
          value={form.currencyCode}
          maxLength={3}
          onChange={(e) => setForm((prev) => ({ ...prev, currencyCode: e.target.value.toUpperCase() }))}
        />
        <input
          placeholder="Footer Message"
          value={form.footerMessage}
          onChange={(e) => setForm((prev) => ({ ...prev, footerMessage: e.target.value }))}
        />
        <input
          placeholder="Return Policy"
          value={form.returnPolicy}
          onChange={(e) => setForm((prev) => ({ ...prev, returnPolicy: e.target.value }))}
        />

        <button className="primary-btn" type="submit">Save Store Profile</button>
      </form>
    </section>
  );
}
