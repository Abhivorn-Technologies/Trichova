export interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

export interface RazorpayFailedResponse {
  error: {
    code?: string;
    description?: string;
    source?: string;
    step?: string;
    reason?: string;
    metadata?: {
      order_id?: string;
      payment_id?: string;
    };
  };
}

interface RazorpayInstance {
  open: () => void;
  on: (
    event: "payment.failed",
    handler: (response: RazorpayFailedResponse) => void
  ) => void;
}

interface RazorpayConstructor {
  new (options: Record<string, unknown>): RazorpayInstance;
}

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor;
  }
}

export interface CheckoutParams {
  amountPaise: number;
  currency?: string;
  receipt?: string;
  description?: string;
  customer: {
    name: string;
    email?: string;
    phone: string;
  };
  booking?: {
    concern?: string;
    message?: string;
    source?: string;
  };
  onSuccess: (result: {
    orderId: string;
    paymentId: string;
  }) => void | Promise<void>;
  onError: (message: string) => void;
  onDismiss?: () => void;
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(false);
      return;
    }

    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );

    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)), {
        once: true,
      });
      existing.addEventListener("error", () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export async function initiateRazorpayCheckout({
  amountPaise,
  currency = "INR",
  receipt,
  description = "Priority Doctor Hair Consultation",
  customer,
  booking,
  onSuccess,
  onError,
  onDismiss,
}: CheckoutParams): Promise<void> {
  const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  if (!keyId) {
    onError("Payment gateway key is not configured.");
    return;
  }

  const loaded = await loadRazorpayScript();
  if (!loaded || !window.Razorpay) {
    onError("Unable to load Razorpay Checkout. Please check your connection and try again.");
    return;
  }

  let orderData: { order_id: string; amount: number; currency: string };
  try {
    const orderRes = await fetch("/api/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: amountPaise,
        currency,
        receipt,
      }),
    });

    const json = await orderRes.json();
    if (!orderRes.ok || !json.order_id) {
      onError(json.error || "Failed to initialize payment order.");
      return;
    }

    orderData = json;
  } catch {
    onError("Network error while creating payment order. Please try again.");
    return;
  }

  const options: Record<string, unknown> = {
    key: keyId,
    amount: orderData.amount,
    currency: orderData.currency,
    name: "Trichova Hair Studio",
    description,
    order_id: orderData.order_id,
    prefill: {
      name: customer.name,
      email: customer.email || undefined,
      contact: customer.phone,
    },
    theme: {
      color: "#C5A059",
    },
    modal: {
      ondismiss: () => {
        if (onDismiss) {
          onDismiss();
        } else {
          onError("Payment was cancelled. You can try again anytime.");
        }
      },
    },
    handler: async (response: RazorpaySuccessResponse) => {
      try {
        const verifyRes = await fetch("/api/verify-payment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            booking: {
              name: customer.name,
              phone: customer.phone,
              email: customer.email,
              concern: booking?.concern,
              message: booking?.message,
              source: booking?.source,
            },
          }),
        });

        const verifyJson = await verifyRes.json();
        if (!verifyRes.ok || !verifyJson.verified) {
          onError(verifyJson.error || "Payment verification failed. Please contact support.");
          return;
        }

        await onSuccess({
          orderId: response.razorpay_order_id,
          paymentId: response.razorpay_payment_id,
        });
      } catch {
        onError("Network error while verifying payment. Please contact support.");
      }
    },
  };

  const rzp = new window.Razorpay(options);
  rzp.on("payment.failed", (response: RazorpayFailedResponse) => {
    const reason =
      response?.error?.description ||
      response?.error?.reason ||
      "Payment failed. Please try again.";
    onError(reason);
  });

  rzp.open();
}
