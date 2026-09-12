import { useEffect, useState } from "react";
import {
  getEnquiries,
  updateEnquiryStatus,
  getApiError,
  isAxiosCancel,
} from "../../services";
import StatusChip from "../../components/admin/StatusChip";
import type { Enquiry, EnquiryStatus } from "../../types/enquiry";
import { ENQUIRY_STATUSES } from "../../types/enquiry";

/** Admin — enquiries accordion with status updates. */
export default function Enquiries() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState<number | null>(null);

  const load = (): void => {
    setLoading(true);
    setError("");
    getEnquiries()
      .then((res) => {
        setEnquiries(res.data);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (isAxiosCancel(err)) return;
        setError(getApiError(err).message);
        setLoading(false);
      });
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once on mount
  }, []);

  const handleStatus = async (
    id: number,
    status: EnquiryStatus,
  ): Promise<void> => {
    try {
      await updateEnquiryStatus(id, status);
      load();
    } catch (err: unknown) {
      window.alert(getApiError(err).message);
    }
  };

  const fmtDate = (iso: string): string =>
    new Date(iso).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <div>
      <h1 className="mb-6 text-2xl font-medium">Enquiries</h1>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-700" />
        </div>
      ) : error ? (
        <div className="rounded border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}{" "}
          <button type="button" onClick={load} className="underline">
            Retry
          </button>
        </div>
      ) : enquiries.length === 0 ? (
        <p className="py-20 text-center text-sm text-neutral-500">
          No enquiries yet.
        </p>
      ) : (
        <div className="space-y-2">
          {enquiries.map((eq) => (
            <div
              key={eq.id}
              className="rounded border border-[#e5e5e5] bg-white"
            >
              <button
                type="button"
                onClick={() => setOpenId((v) => (v === eq.id ? null : eq.id))}
                className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <StatusChip status={eq.status} />
                  <span className="truncate font-medium">{eq.name}</span>
                  <span className="hidden text-sm text-neutral-500 md:inline">
                    {eq.email}
                  </span>
                  <span className="hidden text-sm text-neutral-400 lg:inline">
                    {eq.projectType ?? ""}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-3 text-sm text-neutral-400">
                  <span>{fmtDate(eq.createdAt)}</span>
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className={`transition-transform ${openId === eq.id ? "rotate-180" : ""}`}
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </div>
              </button>

              {openId === eq.id && (
                <div className="border-t border-[#f0f0f0] px-4 py-4">
                  <div className="grid grid-cols-1 gap-4 text-sm md:grid-cols-2">
                    <div>
                      <span className="text-neutral-500">Name:</span> {eq.name}
                    </div>
                    <div>
                      <span className="text-neutral-500">Company:</span>{" "}
                      {eq.company ?? "—"}
                    </div>
                    <div>
                      <span className="text-neutral-500">Email:</span>{" "}
                      <a
                        href={`mailto:${eq.email}`}
                        className="text-blue-700 underline"
                      >
                        {eq.email}
                      </a>
                    </div>
                    <div>
                      <span className="text-neutral-500">Phone:</span>{" "}
                      {eq.phone ? (
                        <a
                          href={`tel:${eq.phone}`}
                          className="text-blue-700 underline"
                        >
                          {eq.phone}
                        </a>
                      ) : (
                        "—"
                      )}
                    </div>
                    <div>
                      <span className="text-neutral-500">Project Type:</span>{" "}
                      {eq.projectType ?? "—"}
                    </div>
                    <div>
                      <span className="text-neutral-500">Location:</span>{" "}
                      {eq.location ?? "—"}
                    </div>
                    <div>
                      <span className="text-neutral-500">Area:</span>{" "}
                      {eq.area ?? "—"}
                    </div>
                    <div>
                      <span className="text-neutral-500">Date:</span>{" "}
                      {fmtDate(eq.createdAt)}
                    </div>
                  </div>
                  {eq.message && (
                    <p className="mt-4 text-sm whitespace-pre-wrap">
                      {eq.message}
                    </p>
                  )}

                  <div className="mt-4 flex gap-2">
                    {ENQUIRY_STATUSES.map((status) => (
                      <button
                        key={status}
                        type="button"
                        disabled={status === eq.status}
                        onClick={() => handleStatus(eq.id, status)}
                        className={`text-xs border px-3 py-1.5 transition-colors ${
                          status === eq.status
                            ? "border-neutral-300 bg-neutral-100 text-neutral-400"
                            : "border-neutral-300 text-neutral-700 hover:bg-neutral-50"
                        }`}
                      >
                        Mark {status}
                      </button>
                    ))}
                  </div>
                  <p className="mt-3 text-xs text-neutral-400">
                    Enquiry #{eq.id}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
