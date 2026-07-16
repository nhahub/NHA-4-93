import React, { useState, useMemo } from "react";
import { useLibrary } from "../shared/LibraryContext";
import { BookCopy, Search, Clock, CheckCircle, XCircle, Hourglass } from "lucide-react";
import { adminBooksPageStyles as s } from "../assets/dummyStyles";

const DURATIONS = [
  { label: "7 Days", value: 7 },
  { label: "14 Days", value: 14 },
  { label: "30 Days", value: 30 },
];

const BrowseBooksPage = () => {
  const { catalogBooks, requestBorrowBook, currentUserHistory } = useLibrary();
  const [searchTerm, setSearchTerm] = useState("");
  const [processingId, setProcessingId] = useState(null);
  const [selectedDuration, setSelectedDuration] = useState({}); // bookId -> duration
  // Track local request states: bookId -> { status: "Pending"|"Rejected"|"Approved", requestId }
  const [cardStatus, setCardStatus] = useState({});

  const filteredBooks = useMemo(() => {
    return catalogBooks.filter(book => {
      return book.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
             book.author.toLowerCase().includes(searchTerm.toLowerCase()) ||
             book.bookCode.toLowerCase().includes(searchTerm.toLowerCase());
    });
  }, [catalogBooks, searchTerm]);

  const getDuration = (bookId) => selectedDuration[bookId] ?? 14;

  const handleRequestBorrow = async (bookId) => {
    setProcessingId(bookId);
    const duration = getDuration(bookId);
    const result = await requestBorrowBook(bookId, duration);

    if (result.ok) {
      setCardStatus(prev => ({ ...prev, [bookId]: { status: "Pending" } }));
    } else {
      // If error says already borrowed / pending, reflect that
      const msg = result.error || "";
      if (msg.toLowerCase().includes("pending")) {
        setCardStatus(prev => ({ ...prev, [bookId]: { status: "Pending" } }));
      } else if (msg.toLowerCase().includes("borrowed")) {
        setCardStatus(prev => ({ ...prev, [bookId]: { status: "Borrowed" } }));
      } else {
        setCardStatus(prev => ({ ...prev, [bookId]: { status: "Error", msg: result.error } }));
        // Clear error badge after 4s
        setTimeout(() => setCardStatus(prev => {
          const next = { ...prev };
          delete next[bookId];
          return next;
        }), 4000);
      }
    }
    setProcessingId(null);
  };

  const renderStatusBadge = (bookId, alreadyBorrowed) => {
    const cs = cardStatus[bookId];
    if (alreadyBorrowed || cs?.status === "Approved" || cs?.status === "Borrowed") {
      return (
        <div className="flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-800">
          <CheckCircle size={13} className="shrink-0" />
          Currently Borrowed
        </div>
      );
    }
    if (!cs) return null;
    if (cs.status === "Pending") {
      return (
        <div className="flex items-center gap-1.5 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs font-bold text-amber-800">
          <Hourglass size={13} className="shrink-0" />
          Pending Approval
        </div>
      );
    }
    if (cs.status === "Rejected") {
      return (
        <div className="flex items-center gap-1.5 rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-bold text-red-700">
          <XCircle size={13} className="shrink-0" />
          Request Rejected
        </div>
      );
    }
    if (cs.status === "Error") {
      return (
        <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-600">
          {cs.msg}
        </div>
      );
    }
    return null;
  };

  return (
    <div className={s.pageContainer}>
      <section className={s.mainSection}>
        <div className={s.headerFlex}>
          <div>
            <h1 className={s.title}>Browse Library</h1>
            <p className={s.subtitle}>Explore and request books from the library catalog</p>
          </div>
        </div>

        {/* Search */}
        <div className="mt-6 flex flex-col gap-4 md:flex-row md:items-center">
          <div className="flex-1">
            <div className={s.searchInputWrapper}>
              <Search className={s.searchIcon} size={18} />
              <input
                type="text"
                placeholder="Search by title, author, or code..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={s.readonlyInput}
              />
            </div>
          </div>
        </div>

        {/* Books Grid */}
        <div className="mt-8">
          {filteredBooks.length === 0 ? (
            <div className="rounded-3xl border border-library-ink/10 bg-white/80 p-8 text-center text-library-ink/60">
              No books found matching your criteria.
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredBooks.map((book) => {
                const isOutOfStock = book.availableCopies <= 0;
                
                // Check global history to see if already borrowed
                const alreadyBorrowed = currentUserHistory?.some(
                  (issue) => !issue.returnedOn && (issue.bookId === book._id || issue.bookCode === book.bookCode)
                );
                
                const cs = cardStatus[book._id];
                const isPending = cs?.status === "Pending";
                const isBorrowed = alreadyBorrowed || cs?.status === "Borrowed" || cs?.status === "Approved";
                const isRejected = cs?.status === "Rejected";
                const isDisabled = isOutOfStock || processingId === book._id || isPending || isBorrowed;

                return (
                  <div key={book._id} className={`flex flex-col justify-between rounded-3xl border bg-white/86 p-5 shadow-[0_16px_36px_rgba(20,35,29,0.08)] transition-all duration-200 ${isPending ? 'border-amber-300 bg-amber-50/40' : isBorrowed ? 'border-emerald-300 bg-emerald-50/30' : 'border-library-ink/10'}`}>
                    <div className="flex gap-4">
                      {/* Cover Image */}
                      {book.coverImage ? (
                        <div className="w-24 h-32 shrink-0 rounded-lg overflow-hidden border border-library-ink/10 shadow-sm bg-library-paper flex items-center justify-center">
                          <img src={book.coverImage} alt={book.title} className="w-full h-full object-cover" onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }} />
                          <div className="hidden text-library-ink/30"><BookCopy size={32} /></div>
                        </div>
                      ) : (
                        <div className="w-24 h-32 shrink-0 rounded-lg border border-library-ink/10 bg-library-paper flex items-center justify-center text-library-ink/30 shadow-sm">
                          <BookCopy size={32} />
                        </div>
                      )}

                      {/* Book Details */}
                      <div className="flex-1 min-w-0">
                        <div className="mb-2 flex items-start justify-between gap-2">
                          <h3 className="font-semibold text-lg text-library-ink leading-tight line-clamp-2">{book.title}</h3>
                          {isOutOfStock && (
                            <span className="shrink-0 rounded-full bg-red-100 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-red-700">Out of Stock</span>
                          )}
                        </div>
                        <p className="text-sm text-library-ink/60 mb-1 line-clamp-1">Author: {book.author}</p>
                        <p className="text-xs text-library-ink/45 font-mono">Code: {book.bookCode}</p>
                      </div>
                    </div>

                    <div className="mt-4 pt-4 border-t border-library-ink/10 space-y-3">
                      {/* Availability */}
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-library-ink/60">Availability</span>
                        <span className={`font-semibold ${isOutOfStock ? 'text-red-600' : 'text-emerald-600'}`}>
                          {book.availableCopies} / {book.totalCopies} copies
                        </span>
                      </div>

                      {/* Status Badge or Duration Chips */}
                      {renderStatusBadge(book._id, alreadyBorrowed)}

                      {!isPending && !isBorrowed && !isRejected && !isOutOfStock && (
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wider text-library-ink/50 mb-2 flex items-center gap-1.5">
                            <Clock size={12} /> Borrowing Duration
                          </p>
                          <div className="flex gap-2">
                            {DURATIONS.map(({ label, value }) => (
                              <button
                                key={value}
                                type="button"
                                onClick={() => setSelectedDuration(prev => ({ ...prev, [book._id]: value }))}
                                className={`flex-1 rounded-xl py-1.5 text-xs font-bold border transition-all ${getDuration(book._id) === value
                                  ? 'bg-library-panel text-library-paper border-library-panel'
                                  : 'bg-white border-library-ink/15 text-library-ink/70 hover:border-library-panel/40'
                                }`}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {isRejected && (
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wider text-library-ink/50 mb-2 flex items-center gap-1.5">
                            <Clock size={12} /> Re-request Duration
                          </p>
                          <div className="flex gap-2">
                            {DURATIONS.map(({ label, value }) => (
                              <button
                                key={value}
                                type="button"
                                onClick={() => setSelectedDuration(prev => ({ ...prev, [book._id]: value }))}
                                className={`flex-1 rounded-xl py-1.5 text-xs font-bold border transition-all ${getDuration(book._id) === value
                                  ? 'bg-library-panel text-library-paper border-library-panel'
                                  : 'bg-white border-library-ink/15 text-library-ink/70 hover:border-library-panel/40'
                                }`}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Action Button */}
                      {!isBorrowed && (
                        <button
                          onClick={() => handleRequestBorrow(book._id)}
                          disabled={isDisabled}
                          className={`w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-all disabled:cursor-not-allowed ${
                            isPending
                              ? 'bg-amber-100 text-amber-800 cursor-default'
                              : 'bg-library-panel text-library-paper hover:opacity-90 disabled:opacity-50'
                          }`}
                        >
                          <BookCopy size={16} />
                          {isOutOfStock
                            ? 'Out of Stock'
                            : isPending
                            ? 'Request Sent'
                            : processingId === book._id
                            ? 'Processing...'
                            : isRejected
                            ? 'Request Again'
                            : `Request (${getDuration(book._id)} Days)`}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default BrowseBooksPage;

