import { useRef, useState } from 'react';
import { ReceiptAPI } from '../api/api';


export default function ReceiptUpload({ onExtracted }) {
  const [status, setStatus] = useState('idle'); // idle | scanning | done | error
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(null);
  const inputRef = useRef(null);

  async function handleFile(file) {
    if (!file) return;
    setError('');
    setStatus('scanning');
    setPreview(URL.createObjectURL(file));

    const formData = new FormData();
    formData.append('receipt', file);

    try {
      const { data } = await ReceiptAPI.upload(formData);
      setStatus('done');
      onExtracted(data);
    } catch (err) {
      setStatus('error');
      setError(err.response?.data?.error || 'Could not read this receipt');
    }
  }

  return (
    <div>
      <div
        className="upload-dropzone"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFile(e.dataTransfer.files?.[0]);
        }}
      >
        {preview ? (
          <img src={preview} alt="Receipt preview" style={{ maxHeight: 160, borderRadius: 8, marginBottom: 10 }} />
        ) : (
          <div style={{ fontSize: 28, marginBottom: 8 }}>🧾</div>
        )}

        {status === 'scanning' && <p>Scanning receipt with OCR…</p>}
        {status === 'idle' && <p>Drop a receipt photo here, or click to upload</p>}
        {status === 'done' && <p style={{ color: 'var(--positive)' }}>Receipt scanned — review the details below</p>}
        {status === 'error' && <p style={{ color: 'var(--negative)' }}>{error}</p>}

        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          hidden
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
      </div>
    </div>
  );
}
