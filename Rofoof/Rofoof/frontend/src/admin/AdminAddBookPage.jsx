import React, { useState } from "react";
import { adminBooksPageStyles as s } from "../assets/dummyStyles";
import { useLibrary } from "../shared/LibraryContext";
import { BookA, Edit2, Trash2 } from "lucide-react";

const AdminAddBookPage = () => {
  const { addCatalogBook, editCatalogBook, deleteCatalogBook, catalogBooks, uploadImage } = useLibrary();
  
  const [formData, setFormData] = useState({
    title: "",
    author: "",
    bookCode: "",
    coverImage: "",
    totalCopies: 1,
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setMessage({ type: "", text: "" });

    let payload = { ...formData };
    
    if (imageFile) {
      const uploadResult = await uploadImage(imageFile);
      if (uploadResult.ok) {
        payload.coverImage = uploadResult.url;
      } else {
        setMessage({ type: "error", text: uploadResult.error });
        setIsSubmitting(false);
        return;
      }
    }

    let result;
    if (editingId) {
      result = await editCatalogBook(editingId, payload);
    } else {
      result = await addCatalogBook(payload);
    }

    if (result.ok) {
      setMessage({ type: "success", text: `Book ${editingId ? 'updated' : 'added'} successfully!` });
      setFormData({
        title: "",
        author: "",
        bookCode: "",
        coverImage: "",
        totalCopies: 1,
      });
      setImageFile(null);
      setImagePreview(null);
      setEditingId(null);
    } else {
      setMessage({ type: "error", text: result.error || `Failed to ${editingId ? 'update' : 'add'} book` });
    }
    setIsSubmitting(false);
    setTimeout(() => setMessage({ type: "", text: "" }), 3000);
  };

  const handleEditClick = (book) => {
    setEditingId(book._id);
    setFormData({
      title: book.title,
      author: book.author,
      bookCode: book.bookCode,
      coverImage: book.coverImage || "",
      totalCopies: book.totalCopies,
    });
    setImageFile(null);
    setImagePreview(book.coverImage || null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this book?")) return;
    
    setMessage({ type: "", text: "" });
    const result = await deleteCatalogBook(id);
    if (result.ok) {
      setMessage({ type: "success", text: "Book deleted successfully!" });
      if (editingId === id) {
        setEditingId(null);
        setFormData({ title: "", author: "", bookCode: "", coverImage: "", totalCopies: 1 });
        setImageFile(null);
        setImagePreview(null);
      }
    } else {
      setMessage({ type: "error", text: result.error || "Failed to delete book." });
    }
    setTimeout(() => setMessage({ type: "", text: "" }), 3000);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setFormData({ title: "", author: "", bookCode: "", coverImage: "", totalCopies: 1 });
    setImageFile(null);
    setImagePreview(null);
  };

  return (
    <div className={s.pageContainer}>
      <section className={s.mainSection}>
        <div className={s.headerFlex}>
          <div>
            <h1 className={s.title}>{editingId ? 'Edit Book' : 'Add Catalog Book'}</h1>
            <p className={s.subtitle}>{editingId ? 'Update book details' : 'Add new books to the library catalog for student requests'}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className={s.form}>
          <div className={s.innerContainer}>
            <div className="mb-4 flex items-center gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-library-panel text-library-paper">
                <BookA size={18} />
              </span>
              <h2 className="font-display text-xl font-semibold text-library-ink">Book Details</h2>
            </div>
            
            <div className={s.formGrid}>
              <label className={s.label}>
                <span className={s.labelSpan}>Title *</span>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  required
                  placeholder="e.g. Introduction to Algorithms"
                  className={s.textInput}
                />
              </label>

              <label className={s.label}>
                <span className={s.labelSpan}>Author *</span>
                <input
                  type="text"
                  name="author"
                  value={formData.author}
                  onChange={handleChange}
                  required
                  placeholder="e.g. Thomas H. Cormen"
                  className={s.textInput}
                />
              </label>

              <label className={s.label}>
                <span className={s.labelSpan}>Book Code *</span>
                <input
                  type="text"
                  name="bookCode"
                  value={formData.bookCode}
                  onChange={handleChange}
                  required
                  placeholder="e.g. CS101"
                  className={s.textInput}
                  disabled={editingId !== null} 
                />
              </label>

              <label className={s.label}>
                <span className={s.labelSpan}>Cover Image</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="block w-full text-sm text-library-ink/70 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-library-panel file:text-library-paper hover:file:bg-library-panel/90"
                />
                {imagePreview && (
                   <div className="mt-3 w-20 h-28 rounded-md overflow-hidden border border-library-ink/10">
                      <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                   </div>
                )}
              </label>

              <label className={s.label}>
                <span className={s.labelSpan}>Total Copies *</span>
                <input
                  type="number"
                  name="totalCopies"
                  min="1"
                  value={formData.totalCopies}
                  onChange={handleChange}
                  required
                  className={s.textInput}
                />
              </label>
            </div>
          </div>

          {message.text && (
            <div className={`p-4 rounded-2xl border ${message.type === 'error' ? 'bg-red-50 border-red-200 text-red-600' : 'bg-green-50 border-green-200 text-green-700'}`}>
              {message.text}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4">
            {editingId && (
              <button
                type="button"
                onClick={handleCancelEdit}
                className="rounded-2xl border border-library-ink/10 bg-white px-5 py-3 text-sm font-semibold text-library-ink transition hover:bg-library-paper"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={isSubmitting}
              className={`${s.submitButton} ${isSubmitting ? 'opacity-70 cursor-not-allowed' : ''}`}
            >
              {isSubmitting ? "Saving..." : editingId ? "Update Book" : "Add to Catalog"}
            </button>
          </div>
        </form>
      </section>

      {/* List of Books Section */}
      <section className={s.mainSection}>
        <div className="mb-6">
          <h2 className={s.title}>Manage Catalog</h2>
          <p className={s.subtitle}>View, edit, or delete existing books</p>
        </div>

        {catalogBooks.length === 0 ? (
          <div className="rounded-3xl border border-library-ink/10 bg-white/80 p-8 text-center text-library-ink/60">
            No books found in the catalog.
          </div>
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {catalogBooks.map(book => (
              <div key={book._id} className={s.bookCard}>
                <div className="mb-4 flex items-start justify-between gap-4">
                  <div className="flex gap-4 items-start">
                    {book.coverImage ? (
                      <div className="w-16 h-24 shrink-0 rounded-md overflow-hidden border border-library-ink/10">
                        <img src={book.coverImage} alt="Cover" className="w-full h-full object-cover" onError={(e) => { e.target.style.display = 'none'; }} />
                      </div>
                    ) : (
                      <div className="w-16 h-24 shrink-0 rounded-md bg-library-paper border border-library-ink/10 flex items-center justify-center text-library-ink/30">
                        <BookA size={24} />
                      </div>
                    )}
                    <div className={s.bookIndexWrapper}>
                      <span className={s.bookIndexLabel}>Book Details</span>
                      <h3 className="mt-1 font-semibold text-lg text-library-ink leading-tight">{book.title}</h3>
                      <p className="text-sm text-library-ink/60 mt-1">Author: {book.author}</p>
                      <p className="text-xs text-library-ink/45 font-mono mt-1">Code: {book.bookCode}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleEditClick(book)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-library-ink/10 bg-blue-50 text-blue-600 transition hover:bg-blue-100"
                      title="Edit Book"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(book._id)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-library-ink/10 bg-red-50 text-red-600 transition hover:bg-red-100"
                      title="Delete Book"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-library-ink/10 pt-3 text-sm">
                   <span className="text-library-ink/60">Stock Status</span>
                   <span className={`font-semibold ${book.availableCopies > 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {book.availableCopies} / {book.totalCopies} Available
                   </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default AdminAddBookPage;
