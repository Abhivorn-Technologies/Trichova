"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, CheckCircle2, CreditCard, AlertCircle, ShieldCheck, Lock, ChevronDown } from "lucide-react";
import { sendEnquiryEmail } from "@/lib/emailjs";
import { initiateRazorpayCheckout } from "@/lib/razorpay";

const CONSULTATION_FEE_PAISE = 49900; // INR 499

const concerns = [
  "Receding Hairline",
  "Crown Thinning",
  "Diffuse Hair Loss",
  "Full Baldness",
  "Patchy Beard",
  "Female Hair Loss",
  "Hairline Redesign",
  "Post-Partum Hair Loss",
  "Other",
];

export default function BookingModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    concern: "",
    message: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [paymentId, setPaymentId] = useState<string | null>(null);

  useEffect(() => {
    const handleOpen = () => setIsOpen(true);
    window.addEventListener("open-booking-modal", handleOpen);
    
    // Support hash based opening
    if (window.location.hash === "#book") {
      setIsOpen(true);
      window.history.replaceState(null, "", window.location.pathname);
    }
    
    const handleHashChange = () => {
      if (window.location.hash === "#book") {
        setIsOpen(true);
        window.history.replaceState(null, "", window.location.pathname);
      }
    };
    window.addEventListener("hashchange", handleHashChange);

    return () => {
      window.removeEventListener("open-booking-modal", handleOpen);
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, []);

  // Prevent scrolling when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
      // Reset form if closed
      setTimeout(() => {
        if (submitted) {
          setSubmitted(false);
          setPaymentId(null);
          setErrorMessage(null);
          setFormData({ name: "", phone: "", email: "", concern: "", message: "" });
        }
      }, 300);
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen, submitted]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    await initiateRazorpayCheckout({
      amountPaise: CONSULTATION_FEE_PAISE,
      currency: "INR",
      receipt: `modal_consult_${Date.now()}`,
      description: "Priority Doctor Hair Consultation (INR 499)",
      customer: {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
      },
      booking: {
        concern: formData.concern,
        message: formData.message,
        source: "Booking Modal Priority (Razorpay)",
      },
      onSuccess: ({ paymentId: verifiedPaymentId, orderId }) => {
        setPaymentId(verifiedPaymentId);
        setSubmitted(true);
        setLoading(false);

        const payload = {
          ...formData,
          message: `Paid INR 499 | Payment ID: ${verifiedPaymentId} | Order ID: ${orderId}`,
          source: "Booking Modal Priority (Razorpay)",
        };
        void sendEnquiryEmail(payload).catch((err) => {
          console.error("Post-payment EmailJS error:", err);
        });
      },
      onError: (msg) => {
        setErrorMessage(msg);
        setLoading(false);
      },
      onDismiss: () => {
        setErrorMessage("Payment modal was closed before completion.");
        setLoading(false);
      },
    });
  };

  const close = () => setIsOpen(false);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
            className="fixed inset-0 bg-navy-950/80 backdrop-blur-sm z-[100]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, x: "-50%", y: "-45%" }}
            animate={{ opacity: 1, scale: 1, x: "-50%", y: "-50%" }}
            exit={{ opacity: 0, scale: 0.95, x: "-50%", y: "-45%" }}
            className="fixed left-1/2 top-1/2 w-full max-w-md max-h-[95vh] z-[101] px-4"
          >
            <div className="relative bg-gradient-premium-dark rounded-3xl p-5 md:p-6 shadow-2xl border border-gold/20 overflow-hidden">
              {/* Decorative backgrounds */}
              <div className="absolute inset-0 bg-mesh-pattern opacity-10" />
              <div className="orb orb-gold absolute" style={{ width: "300px", height: "300px", top: "-100px", right: "-100px", opacity: 0.15 }} />
              
              <button
                onClick={close}
                className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition-colors z-20"
              >
                <X size={20} />
              </button>

              <div className="relative z-10">
                {submitted ? (
                  <div className="text-center py-10">
                    <div className="w-20 h-20 rounded-full bg-gold/20 border border-gold/30 flex items-center justify-center mx-auto mb-6">
                      <CheckCircle2 size={40} className="text-gold" />
                    </div>
                    <h3 className="font-serif font-bold text-white text-2xl mb-3">
                      Booking Confirmed, {formData.name || "Friend"}!
                    </h3>
                    <p className="text-white/60 leading-relaxed mb-6">
                      Your priority doctor consultation is confirmed and payment has been verified. Our coordinator will reach out shortly with your appointment slot.
                    </p>
                    {paymentId && (
                      <div className="mb-4 p-3 rounded-xl bg-gold/10 border border-gold/30 text-gold text-xs font-mono">
                        Payment Reference: {paymentId}
                      </div>
                    )}
                    <button
                      onClick={close}
                      className="px-8 py-3 rounded-xl bg-white/10 text-white font-medium hover:bg-white/20 transition-colors"
                    >
                      Close
                    </button>
                  </div>
                ) : (
                  <>
                    <h3 className="font-serif font-bold text-white text-xl mb-1">Book Consultation</h3>
                    <p className="text-white/60 mb-3 text-xs">Reserve your 1-on-1 hair &amp; scalp assessment with our senior specialist.</p>

                    {/* Consultation Fee Card */}
                    <div className="mb-3.5 p-3 rounded-2xl bg-gradient-to-r from-gold/15 via-gold/5 to-transparent border border-gold/30 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-gold/20 border border-gold/30 flex items-center justify-center flex-shrink-0">
                          <ShieldCheck size={16} className="text-gold" />
                        </div>
                        <div>
                          <div className="text-white font-semibold text-sm leading-snug">
                            Doctor Consultation Fee
                          </div>
                          <div className="text-white/55 text-xs">
                            Scalp analysis &amp; personalized plan
                          </div>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <div className="text-gold font-bold text-lg leading-none">₹499</div>
                        <div className="text-white/40 text-[10px] uppercase tracking-wider mt-0.5">One-time</div>
                      </div>
                    </div>

                    {errorMessage && (
                      <div className="mb-3 p-2.5 rounded-xl bg-red-500/15 border border-red-400/30 text-red-200 text-xs flex items-start gap-2">
                        <AlertCircle size={15} className="flex-shrink-0 mt-0.5 text-red-400" />
                        <span>{errorMessage}</span>
                      </div>
                    )}

                    <form onSubmit={handleSubmit} suppressHydrationWarning className="space-y-3">
                      {/* Name */}
                      <div>
                        <label className="block text-white/60 text-xs mb-1 font-medium">Full Name *</label>
                        <input
                          type="text"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="Your full name"
                          required
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-gold/50 focus:bg-white/10 transition-all duration-200 text-sm"
                        />
                      </div>

                      {/* Phone */}
                      <div>
                        <label className="block text-white/60 text-xs mb-1 font-medium">Phone / WhatsApp *</label>
                        <input
                          type="tel"
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          placeholder="+91 98765 43210"
                          required
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-gold/50 focus:bg-white/10 transition-all duration-200 text-sm"
                        />
                      </div>

                      {/* Email */}
                      <div>
                        <label className="block text-white/60 text-xs mb-1 font-medium">Email Address</label>
                        <input
                          type="email"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          placeholder="your@email.com"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-gold/50 focus:bg-white/10 transition-all duration-200 text-sm"
                        />
                      </div>

                      {/* Concern */}
                      <div>
                        <label className="block text-white/60 text-xs mb-1 font-medium">Primary Concern *</label>
                        <div className="relative">
                          <select
                            value={formData.concern}
                            onChange={(e) => setFormData({ ...formData, concern: e.target.value })}
                            required
                            style={{ colorScheme: "dark" }}
                            className={`w-full px-3.5 py-2.5 pr-10 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-gold/50 focus:bg-white/10 transition-all duration-200 text-sm appearance-none cursor-pointer ${
                              formData.concern ? "text-white" : "text-white/30"
                            }`}
                          >
                            <option value="" className="bg-slate-900 text-slate-400">Select your concern</option>
                            {concerns.map((c) => (
                              <option key={c} value={c} className="bg-slate-900 text-white">
                                {c}
                              </option>
                            ))}
                          </select>
                          <ChevronDown
                            size={16}
                            className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-white/50"
                          />
                        </div>
                      </div>

                      {/* Submit */}
                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-3.5 mt-2 rounded-xl font-bold text-navy-950 transition-all duration-300 flex items-center justify-center gap-2 hover:scale-[1.02] disabled:opacity-70 disabled:scale-100 bg-gradient-gold shadow-gold"
                      >
                        {loading ? (
                          <>
                            <svg className="animate-spin h-5 w-5 text-navy-950" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                            </svg>
                            Opening Payment...
                          </>
                        ) : (
                          <>
                            Pay ₹499 &amp; Book Consultation
                            <CreditCard size={16} />
                          </>
                        )}
                      </button>

                      <div className="flex items-center justify-center gap-1.5 text-white/40 text-xs pt-1">
                        <Lock size={12} className="text-gold/70" />
                        <span>Secured by Razorpay · UPI, Cards &amp; NetBanking</span>
                      </div>
                    </form>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
