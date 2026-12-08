import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { connectToDatabase } from "@/lib/db/mongodb";
import Enquiry from "@/lib/db/models/Enquiry";

interface VerifyPaymentBody {
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
  booking?: {
    name?: string;
    phone?: string;
    email?: string;
    concern?: string;
    message?: string;
    source?: string;
  };
}

export async function POST(request: NextRequest) {
  try {
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keySecret) {
      return NextResponse.json(
        { error: "Razorpay secret key is not configured on the server." },
        { status: 500 }
      );
    }

    let body: VerifyPaymentBody;
    try {
      body = (await request.json()) as VerifyPaymentBody;
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;

    if (
      typeof razorpay_order_id !== "string" ||
      typeof razorpay_payment_id !== "string" ||
      typeof razorpay_signature !== "string" ||
      !razorpay_order_id.trim() ||
      !razorpay_payment_id.trim() ||
      !razorpay_signature.trim()
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required fields: razorpay_order_id, razorpay_payment_id, razorpay_signature.",
        },
        { status: 400 }
      );
    }

    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const expectedBuffer = Buffer.from(expectedSignature, "utf8");
    const actualBuffer = Buffer.from(razorpay_signature, "utf8");

    const isValid =
      expectedBuffer.length === actualBuffer.length &&
      crypto.timingSafeEqual(expectedBuffer, actualBuffer);

    if (!isValid) {
      return NextResponse.json(
        {
          success: false,
          verified: false,
          error: "Payment signature verification failed.",
        },
        { status: 400 }
      );
    }

    let bookingId: string | null = null;
    if (body.booking?.name && body.booking?.phone) {
      try {
        await connectToDatabase();
        const notePrefix = body.booking.message?.trim()
          ? `${body.booking.message.trim()} | `
          : "";
        const enquiry = await Enquiry.create({
          name: body.booking.name.trim(),
          phone: body.booking.phone.trim(),
          email: body.booking.email?.trim() || "",
          concern: body.booking.concern?.trim() || "General Consultation",
          message: `${notePrefix}Paid INR 499 | Payment ID: ${razorpay_payment_id} | Order ID: ${razorpay_order_id}`,
          source: body.booking.source || "Priority Consultation (Razorpay)",
          status: "new",
        });
        bookingId = enquiry._id.toString();
        revalidatePath("/admin/bookings");
      } catch (dbError) {
        console.error("Failed to save verified booking to MongoDB:", dbError);
      }
    }

    return NextResponse.json(
      {
        success: true,
        verified: true,
        order_id: razorpay_order_id,
        payment_id: razorpay_payment_id,
        booking_id: bookingId,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("Razorpay verify-payment error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to verify payment signature." },
      { status: 500 }
    );
  }
}
