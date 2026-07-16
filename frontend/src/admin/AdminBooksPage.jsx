import React, { useEffect, useRef, useState } from "react";
import { adminBooksPageStyles as s } from "../assets/dummyStyles";
import { useLibrary } from "../shared/LibraryContext";
import { BookA, BookCheck, FilePlus2, Search, Trash2, RotateCcw, AlertCircle, CheckCircle2 } from "lucide-react";

const getTodayIso = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
};
const createBookDraft = () => ({
  id: `draft-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
  title: "",
  bookCode: "",
  issuedOn: getTodayIso(),
  dueDate: "",
});
const createInitialForm = () => ({
  studentName: "",
  userEmail: "",
  department: "",
  stream: "",
  academicYear: "",
  semester: "",
  rollNumber: "",
  books: [createBookDraft()],
});



const AdminBookspage = () => {

  const { issueManualBooksToStudent, fineSettings, allRecords, returnIssuedRecord, clearFineForRecord } = useLibrary();
  const [issueForm, setIssueForm] = useState(createInitialForm);
  const [formMessage, setFormMessage] = useState("");
  const [matchingStudents, setMatchingStudents] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [searchError, setSearchError] = useState("");
  const [actionLoading, setActionLoading] = useState(null);
  const [actionMessage, setActionMessage] = useState({ id: null, type: "", text: "" });
  const searchTimeoutRef = useRef(null);
  const isStudentSelected = Boolean(selectedStudent);
  const canSearchRoll =
    issueForm.rollNumber.trim().length > 0 && !isStudentSelected;

  useEffect(() => {
    if (!canSearchRoll) return;
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = window.setTimeout(async () => {
      try {
        setSearchError("");
        const response = await fetch(
          `http://localhost:5000/api/students/search-by-roll?roll=${encodeURIComponent(
            issueForm.rollNumber.trim(),
          )}`,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("library-auth-token")}`,
              "Content-Type": "application/json",
            },
          }
        );
        const data = await response.json();
        if (response.ok && data.success) {
          setMatchingStudents(data.students || []);
        } else {
          setMatchingStudents([]);
          setSearchError(
            data.message || "Unable to search students by roll number."
          );
        }
      } catch (error) {
        console.error("Student roll search error:", error);
        setMatchingStudents([]);
        setSearchError("Unable to fetch matching students.");
      } finally {
        setIsSearching(false);
      }
    }, 300);
    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, [issueForm.rollNumber, canSearchRoll]);

  const clearSelectedStudent = () => {
    setSelectedStudent(null);
    setMatchingStudents([]);
    setSearchError("");
    setIssueForm((current) => ({
      ...current,
      studentName: "",
      userEmail: "",
      department: "",
      stream: "",
      academicYear: "",
      semester: "",
      rollNumber: "",
    }));
  };

  const selectStudent = (student) => {
    setFormMessage("");
    setSearchError("");
    setMatchingStudents([]);
    setSelectedStudent(student);
    setIssueForm((current) => ({
      ...current,
      studentName: student.name,
      userEmail: student.email,
      department: student.department || "",
      stream: student.stream || "",
      academicYear: student.academicYear || "",
      semester: student.semester || "",
      rollNumber: student.rollNumber || "",
    }));
  };

  const handleIssueChange = (event) => {
    const { name, value } = event.target;
    setFormMessage("");
    if (name === "rollNumber") {
      setSelectedStudent(null);
      setMatchingStudents([]);
      setSearchError("");
      setIsSearching(Boolean(value.trim()))
    }
    setIssueForm((current) => ({
      ...current,
      [name]: value,
    }));
  };


  const handleBookChange = (bookId, field, value) => {
    setFormMessage("");
    setIssueForm((current) => ({
      ...current,
      books: current.books.map((book) => book.id === bookId ? { ...book, [field]: value } : book)
    }));
  };

  const addBookDraft = () => {
    setIssueForm((current) => ({
      ...current,
      books: [...current.books, createBookDraft()],
    }));
  };

  const removeBookDraft = (bookId) => {
    setIssueForm((current) => ({
      ...current,
      books: current.books.length > 1 ? current.books.filter((book) => book.id !== bookId)
        : current.books,
    }))
  };

  // to issue manual books to the student

  const handleIssueSubmit = async (event) => {
    event.preventDefault();

    if (!issueForm.userEmail) {
      setFormMessage("Search and select a student by roll number before issuing books");
      return;
    }

    const result = await issueManualBooksToStudent({
      userEmail: issueForm.userEmail,
      studentDetails: issueForm,
      books: issueForm.books,
    });

    if (!result.ok) {
      setFormMessage(result.error ?? "Unable to issue books right now");
      return;
    }
    setFormMessage(
      `${result.count} manual book record(s) issued successfully!`);
    setIssueForm(createInitialForm());
    setSelectedStudent(null);
    setMatchingStudents([]);
    setSearchError("");
  };

  return (
    <div className={s.pageContainer}>
      <section className={s.mainSection}>
        <div className={s.innerContainer}>
          <div className={s.headerFlex}>
            <div>
              <h2 className={s.title}>Issue book to student</h2>
              <p className={s.subtitle}>Select a student , add manual book entries with book code and the active overdue fine rule will be used automatically after due date . </p>

            </div>
            <div className={s.fineRuleBadge}>
              Fine rule : EGP {fineSettings.amount} every {fineSettings.intervalCount > 1 ? `${fineSettings.intervalCount} ${fineSettings.interval}s` : fineSettings.interval}
            </div>
          </div>
          <form className={s.form} onSubmit={handleIssueSubmit}>
            <div className={s.formGrid}>
              <label className={s.label}>
                <span className={s.labelSpan}>
                  Student Name
                </span>
                <div className={s.searchInputWrapper}>
                  <Search size={16} className={s.searchIcon} />
                  <input type="text" name="studentName" value={issueForm.studentName} readOnly placeholder="Selested student name" className={s.readonlyInput} />
                </div>
              </label>
              <label className={s.label}>
                <span className={s.labelSpan}> Department</span>
                <input type="text" name="department" value={issueForm.department} readOnly={isStudentSelected} placeholder="department" className={s.textInput} onChange={handleIssueChange} />
              </label>

              <label className={s.label}>
                <span className={s.labelSpan}> Stream</span>
                <input type="text" name="stream" value={issueForm.stream} readOnly={isStudentSelected} placeholder="stream" className={s.textInput} onChange={handleIssueChange} />
              </label>


                 <label className={s.label}>
                <span className={s.labelSpan}> Year</span>
                <input type="text" name="academicYear" value={issueForm.academicYear} readOnly={isStudentSelected} placeholder="Year" className={s.textInput} onChange={handleIssueChange} />
              </label>

                 <label className={s.label}>
                <span className={s.labelSpan}> Semester</span>
                <input type="text" name="semester" value={issueForm.semester} readOnly={isStudentSelected} placeholder="Semester" className={s.textInput} onChange={handleIssueChange} />
              </label>

                 <label className={s.label}>
                <span className={s.labelSpan}> Roll Number</span>
                <input type="text" name="rollNumber" value={issueForm.rollNumber} readOnly={isStudentSelected} placeholder="Search by roll number" className={s.textInput} onChange={handleIssueChange} />
              </label>
            </div>


            <div className={s.matchingContainer}>
              <p className={s.matchingTitle}>Matching Students</p>
              <div className={s.studentList}>
                {isSearching ? (
                  <span className={s.searchingMessage}>
                    Searching for students...
                  </span>
                ) : matchingStudents.length ? (
                  matchingStudents.map((student) => (
                    <button
                      key={student.email}
                      type="button"
                      onClick={() => selectStudent(student)}
                      className={`${s.studentButtonBase} ${
                        selectedStudent?.email === student.email
                          ? s.studentButtonSelected
                          : s.studentButtonUnselected
                      }`}
                    >
                      <span>{student.name}</span>
                      <span className={s.studentRollSpan}>
                        - {student.rollNumber}
                      </span>
                    </button>
                  ))
                ) : (
                  <p className={s.noMatchText}>
                    {issueForm.rollNumber.trim()
                      ? "No matching students found."
                      : "Type a roll number to search registered students."}
                  </p>
                )}
              </div>
              {searchError && <p className={s.errorText}>{searchError}</p>}

              {selectedStudent && (
                <div className={s.selectedStudentContainer}>
                  <span className={s.selectedStudentBadge}>
                    Selected: {selectedStudent.name} - {selectedStudent.rollNumber}
                  </span>
                  <button
                    type="button"
                    onClick={clearSelectedStudent}
                    className={s.clearButton}
                  >
                    Clear selection
                  </button>
                </div>
              )}
            </div>


            <div className={s.booksSection}>
              <div className={s.booksHeader}>
                <h3 className={s.booksTitle}>Manual Book Entries</h3>
                <button
                  type="button"
                  onClick={addBookDraft}
                  className={s.addBookButton}
                >
                  <FilePlus2 size={16} />
                  Add Book
                </button>
              </div>

              <div className={s.booksGrid}>
                {issueForm.books.map((book, index) => (
                  <article key={book.id} className={s.bookCard}>
                    <div className={s.bookCardHeader}>
                      <div className={s.bookIndexWrapper}>
                        <p className={s.bookIndexLabel}>Manual Book {index + 1}</p>
                        <p className={s.bookIndexHelper}>
                          Add book name and code. Issue date is set automatically to today.
                        </p>
                      </div>
                      {issueForm.books.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeBookDraft(book.id)}
                          className={s.deleteButton}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>

                    <div className={s.bookFieldsGrid}>
                      <label className={s.bookFieldLabel}>
                        <span className={s.labelSpan}>Book Name</span>
                        <input
                          type="text"
                          value={book.title}
                          onChange={(event) =>
                            handleBookChange(book.id, "title", event.target.value)
                          }
                          placeholder="Write book name"
                          className={s.bookFieldInput}
                        />
                      </label>

                      <label className={s.bookFieldLabel}>
                        <span className={s.labelSpan}>Book Code</span>
                        <input
                          type="text"
                          value={book.bookCode}
                          onChange={(event) =>
                            handleBookChange(book.id, "bookCode", event.target.value)
                          }
                          placeholder="Write book code"
                          className={s.bookFieldInput}
                        />
                      </label>

                      <div className={s.dateGrid}>
                        <label className={s.bookFieldLabel}>
                          <span className={s.labelSpan}>Issue Date</span>
                          <input
                            type="date"
                            value={book.issuedOn}
                            readOnly
                            disabled
                            className={s.dateInputDisabled}
                          />
                        </label>

                        <label className={s.bookFieldLabel}>
                          <span className={s.labelSpan}>Due Date</span>
                          <input
                            type="date"
                            value={book.dueDate}
                            onChange={(event) =>
                              handleBookChange(book.id, "dueDate", event.target.value)
                            }
                            min={getTodayIso()}
                            className={s.dateInput}
                          />
                        </label>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>

         
               {formMessage && <div className={s.formMessage}>
                {formMessage}
                </div>}

                <button type="submit" className={s.submitButton}>
                Issue Manual Book
                </button>
          </form>
        </div>
      </section>

      {/* Issued Books Section */}
      <section className={s.mainSection}>
        <div className="mb-6">
          <h2 className={s.title}>All Issued Books</h2>
          <p className={s.subtitle}>Manage book status — mark as returned or clear fines</p>
        </div>

        {actionMessage.text && (
          <div className={`mb-4 rounded-2xl border p-3 text-sm ${actionMessage.type === 'error' ? 'bg-red-50 border-red-200 text-red-600' : 'bg-green-50 border-green-200 text-green-700'}`}>
            {actionMessage.text}
          </div>
        )}

        {(!allRecords || allRecords.length === 0) ? (
          <div className="rounded-3xl border border-library-ink/10 bg-white/80 p-8 text-center text-library-ink/60">
            No issued books yet. Issue a book above to see it here.
          </div>
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {allRecords.map(record => {
              const isReturned = Boolean(record.returnedOn);
              const isOverdue = record.liveStatus === "Overdue";
              const hasFine = record.liveFine > 0;
              const isProcessing = actionLoading === record.id;

              const handleReturn = async () => {
                setActionLoading(record.id);
                const result = await returnIssuedRecord({ source: record.source || "manual", recordId: record.id });
                setActionLoading(null);
                if (result?.ok) {
                  setActionMessage({ id: record.id, type: "success", text: "Book marked as returned!" });
                } else {
                  setActionMessage({ id: record.id, type: "error", text: "Failed to return book." });
                }
                setTimeout(() => setActionMessage({ id: null, type: "", text: "" }), 3000);
              };

              const handleClearFine = async () => {
                setActionLoading(`fine-${record.id}`);
                const result = await clearFineForRecord({ source: record.source || "manual", recordId: record.id });
                setActionLoading(null);
                if (result?.ok) {
                  setActionMessage({ id: record.id, type: "success", text: "Fine cleared!" });
                } else {
                  setActionMessage({ id: record.id, type: "error", text: "Failed to clear fine." });
                }
                setTimeout(() => setActionMessage({ id: null, type: "", text: "" }), 3000);
              };

              return (
                <div key={record.id} className={`${s.bookCard} ${isReturned ? 'opacity-70' : ''}`}>
                  {/* Status Badge */}
                  <div className="mb-3 flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-library-ink leading-tight truncate">{record.title}</h3>
                      <p className="text-xs text-library-ink/45 font-mono mt-0.5">Code: {record.bookCode}</p>
                    </div>
                    <span className={`ml-2 shrink-0 rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${
                      isReturned ? 'bg-gray-100 text-gray-600'
                      : isOverdue ? 'bg-red-100 text-red-700'
                      : 'bg-green-100 text-green-700'
                    }`}>
                      {isReturned ? 'Returned' : isOverdue ? 'Overdue' : 'Borrowed'}
                    </span>
                  </div>

                  {/* Student Info */}
                  <div className="mb-3 rounded-2xl bg-library-paper/70 px-3 py-2 text-sm">
                    <span className="text-library-ink/55">Student: </span>
                    <span className="font-medium text-library-ink">{record.userName}</span>
                    {record.rollNumber && record.rollNumber !== 'Not assigned' && (
                      <span className="text-library-ink/55"> · {record.rollNumber}</span>
                    )}
                  </div>

                  {/* Dates */}
                  <div className="mb-3 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-xl bg-library-paper/60 px-2 py-2">
                      <p className="text-library-ink/45 font-bold uppercase tracking-wider mb-1">Issued</p>
                      <p className="font-semibold text-library-ink">{record.issueLabel || record.issuedOn}</p>
                    </div>
                    <div className={`rounded-xl px-2 py-2 ${isOverdue && !isReturned ? 'bg-red-50' : 'bg-library-paper/60'}`}>
                      <p className="text-library-ink/45 font-bold uppercase tracking-wider mb-1">Due</p>
                      <p className={`font-semibold ${isOverdue && !isReturned ? 'text-red-600' : 'text-library-ink'}`}>{record.dueLabel || record.dueDate}</p>
                    </div>
                  </div>

                  {/* Fine */}
                  {hasFine && !isReturned && (
                    <div className="mb-3 flex items-center justify-between rounded-xl bg-red-50 px-3 py-2 text-sm">
                      <span className="text-red-600 font-medium">Fine</span>
                      <span className="font-bold text-red-700">EGP {record.liveFine}</span>
                    </div>
                  )}

                  {/* Action Message */}
                  {actionMessage.id === record.id && actionMessage.text && (
                    <div className={`mb-3 rounded-xl p-2 text-xs text-center ${
                      actionMessage.type === 'error' ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-700'
                    }`}>{actionMessage.text}</div>
                  )}

                  {/* Actions */}
                  {!isReturned && (
                    <div className="flex gap-2 pt-2 border-t border-library-ink/10">
                      {hasFine && (
                        <button
                          onClick={handleClearFine}
                          disabled={actionLoading === `fine-${record.id}`}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-library-ink/10 bg-white px-3 py-2 text-xs font-semibold text-library-ink transition hover:bg-library-paper disabled:opacity-50"
                        >
                          <CheckCircle2 size={14} />
                          {actionLoading === `fine-${record.id}` ? "Clearing..." : "Clear Fine"}
                        </button>
                      )}
                      <button
                        onClick={handleReturn}
                        disabled={isProcessing}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-library-panel px-3 py-2 text-xs font-semibold text-library-paper transition hover:opacity-90 disabled:opacity-50"
                      >
                        <RotateCcw size={14} />
                        {isProcessing ? "Returning..." : "Mark Returned"}
                      </button>
                    </div>
                  )}
                  {isReturned && (
                    <div className="flex items-center justify-center gap-2 pt-2 border-t border-library-ink/10 text-xs text-green-600">
                      <BookCheck size={14} />
                      Returned on {record.returnedOnLabel || record.returnedOn}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  )
}

export default AdminBookspage