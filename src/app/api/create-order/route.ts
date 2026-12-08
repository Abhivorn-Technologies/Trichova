import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";

interface CreateOrderBody {
  amount?: number;
  currency?: string;
  receipt?: string;
}

export async function POST(request: NextRequest) {
  try {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      return NextResponse.json(
        { error: "Razorpay credentials are not configured on the server." },
        { status: 500 }
      );
    }

    let body: CreateOrderBody;
    try {
      body = (await request.json()) as CreateOrderBody;
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const amount = Number(body.amount);
    const currency = (body.currency || "INR").toUpperCase();
    const receipt = body.receipt || `rcpt_${Date.now()}`;

    if (!Number.isFinite(amount) || amount < 100) {
      return NextResponse.json(
        { error: "Amount must be at least 100 paise (INR 1.00)." },
        { status: 400 }
      );
    }

    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const order = await razorpay.orders.create({
      amount: Math.round(amount),
      currency,
      receipt,
    });

    return NextResponse.json(
      {
        order_id: order.id,
        amount: order.amount,
        currency: order.currency,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    const err = error as {
      statusCode?: number;
      error?: { description?: string; code?: string };
      message?: string;
    };

    if (err?.statusCode === 401) {
      return NextResponse.json(
        { error: err?.error?.description || "Razorpay authentication failed." },
        { status: 401 }
      );
    }

    console.error("Razorpay create-order error:", error);
    return NextResponse.json(
      { error: err?.error?.description || err?.message || "Failed to create Razorpay order." },
      { status: 500 }
    );
  }
}
