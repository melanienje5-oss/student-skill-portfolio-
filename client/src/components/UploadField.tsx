import { ImagePlus, LoaderCircle, UploadCloud } from "lucide-react";
import { useRef, useState } from "react";
import { trpc } from "@/lib/trpc";

export type UploadPurpose = "profile" | "project" | "certificate";
export default function UploadField({ purpose, value, onChange, label }: { purpose: UploadPurpose; value: string; onChange: (url: string) => void; label: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const upload = trpc.uploads.upload.useMutation();
  async function choose(file?: File) {
    if (!file) return;
    setError("");
    const pdf = file.type === "application/pdf";
    const maximum = pdf ? 5 * 1024 * 1024 : 3 * 1024 * 1024;
    if (file.size > maximum) { setError(pdf ? "Maximum PDF size is 5 MB." : "Maximum image size is 3 MB."); return; }
    if (!(file.type === "image/jpeg" || file.type === "image/png" || file.type === "image/webp" || (purpose === "certificate" && pdf))) { setError(purpose === "certificate" ? "Choose a JPG, PNG, WebP or PDF file." : "Choose a JPG, PNG or WebP image."); return; }
    try {
      const encoded = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("Could not read that file."));
        reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
        reader.readAsDataURL(file);
      });
      const result = await upload.mutateAsync({ purpose, mimeType: file.type, dataBase64: encoded });
      onChange(result.url);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Upload failed. Try again."); }
  }
  const isImage = value && !value.toLowerCase().endsWith(".pdf");
  return <div className="upload-field"><span className="upload-label">{label}</span><div className="upload-control">{isImage && <div className="upload-preview"><img src={value} alt="Selected upload preview" /></div>}{value && !isImage && <div className="upload-file-pill"><UploadCloud size={16} /> Certificate document attached</div>}<button type="button" className="upload-button" onClick={() => inputRef.current?.click()} disabled={upload.isPending}>{upload.isPending ? <><LoaderCircle className="spin" size={15} /> Uploading…</> : <><ImagePlus size={15} /> {value ? "Replace file" : "Choose file"}</>}</button><input ref={inputRef} type="file" accept={purpose === "certificate" ? "image/jpeg,image/png,image/webp,application/pdf" : "image/jpeg,image/png,image/webp"} className="visually-hidden" onChange={event => { void choose(event.target.files?.[0]); event.currentTarget.value = ""; }} /></div>{error && <span className="upload-error" role="alert">{error}</span>}<span className="upload-hint">{purpose === "certificate" ? "JPG, PNG, WebP or PDF · up to 5 MB" : "JPG, PNG or WebP · up to 3 MB"}</span></div>;
}
