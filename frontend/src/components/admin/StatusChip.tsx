import type { EnquiryStatus } from "../../types/enquiry";

const CHIP_STYLES: Record<EnquiryStatus, string> = {
  NEW: "border-blue-200 bg-blue-50 text-blue-700",
  CONTACTED: "border-amber-200 bg-amber-50 text-amber-700",
  CLOSED: "border-green-200 bg-green-50 text-green-700",
};

/** Coloured status chip used in the enquiries panel. */
export default function StatusChip({ status }: { status: EnquiryStatus }) {
  return (
    <span className={`text-xs border px-2 py-0.5 ${CHIP_STYLES[status]}`}>
      {status}
    </span>
  );
}
