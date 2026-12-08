"use client";

import { useState, useTransition } from "react";
import { updateEnquiryStatus } from "@/lib/actions/enquiry";

type EnquiryStatus = "new" | "contacted" | "converted" | "closed";

const statusStyles: Record<EnquiryStatus, string> = {
  new: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  contacted: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  converted: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  closed: "bg-slate-700/40 text-slate-300 border-slate-600/40",
};

export default function BookingStatusSelect({
  id,
  initialStatus = "new",
}: {
  id: string;
  initialStatus?: EnquiryStatus;
}) {
  const [status, setStatus] = useState<EnquiryStatus>(initialStatus);
  const [isPending, startTransition] = useTransition();

  const handleChange = (next: EnquiryStatus) => {
    setStatus(next);
    startTransition(async () => {
      await updateEnquiryStatus(id, next);
    });
  };

  return (
    <select
      value={status}
      disabled={isPending}
      onChange={(e) => handleChange(e.target.value as EnquiryStatus)}
      style={{ colorScheme: "dark" }}
      className={`text-xs font-semibold px-2.5 py-1.5 rounded-lg border focus:outline-none cursor-pointer transition-opacity ${
        statusStyles[status]
      } ${isPending ? "opacity-60" : ""}`}
    >
      <option value="new" className="bg-slate-900 text-white">New</option>
      <option value="contacted" className="bg-slate-900 text-white">Contacted</option>
      <option value="converted" className="bg-slate-900 text-white">Converted</option>
      <option value="closed" className="bg-slate-900 text-white">Closed</option>
    </select>
  );
}
