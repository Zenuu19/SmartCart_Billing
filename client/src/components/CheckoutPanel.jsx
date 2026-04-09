import { useEffect, useMemo, useState } from "react";

export default function CheckoutPanel({
  trolleyId,
  sessionId,
  items,
  storeProfile,
  customerSuggestions,
  onCustomerSearch,
  onCheckout,
  onRazorpayCheckout
}) {
  const [cashierName, setCashierName] = useState("Admin");
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [paymentReference, setPaymentReference] = useState("");
  const [customerName, setCustomerName] = useState("Walk-in Customer");
  const [customerMobile, setCustomerMobile] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [extraDiscountPercent, setExtraDiscountPercent] = useState(0);
  const [customerPaid, setCustomerPaid] = useState(0);

  const taxPercent = Number(storeProfile?.taxPercent ?? 5);

  const subtotal = useMemo(
    () =>
      items.reduce((sum, item) => {
        const amount = item.quantity * item.unitPrice;
        const discount = (amount * (item.discountPercent || 0)) / 100;
        return sum + (amount - discount);
      }, 0),
    [items]
  );

  const discountAmount = (subtotal * extraDiscountPercent) / 100;
  const taxable = subtotal - discountAmount;
  const tax = (taxable * taxPercent) / 100;
  const unrounded = taxable + tax;
  const total = Math.round(unrounded);
  const roundOff = total - unrounded;
  const changeReturn = Math.max(0, Number(customerPaid || 0) - total);
  const dueAmount = Math.max(0, total - customerPaid);
  const isOnlinePayment = paymentMethod !== "CASH";

  useEffect(() => {
    if (paymentMethod === "CASH") {
      setCustomerPaid(total);
    }
  }, [paymentMethod, total]);

  function selectCustomer(customer) {
    setCustomerName(customer.name || "Walk-in Customer");
    setCustomerMobile(customer.mobile || "");
    setCustomerEmail(customer.email || "");
  }

  return (
    <section className="panel checkout-panel">
      <div className="panel-head">
        <h2>Checkout</h2>
        <span>{sessionId ? `Session ${sessionId}` : `Trolley ${trolleyId}`}</span>
      </div>

      <div className="grid-2">
        <label>
          Cashier Name
          <input value={cashierName} onChange={(e) => setCashierName(e.target.value)} />
        </label>
        <label>
          Customer Name
          <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
        </label>
        <label>
          Customer Mobile
          <input
            value={customerMobile}
            onChange={(e) => {
              const value = e.target.value;
              setCustomerMobile(value);
              onCustomerSearch(value);
            }}
            placeholder="10 digit mobile"
          />
        </label>
        <label>
          Customer Email
          <input
            type="email"
            value={customerEmail}
            onChange={(e) => setCustomerEmail(e.target.value)}
          />
        </label>
        <label>
          Payment Method
          <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
            <option value="CASH">Cash</option>
            <option value="RAZORPAY">Razorpay</option>
          </select>
        </label>
        <label>
          Payment Reference
          <input
            value={paymentReference}
            onChange={(e) => setPaymentReference(e.target.value)}
            placeholder="Txn ID / Card Ref"
          />
        </label>
        <label>
          Extra Discount %
          <input
            type="number"
            min="0"
            max="100"
            value={extraDiscountPercent}
            onChange={(e) => setExtraDiscountPercent(Number(e.target.value || 0))}
          />
        </label>
        {!isOnlinePayment && (
          <label>
            Customer Paid
            <input
              type="number"
              min="0"
              value={customerPaid}
              onChange={(e) => setCustomerPaid(Number(e.target.value || 0))}
            />
          </label>
        )}
        <label className="full-span">
          Bill Notes
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Delivery note, offer, or custom message"
          />
        </label>
      </div>

      {customerSuggestions.length > 0 && (
        <div className="suggestions-wrap">
          {customerSuggestions.slice(0, 4).map((customer) => (
            <button
              type="button"
              key={customer._id}
              className="chip-btn"
              onClick={() => selectCustomer(customer)}
            >
              {customer.name} ({customer.mobile})
            </button>
          ))}
        </div>
      )}

      <div className="bill-preview">
        <p><span>Subtotal</span><strong>Rs {subtotal.toFixed(2)}</strong></p>
        <p><span>Discount</span><strong>- Rs {discountAmount.toFixed(2)}</strong></p>
        <p><span>GST ({taxPercent}%)</span><strong>Rs {tax.toFixed(2)}</strong></p>
        <p><span>Round Off</span><strong>Rs {roundOff.toFixed(2)}</strong></p>
        <p><span>Paid</span><strong>Rs {Number(customerPaid || 0).toFixed(2)}</strong></p>
        <p><span>Due</span><strong>Rs {dueAmount.toFixed(2)}</strong></p>
        <p><span>Return To Customer</span><strong>Rs {changeReturn.toFixed(2)}</strong></p>
        <p><span>Loyalty Points</span><strong>{Math.floor(total / 100)}</strong></p>
        <p className="grand"><span>Grand Total</span><strong>Rs {total.toFixed(2)}</strong></p>
      </div>

      {isOnlinePayment && (
        <p className="payment-note">
          Bill will be generated only after successful Razorpay payment verification.
        </p>
      )}

      <div className="checkout-actions">
        {isOnlinePayment ? (
          <button
            className="primary-btn"
            type="button"
            disabled={items.length === 0}
            onClick={() =>
              onRazorpayCheckout({
                trolleyId,
                sessionId,
                customerName,
                customerMobile,
                customerEmail,
                cashierName,
                paymentMethod,
                paymentReference,
                notes,
                extraDiscountPercent
              })
            }
          >
            Pay With Razorpay & Generate Bill
          </button>
        ) : (
          <button
            className="primary-btn"
            disabled={items.length === 0 || Number(customerPaid || 0) < Number(total || 0)}
            onClick={() =>
              onCheckout({
                trolleyId,
                sessionId,
                customerName,
                customerMobile,
                customerEmail,
                cashierName,
                paymentMethod,
                paymentReference,
                notes,
                extraDiscountPercent,
                customerPaid
              })
            }
          >
            Generate Bill
          </button>
        )}
      </div>
    </section>
  );
}
