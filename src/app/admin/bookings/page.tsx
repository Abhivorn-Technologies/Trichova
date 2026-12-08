import React from "react";
import Link from "next/link";
import { getEnquiries } from "@/lib/actions/enquiry";
import { CalendarCheck, IndianRupee, Clock, FileText, Phone, Mail } from "lucide-react";
import AdminLogoutButton from "@/components/admin/AdminLogoutButton";
import BookingStatusSelect from "@/components/admin/BookingStatusSelect";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Consultation Bookings | Trichova Admin",
};

interface EnquiryRecord {
  _id: string;
  name: string;
  phone: string;
  email?: string;
  concern?: string;
  message?: string;
  source?: string;
  status?: "new" | "contacted" | "converted" | "closed";
  createdAt: string;
}

export default async function AdminBookingsPage() {
  const result = await getEnquiries();
  const allEnquiries: EnquiryRecord[] = result.success ? result.enquiries || [] : [];
  const bookings = allEnquiries.filter(
    (b) =>
      b.source?.toLowerCase().includes("razorpay") ||
      b.message?.includes("Payment ID:")
  );

  const paidCount = bookings.length;
  const newCount = bookings.filter((b) => (b.status || "new") === "new").length;

  return (
    <main className="h-screen max-h-screen bg-slate-950 text-slate-100 pt-6 pb-6 overflow-hidden flex flex-col">
      <div className="w-[97%] mx-auto px-2 sm:px-4 flex flex-col flex-1 h-full min-h-0">
        {/* Header */}
        <div className="shrink-0 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-800">
          <div>
            <span className="text-xs font-semibold text-amber-500 uppercase tracking-widest">
              Admin Portal
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
              Consultation Bookings
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              View patient consultation bookings and verified Razorpay payment references.
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/admin/blogs"
              className="inline-flex items-center gap-1.5 sm:gap-2 bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs md:text-sm px-3 py-1.5 sm:px-4 sm:py-2 md:px-5 md:py-2.5 rounded-full transition-all border border-slate-700"
            >
              <FileText className="w-3.5 h-3.5 md:w-4 md:h-4" /> Blog Management
            </Link>
            <Link
              href="/admin/bookings"
              className="inline-flex items-center gap-1.5 sm:gap-2 bg-amber-500/15 text-amber-300 font-semibold text-xs md:text-sm px-3 py-1.5 sm:px-4 sm:py-2 md:px-5 md:py-2.5 rounded-full border border-amber-500/30"
            >
              <CalendarCheck className="w-3.5 h-3.5 md:w-4 md:h-4" /> Consultations
            </Link>
            <AdminLogoutButton />
          </div>
        </div>

        {/* Stats Row */}
        <div className="shrink-0 grid grid-cols-3 gap-2 sm:gap-6 mb-4 sm:mb-6">
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl sm:rounded-2xl p-2.5 sm:p-5 flex items-center gap-2 sm:gap-4">
            <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center shrink-0">
              <CalendarCheck className="w-4 h-4 sm:w-6 sm:h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] sm:text-xs text-slate-400 font-medium truncate">
                Total Bookings
              </p>
              <h3 className="text-base sm:text-2xl font-bold text-white">{bookings.length}</h3>
            </div>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-xl sm:rounded-2xl p-2.5 sm:p-5 flex items-center gap-2 sm:gap-4">
            <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center shrink-0">
              <IndianRupee className="w-4 h-4 sm:w-6 sm:h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] sm:text-xs text-slate-400 font-medium truncate">
                Paid Consultations
              </p>
              <h3 className="text-base sm:text-2xl font-bold text-white">{paidCount}</h3>
            </div>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-xl sm:rounded-2xl p-2.5 sm:p-5 flex items-center gap-2 sm:gap-4">
            <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4 sm:w-6 sm:h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] sm:text-xs text-slate-400 font-medium truncate">
                New / Pending
              </p>
              <h3 className="text-base sm:text-2xl font-bold text-white">{newCount}</h3>
            </div>
          </div>
        </div>

        {/* Table Container */}
        <div className="flex-1 min-h-0 bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden flex flex-col">
          {bookings.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
              <CalendarCheck className="w-12 h-12 text-slate-600 mb-3" />
              <h3 className="text-lg font-semibold text-white">No bookings yet</h3>
              <p className="text-sm text-slate-400 mt-1">
                Completed consultation bookings will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="flex-1 overflow-auto">
              <table className="w-full min-w-[768px] text-left text-sm text-slate-300 border-collapse">
                <thead className="sticky top-0 z-20 bg-slate-950 text-xs uppercase tracking-wider text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-4 px-6 bg-slate-950">Patient</th>
                    <th className="py-4 px-6 bg-slate-950">Concern</th>
                    <th className="py-4 px-6 bg-slate-950">Payment &amp; Notes</th>
                    <th className="py-4 px-6 bg-slate-950">Date</th>
                    <th className="py-4 px-6 text-right bg-slate-950">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-sm">
                  {bookings.map((booking) => {
                    const isPaid =
                      booking.source?.toLowerCase().includes("razorpay") ||
                      booking.message?.includes("Payment ID:");
                    const paymentIdMatch = booking.message?.match(/Payment ID:\s*([^\s|]+)/);
                    const orderIdMatch = booking.message?.match(/Order ID:\s*([^\s|]+)/);
                    const customNote = booking.message
                      ?.replace(/\s*\|?\s*Paid INR 499\s*\|\s*Payment ID:\s*[^\s|]+\s*\|\s*Order ID:\s*[^\s|]+/, "")
                      .trim();
                    return (
                      <tr key={booking._id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="py-4 px-6 align-middle">
                          <div className="font-semibold text-white">{booking.name}</div>
                          <div className="flex items-center gap-1.5 text-xs text-slate-300 mt-1">
                            <Phone className="w-3 h-3 text-amber-400 shrink-0" />
                            <span>{booking.phone}</span>
                          </div>
                          {booking.email && (
                            <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-0.5">
                              <Mail className="w-3 h-3 text-slate-500 shrink-0" />
                              <span>{booking.email}</span>
                            </div>
                          )}
                        </td>
                        <td className="py-4 px-6 align-middle text-slate-200">
                          <span className="inline-block px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-xs font-medium whitespace-nowrap">
                            {booking.concern || "General Consultation"}
                          </span>
                        </td>
                        <td className="py-4 px-6 align-middle">
                          <div className="flex flex-col items-start gap-1">
                            {isPaid && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold">
                                Paid ₹499
                              </span>
                            )}
                            {paymentIdMatch && (
                              <div className="text-xs text-slate-300 font-mono">
                                <span className="text-slate-500">Payment:</span> {paymentIdMatch[1]}
                              </div>
                            )}
                            {orderIdMatch && (
                              <div className="text-xs text-slate-400 font-mono">
                                <span className="text-slate-500">Order:</span> {orderIdMatch[1]}
                              </div>
                            )}
                            {customNote && (
                              <div className="text-xs text-slate-300 mt-0.5">{customNote}</div>
                            )}
                            {!paymentIdMatch && !orderIdMatch && !customNote && (
                              <div className="text-xs text-slate-400">{booking.message || "—"}</div>
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-6 align-middle text-xs text-slate-400 whitespace-nowrap">
                          {new Date(booking.createdAt).toLocaleString("en-IN", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </td>
                        <td className="py-4 px-6 align-middle text-right">
                          <BookingStatusSelect
                            id={booking._id}
                            initialStatus={booking.status || "new"}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
