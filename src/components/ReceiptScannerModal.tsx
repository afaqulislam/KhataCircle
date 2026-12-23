import React, { useCallback, useState } from 'react';
import { AlertCircle, FileImage, ScanLine, Upload, X } from 'lucide-react';
import { auth } from '../firebase';
import { useAccessibleDialog } from '../hooks/useAccessibleDialog';
import { prepareReceiptImageForUpload } from '../lib/imageCompression';
import { isValidDateString } from '../lib/validation';
import { EXPENSE_CATEGORIES, type ScannedReceiptResult } from '../types';
import { ReceiptReviewForm } from './receipts/ReceiptReviewForm';
import { Button } from './ui/Button';

interface ReceiptScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyVerifiedReceipt: (verified: {
    title: string;
    amount: string;
    date: string;
    category: string;
    description: string;
    merchantName: string;
    currency: string;
    itemsCount: number;
  }) => void;
}

const MAX_INPUT_BYTES = 10 * 1024 * 1024;
const VALID_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

function inferImageMimeType(file: File): string | null {
  const raw = file.type.trim().toLowerCase();
  if (raw && VALID_TYPES.has(raw)) return raw;
  const name = file.name.toLowerCase();
  if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg';
  if (name.endsWith('.png')) return 'image/png';
  if (name.endsWith('.webp')) return 'image/webp';
  if (name.endsWith('.heic')) return 'image/heic';
  if (name.endsWith('.heif')) return 'image/heif';
  return null;
}

export function ReceiptScannerModal({
  isOpen,
  onClose,
  onApplyVerifiedReceipt,
}: ReceiptScannerModalProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [previewFailed, setPreviewFailed] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [base64Data, setBase64Data] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScannedReceiptResult | null>(null);

  const [editMerchant, setEditMerchant] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editCategory, setEditCategory] = useState('Other');
  const [editCurrency, setEditCurrency] = useState('');

  const handleClose = useCallback(() => {
    setPreviewUrl(null);
    setSelectedFileName('');
    setPreviewFailed(false);
    setPreparing(false);
    setBase64Data(null);
    setAnalyzing(false);
    setError(null);
    setResult(null);
    setEditMerchant('');
    setEditAmount('');
    setEditDate('');
    setEditCategory('Other');
    setEditCurrency('');
    onClose();
  }, [onClose]);

  const dialogRef = useAccessibleDialog(isOpen, handleClose, analyzing || preparing);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setError(null);
    setResult(null);
    setPreviewFailed(false);
    if (!file) return;

    const detectedType = inferImageMimeType(file);
    if (!detectedType) {
      setError('Unsupported file format. Please select a JPG, PNG, WebP, or HEIC image.');
      return;
    }
    if (file.size > MAX_INPUT_BYTES) {
      setError('File size exceeds 10 MB. Please choose a smaller photo.');
      return;
    }

    setPreparing(true);
    setBase64Data(null);
    setPreviewUrl(null);
    setSelectedFileName(file.name);

    try {
      const normalizedFile =
        file.type === detectedType
          ? file
          : new File([file], file.name, { type: detectedType });
      const prepared = await prepareReceiptImageForUpload(normalizedFile);
      setMimeType(prepared.mimeType);
      setPreviewUrl(prepared.dataUrl);
      setBase64Data(prepared.base64);
    } catch (err) {
      setSelectedFileName('');
      setError(
        err instanceof Error ? err.message : 'Failed to prepare image for scanning.'
      );
    } finally {
      setPreparing(false);
      // Reset input so re-selecting the same file triggers onChange
      e.target.value = '';
    }
  };

  const handleAnalyze = async () => {
    if (!base64Data) {
      setError('Please select a receipt image first.');
      return;
    }

    setAnalyzing(true);
    setError(null);
    setResult(null);

    try {
      const idToken = await auth?.currentUser?.getIdToken();
      if (!idToken) {
        setError('Please sign in again before scanning a receipt.');
        return;
      }

      const resp = await fetch('/api/receipts/scan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ imageBase64: base64Data, mimeType }),
      });

      const rawText = await resp.text();
      let data: (ScannedReceiptResult & { error?: string }) | null = null;
      try {
        data = JSON.parse(rawText) as ScannedReceiptResult & { error?: string };
      } catch {
        data = null;
      }

      if (!resp.ok || !data) {
        setError(
          data?.error ||
            (resp.status === 413
              ? 'Receipt image is too large to upload. Please crop or take a smaller photo.'
              : resp.status === 503 || resp.status === 504
                ? 'The receipt scanner is busy right now. Please wait a moment and try again.'
                : 'Unable to analyze receipt. Please try again.')
        );
        return;
      }

      setResult(data);
      setEditMerchant(data.merchantName || '');
      setEditAmount(data.totalAmount > 0 ? data.totalAmount.toFixed(2) : '');
      setEditDate(data.receiptDate || '');
      setEditCategory(
        EXPENSE_CATEGORIES.includes(data.suggestedCategory as (typeof EXPENSE_CATEGORIES)[number])
          ? data.suggestedCategory
          : 'Other'
      );
      setEditCurrency(data.currency || '');
    } catch {
      setError('Network error while contacting the receipt scanner service.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleConfirmApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editMerchant.trim()) {
      setError('Please enter a merchant or expense title before applying.');
      return;
    }
    const parsedNum = Number.parseFloat(editAmount.replace(/,/g, ''));
    if (!editAmount.trim() || !Number.isFinite(parsedNum) || parsedNum <= 0) {
      setError('Please verify and enter a valid total amount greater than zero.');
      return;
    }
    const trimmedDate = editDate.trim();
    if (trimmedDate && !isValidDateString(trimmedDate)) {
      setError('Please enter a valid receipt date (YYYY-MM-DD) or leave it blank.');
      return;
    }

    const itemSummary =
      result && result.items.length > 0
        ? `Receipt items: ${result.items
            .slice(0, 6)
            .map((it) => `${it.name} (${it.price.toFixed(2)})`)
            .join(', ')}${result.items.length > 6 ? ` (+${result.items.length - 6} more)` : ''}`
        : `Scanned receipt from ${editMerchant.trim()}`;

    onApplyVerifiedReceipt({
      title: editMerchant.trim(),
      amount: parsedNum.toFixed(2),
      date: trimmedDate,
      category: editCategory,
      description: itemSummary,
      merchantName: editMerchant.trim(),
      currency: editCurrency.trim(),
      itemsCount: result?.items.length ?? 0,
    });
    handleClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-woday-dark/60 flex items-center justify-center p-4 overflow-y-auto transition-opacity duration-[400ms] ease-out"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-scanner-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !analyzing && !preparing) handleClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="woday-card max-w-2xl w-full my-8 overflow-hidden focus:outline-none"
      >
        <div className="px-6 py-4 bg-woday-dark text-woday-on-dark flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ScanLine className="w-5 h-5 text-woday-on-dark shrink-0" aria-hidden="true" />
            <div>
              <h2
                id="receipt-scanner-title"
                className="text-[26px] leading-[1.2] font-normal text-woday-on-dark font-display"
              >
                Scan Receipt
              </h2>
              <p className="text-[12px] leading-[1.5] text-woday-muted-light">
                Upload a bill photo, check the extracted values, and fill your expense form
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={analyzing || preparing}
            className="min-w-[44px] min-h-[44px] -mr-2 inline-flex items-center justify-center text-woday-muted-light hover:text-woday-on-dark rounded-[10px] transition-colors duration-200 ease-in-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-on-dark cursor-pointer disabled:opacity-50"
            aria-label="Close scanner"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 sm:p-8 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
            <div className="space-y-3">
              <label className="block border border-dashed border-woday-muted-light rounded-[20px] p-4 text-center cursor-pointer hover:border-woday-ink focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-woday-dark transition-colors duration-200 ease-in-out bg-woday-light">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
                  onChange={handleFileChange}
                  disabled={analyzing || preparing}
                  aria-label="Upload receipt image (JPG, PNG, WebP, or HEIC)"
                  className="sr-only"
                />
                {preparing ? (
                  <div className="py-10 flex flex-col items-center gap-2 text-woday-muted-dark">
                    <FileImage className="w-5 h-5 text-woday-ink" aria-hidden="true" />
                    <span className="text-[14px] leading-[1.5] font-semibold text-woday-ink mt-1">
                      Optimizing photo...
                    </span>
                  </div>
                ) : previewUrl && !previewFailed ? (
                  <img
                    src={previewUrl}
                    alt="Uploaded receipt preview"
                    onError={() => setPreviewFailed(true)}
                    className="max-h-64 mx-auto rounded-[10px] object-contain"
                  />
                ) : base64Data && previewFailed ? (
                  <div className="py-10 px-3 flex flex-col items-center gap-2 text-woday-muted-dark">
                    <FileImage className="w-5 h-5 text-woday-ink" aria-hidden="true" />
                    <span className="text-[14px] leading-[1.5] font-semibold text-woday-ink mt-1 break-all">
                      {selectedFileName || 'Receipt photo selected'}
                    </span>
                    <span className="text-[12px] leading-[1.5] text-woday-muted-dark">
                      Preview unavailable for this format in your browser, but it is ready to scan.
                    </span>
                  </div>
                ) : (
                  <div className="py-10 flex flex-col items-center gap-2 text-woday-muted-dark">
                    <Upload className="w-5 h-5 text-woday-ink" aria-hidden="true" />
                    <span className="text-[14px] leading-[1.5] font-semibold text-woday-ink mt-1">
                      Choose a Receipt Photo
                    </span>
                    <span className="text-[12px] leading-[1.5] text-woday-muted-dark">
                      JPG, PNG, WebP, or HEIC up to 10 MB (auto-compressed)
                    </span>
                  </div>
                )}
              </label>

              {base64Data && (
                <Button
                  variant="primary"
                  size="lg"
                  loading={analyzing}
                  disabled={preparing}
                  onClick={handleAnalyze}
                  className="w-full"
                >
                  {!analyzing && <FileImage className="w-4 h-4" aria-hidden="true" />}
                  <span>{analyzing ? 'Reading Receipt...' : 'Read Receipt'}</span>
                </Button>
              )}
            </div>

            <div>
              {!result ? (
                <div className="rounded-[20px] p-6 bg-woday-light text-[14px] leading-[1.5] text-woday-muted-dark space-y-3">
                  <p className="font-semibold text-woday-ink text-[12px] leading-[1.5]">
                    How Verification Works
                  </p>
                  <div className="space-y-2 text-[12px] leading-[1.5]">
                    <p>1. Choose a clear photo of your receipt or bill.</p>
                    <p>2. Check the merchant name, date, total, and items.</p>
                    <p>3. Edit any field before adding it to the expense.</p>
                  </div>
                </div>
              ) : (
                <ReceiptReviewForm
                  result={result}
                  merchant={editMerchant}
                  amount={editAmount}
                  currency={editCurrency}
                  date={editDate}
                  category={editCategory}
                  onMerchantChange={setEditMerchant}
                  onAmountChange={setEditAmount}
                  onCurrencyChange={setEditCurrency}
                  onDateChange={setEditDate}
                  onCategoryChange={setEditCategory}
                  onCancel={handleClose}
                  onSubmit={handleConfirmApply}
                />
              )}
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="p-4 rounded-[10px] bg-woday-light border-2 border-woday-dark flex items-start gap-3 text-[14px] leading-[1.5] text-woday-ink"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-1" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
