import React, { useState } from "react";
import { adminBooksPageStyles as s } from "../assets/dummyStyles";
import { useLibrary } from "../shared/LibraryContext";
import { Check, X, Clock } from "lucide-react";

const AdminRequestsPage = () => {
  const { pendingRequests, approveRejectRequest } = useLibrary();
  const [processingId, setProcessingId] = useState(null);
  const [message, setMessage] = useState({ type: "", text: "" });

  const handleAction = async (requestId, status) => {
    setProcessingId(requestId);
    setMessage({ type: "", text: "" });
    const result = await approveRejectRequest(requestId, status);
    
    if (result.ok) {
      setMessage({ type: "success", text: `Request ${status.toLowerCase()} successfully.` });
    } else {
      setMessage({ type: "error", text: result.error || `Failed to ${status.toLowerCase()} request.` });
    }
    
    setProcessingId(null);
    // Clear message after 3 seconds
    setTimeout(() => setMessage({ type: "", text: "" }), 3000);
  };

  return (
    <div className={s.pageContainer}>
      <section className={s.mainSection}>
        <div className={s.headerFlex}>
          <div>
            <h1 className={s.title}>Borrow Requests</h1>
            <p className={s.subtitle}>Review and approve student book requests</p>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-library-ink/10 bg-white/80 px-4 py-2 text-sm text-library-ink/62">
             <Clock size={16} />
             Pending Requests: {pendingRequests.length}
          </div>
        </div>

        {message.text && (
          <div className={`mt-4 p-4 rounded-2xl border ${message.type === 'error' ? 'bg-red-50 border-red-200 text-red-600' : 'bg-green-50 border-green-200 text-green-700'}`}>
            {message.text}
          </div>
        )}

        <div className="mt-8 space-y-4">
          {pendingRequests.length === 0 ? (
             <div className="rounded-3xl border border-library-ink/10 bg-white/80 p-8 text-center text-library-ink/60">
                No pending borrow requests at the moment.
             </div>
          ) : (
            <div className="grid gap-4 xl:grid-cols-2">
              {pendingRequests.map((request) => (
                <div key={request._id} className={s.bookCard}>
                  <div className="mb-4">
                    <span className={s.bookIndexLabel}>Student Details</span>
                    <p className="mt-1 font-semibold text-library-ink">
                      {request.studentDetails?.name || request.userEmail}
                    </p>
                    <p className="text-sm text-library-ink/60">{request.userEmail}</p>
                    {request.studentDetails && (
                      <p className="text-sm text-library-ink/60 mt-1">
                        {request.studentDetails.department || "General"} • {request.studentDetails.year || "1st Year"} • Roll: {request.studentDetails.rollno || "N/A"}
                        {request.studentDetails.phone && ` • Tel: ${request.studentDetails.phone}`}
                      </p>
                    )}
                  </div>
                  
                  <div className="mb-4">
                    <span className={s.bookIndexLabel}>Requested Book</span>
                    <p className="mt-1 font-semibold text-library-ink">{request.bookId?.title || "Unknown Book"}</p>
                    <p className="text-sm text-library-ink/60">Code: {request.bookId?.bookCode}</p>
                    <p className={`text-sm mt-1 font-medium ${request.bookId?.availableCopies > 0 ? 'text-green-600' : 'text-red-600'}`}>
                      Available Copies: {request.bookId?.availableCopies || 0}
                    </p>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-2 border-t border-library-ink/10">
                    <button
                      onClick={() => handleAction(request._id, "Rejected")}
                      disabled={processingId === request._id}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-100 disabled:opacity-50"
                    >
                      <X size={16} />
                      Reject
                    </button>
                    <button
                      onClick={() => handleAction(request._id, "Approved")}
                      disabled={processingId === request._id || (request.bookId?.availableCopies || 0) <= 0}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-library-panel px-4 py-2 text-sm font-semibold text-library-paper transition hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Check size={16} />
                      Approve
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default AdminRequestsPage;
