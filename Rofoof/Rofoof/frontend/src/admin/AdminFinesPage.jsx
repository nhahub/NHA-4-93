import React, { useEffect, useState } from 'react'
import { adminFinesPageStyles as s } from '../assets/dummyStyles';
import { useLibrary } from '../shared/LibraryContext';
import { CheckCircle2, Pencil, AlertCircle } from 'lucide-react';

const fineIntervals = [
    { value: "day", label: "Days" },
    { value: "week", label: "Weeks" },
    { value: "month", label: "Months" },
    { value: "year", label: "Years" },
];

const AdminFinesPage = () => {

    const { fineSettings, saveFineSettings } = useLibrary();
    const [form, setForm] = useState(fineSettings);
    const [toast, setToast] = useState({ text: "", type: "" });
    const [isEditing, setIsEditing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);


    useEffect(() => {
        setForm(fineSettings);
    }, [fineSettings]);

    useEffect(() => {
        if (!toast.text) return undefined;
        const timer = setTimeout(() => setToast({ text: "", type: "" }), 3000);
        return () => clearTimeout(timer);
    }, [toast]);

    //  to edit and update the fine setting

    const handleSubmit = async (event) => {
        event.preventDefault();
        setIsSaving(true);
        const result = await saveFineSettings(form);
        setIsSaving(false);
        setIsEditing(false);
        if (result?.ok === false) {
            setToast({ text: result.error || "Failed to save settings.", type: "error" });
        } else {
            setToast({ text: "Fine setting updated successfully", type: "success" });
        }
    }


    return (
        <div className={s.pageContainer}>
            {toast.text && (
                <div className={s.toastWrapper}>
                    <div className={s.toastContent}>
                        {toast.type === "error" ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
                        {toast.text}
                    </div>
                </div>
            )}
            <section className={s.mainSection}>
                <div className={s.headerFlex}>
                    <div>
                        <h1 className={s.title}>Fine Setting</h1>
                        <p className={s.subtitle}>Save the Overdue fine rule here. after saving, use the edit icon to update it again. </p>

                    </div>
                    {!isEditing && (
                        <button type='button' onClick={() => {
                            setForm(fineSettings);
                            setIsEditing(true);
                        }} className={s.editButton}>
                           <Pencil size={18}/>
                        </button>
                    )}
                </div>
                <form className={s.formContainer} onSubmit={handleSubmit}>
                  <label className={s.label}>
                    <span className={s.labelSpan}>Fine Amount</span>
                    <input type="number" min="0" value={form.amount} onChange={(event) =>
                        setForm((current) => ({
                            ...current,
                            amount : event.target.value,
                        }))
                    } disabled={!isEditing} className={s.input} />
                  </label>

                  <label className={s.label}>
                    <span className={s.labelSpan}>Fine Interval</span>
                    <select value={form.interval} onChange={(event) =>
                        setForm((current) =>({
                            ...current,
                            interval : event.target.value,
                        }))
                    } disabled={!isEditing} className={s.select} >
                       {fineIntervals.map((option) =>(
                        <option value={option.value} key={option.value}>{option.label}</option>
                       ))}
                    </select>
                  </label>
                  <label className={s.label}>
                    <span className={s.labelSpan}>Fine Interval Count</span>
                    <input type="number" min="1" value={form.intervalCount} onChange={(event) =>
                        setForm((current) => ({
                            ...current,
                            intervalCount : event.target.value,
                        }))
                    } disabled={!isEditing} className={s.input} />
                  </label>

                  {isEditing ? (
                    <button className={s.submitButton} type='submit' disabled={isSaving}>
                       {isSaving ? "Saving..." : "Save Fine Rule"}
                    </button>
                  ) : (
                    <div className={s.readOnlyDisplay}>
                        EGP {fineSettings.amount} every {fineSettings.intervalCount > 1 ? `${fineSettings.intervalCount} ${fineSettings.interval}s` : fineSettings.interval}
                    </div>
                  )}
                </form>
            </section>
        </div>
    )
}

export default AdminFinesPage