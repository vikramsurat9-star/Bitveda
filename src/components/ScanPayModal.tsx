import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import jsQR from 'jsqr';
import { QRCodeSVG } from 'qrcode.react';
import {
  Camera,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Flashlight,
  FlashlightOff,
  ImageUp,
  Keyboard,
  QrCode,
  RefreshCw,
  ScanLine,
  Smartphone,
  SwitchCamera,
  Wallet,
  X,
} from 'lucide-react';
import { formatInr } from '../utils/exchange';
import {
  buildUpiPaymentLink,
  generateScanPayId,
  getCameraErrorMessage,
  getScaledScanDimensions,
  isValidUpiId,
  parseUpiQrPayload,
  SCAN_PAY_MIN_INR,
  validateScanPayForm,
  type ScanPaySource,
  type ScanPayValidationErrors,
} from '../utils/upiQr';
import type { UserAccount, WalletTransaction } from '../types/bitveda';

type InputMode = 'camera' | 'upload' | 'manual';
type FacingMode = 'environment' | 'user';

interface DetectedBarcode {
  rawValue?: string;
}

interface BarcodeDetectorLike {
  detect: (source: HTMLVideoElement) => Promise<DetectedBarcode[]>;
}

interface BarcodeDetectorConstructor {
  new (options?: { formats?: string[] }): BarcodeDetectorLike;
  getSupportedFormats?: () => Promise<string[]>;
}

interface TorchCapabilities extends MediaTrackCapabilities {
  torch?: boolean;
}

interface TorchConstraintSet extends MediaTrackConstraintSet {
  torch?: boolean;
}

function createQrBarcodeDetector(): BarcodeDetectorLike | null {
  if (typeof window === 'undefined') return null;
  const ctor = (window as unknown as { BarcodeDetector?: BarcodeDetectorConstructor })
    .BarcodeDetector;
  if (!ctor) return null;
  try {
    return new ctor({ formats: ['qr_code'] });
  } catch {
    return null;
  }
}

interface ScanPayModalProps {
  open: boolean;
  user: UserAccount | null;
  availableBalance: number;
  txCount: number;
  onClose: () => void;
  onSubmitWalletPayment: (tx: WalletTransaction) => Promise<void> | void;
  onOpenAuth: () => void;
}

export function ScanPayModal({
  open,
  user,
  availableBalance,
  txCount,
  onClose,
  onSubmitWalletPayment,
  onOpenAuth,
}: ScanPayModalProps) {
  const [inputMode, setInputMode] = useState<InputMode>('camera');
  const [paymentSource, setPaymentSource] = useState<ScanPaySource>(user ? 'wallet' : 'upi_app');

  const [upiId, setUpiId] = useState('');
  const [payeeName, setPayeeName] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [note, setNote] = useState('');

  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraStatus, setCameraStatus] = useState<'idle' | 'starting' | 'active' | 'error'>(
    'idle'
  );
  const [facingMode, setFacingMode] = useState<FacingMode>('environment');
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [nonUpiNotice, setNonUpiNotice] = useState<string | null>(null);

  const [scanMessage, setScanMessage] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [errors, setErrors] = useState<ScanPayValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [submittedTx, setSubmittedTx] = useState<{
    id: string;
    upiId: string;
    payeeName: string;
    amountInr: number;
  } | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scanSessionRef = useRef(0);
  const lastNonUpiRef = useRef<number>(0);

  const stopCamera = useCallback(() => {
    scanSessionRef.current += 1;
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraStatus('idle');
    setTorchSupported(false);
    setTorchOn(false);
  }, []);

  const applyScannedText = useCallback(
    (raw: string): boolean => {
      const parsed = parseUpiQrPayload(raw);
      if (!parsed) return false;
      setUpiId(parsed.upiId);
      setPayeeName(parsed.payeeName || parsed.upiId.split('@')[0]);
      if (parsed.amountInr !== null) {
        setAmountInput(String(parsed.amountInr));
      }
      if (parsed.note) {
        setNote(parsed.note);
      }
      setErrors({});
      setUploadError(null);
      setNonUpiNotice(null);
      setScanMessage(`Detected UPI ID: ${parsed.upiId}`);
      stopCamera();
      setInputMode('manual');
      return true;
    },
    [stopCamera]
  );

  const reportNonUpiQr = useCallback(() => {
    const now = Date.now();
    if (now - lastNonUpiRef.current < 2500) return;
    lastNonUpiRef.current = now;
    setNonUpiNotice('QR detected, but it is not a UPI payment QR code.');
    window.setTimeout(() => {
      setNonUpiNotice((prev) =>
        prev === 'QR detected, but it is not a UPI payment QR code.' ? null : prev
      );
    }, 2400);
  }, []);

  const startLiveCamera = useCallback(
    async (mode: FacingMode) => {
      stopCamera();
      const sessionId = scanSessionRef.current;
      setCameraError(null);
      setNonUpiNotice(null);

      if (typeof window !== 'undefined' && !window.isSecureContext) {
        setCameraStatus('error');
        setCameraError(getCameraErrorMessage('SecurityError', false));
        return;
      }

      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setCameraStatus('error');
        setCameraError(
          'Live camera scanning is not supported in this browser. Upload a QR screenshot or enter the UPI ID manually.'
        );
        return;
      }

      setCameraStatus('starting');

      const requestStream = async (): Promise<MediaStream> => {
        try {
          return await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: mode },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
            audio: false,
          });
        } catch (err) {
          const name = err instanceof Error ? err.name : undefined;
          if (name === 'OverconstrainedError' || name === 'ConstraintNotSatisfiedError') {
            return navigator.mediaDevices.getUserMedia({ video: true, audio: false });
          }
          throw err;
        }
      };

      try {
        const stream = await requestStream();
        if (scanSessionRef.current !== sessionId) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;

        const [videoTrack] = stream.getVideoTracks();
        if (videoTrack && typeof videoTrack.getCapabilities === 'function') {
          const capabilities = videoTrack.getCapabilities() as TorchCapabilities;
          setTorchSupported(Boolean(capabilities.torch));
        } else {
          setTorchSupported(false);
        }

        if (typeof navigator.mediaDevices.enumerateDevices === 'function') {
          navigator.mediaDevices
            .enumerateDevices()
            .then((devices) => {
              if (scanSessionRef.current !== sessionId) return;
              const videoInputs = devices.filter((d) => d.kind === 'videoinput');
              setHasMultipleCameras(videoInputs.length > 1);
            })
            .catch(() => {
              // Ignore enumerateDevices errors on restricted browsers
            });
        }

        const video = videoRef.current;
        if (!video) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        video.setAttribute('playsinline', 'true');
        video.srcObject = stream;
        await video.play();
        if (scanSessionRef.current !== sessionId) return;
        setCameraStatus('active');

        let barcodeDetector: BarcodeDetectorLike | null = createQrBarcodeDetector();
        let detectInFlight = false;

        const decodeWithJsQr = (v: HTMLVideoElement): boolean => {
          const c = canvasRef.current;
          if (!c) return false;
          const { width, height } = getScaledScanDimensions(v.videoWidth, v.videoHeight, 720);
          c.width = width;
          c.height = height;
          const ctx = c.getContext('2d', { willReadFrequently: true });
          if (!ctx) return false;
          ctx.drawImage(v, 0, 0, width, height);
          const imageData = ctx.getImageData(0, 0, width, height);
          const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'attemptBoth',
          });
          if (!decoded?.data) return false;
          if (applyScannedText(decoded.data)) return true;
          reportNonUpiQr();
          return false;
        };

        const tick = () => {
          if (scanSessionRef.current !== sessionId) return;
          const v = videoRef.current;
          if (v && v.readyState >= 2 && v.videoWidth > 0 && v.videoHeight > 0) {
            if (barcodeDetector && !detectInFlight) {
              detectInFlight = true;
              barcodeDetector
                .detect(v)
                .then((codes) => {
                  if (scanSessionRef.current !== sessionId) return;
                  for (const code of codes) {
                    if (code.rawValue) {
                      if (applyScannedText(code.rawValue)) {
                        return;
                      }
                      reportNonUpiQr();
                    }
                  }
                })
                .catch(() => {
                  barcodeDetector = null;
                  if (scanSessionRef.current === sessionId) {
                    decodeWithJsQr(v);
                  }
                })
                .finally(() => {
                  detectInFlight = false;
                });
            } else if (!barcodeDetector) {
              if (decodeWithJsQr(v)) return;
            }
          }
          rafRef.current = window.requestAnimationFrame(tick);
        };

        rafRef.current = window.requestAnimationFrame(tick);
      } catch (err) {
        if (scanSessionRef.current !== sessionId) return;
        const name = err instanceof Error ? err.name : undefined;
        const secure = typeof window === 'undefined' ? true : window.isSecureContext;
        setCameraError(getCameraErrorMessage(name, secure));
        setCameraStatus('error');
      }
    },
    [applyScannedText, reportNonUpiQr, stopCamera]
  );

  const handleSwitchCamera = () => {
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  const handleToggleTorch = async () => {
    const [track] = streamRef.current?.getVideoTracks() ?? [];
    if (!track) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as TorchConstraintSet],
      });
      setTorchOn(next);
    } catch {
      setTorchSupported(false);
    }
  };

  // Reset modal state on open / close
  useEffect(() => {
    if (open) {
      setSubmittedTx(null);
      setErrors({});
      setScanMessage(null);
      setUploadError(null);
      setCameraError(null);
      setNonUpiNotice(null);
      setPaymentSource(user ? 'wallet' : 'upi_app');
    } else {
      stopCamera();
    }
  }, [open, user, stopCamera]);

  // Stop camera on unmount
  useEffect(() => () => stopCamera(), [stopCamera]);

  // Escape key closes modal
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  // Automatically launch live camera when modal is open on camera tab
  useEffect(() => {
    if (!open || submittedTx || inputMode !== 'camera') {
      stopCamera();
      return;
    }
    void startLiveCamera(facingMode);
    return () => {
      stopCamera();
    };
  }, [open, submittedTx, inputMode, facingMode, startLiveCamera, stopCamera]);

  const handleFileUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploadError(null);

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setUploadError('Unable to read image. Please enter the UPI ID manually.');
          return;
        }
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        });
        if (!decoded?.data || !applyScannedText(decoded.data)) {
          setUploadError(
            'No valid UPI QR code found in that image. Try a clearer QR screenshot or enter the UPI ID manually.'
          );
        }
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setUploadError('Could not load that image file. Please try PNG or JPG.');
    };
    img.src = objectUrl;
  };

  if (!open) return null;

  const numericAmount = Number(amountInput);
  const upiReady = isValidUpiId(upiId);
  const upiDeepLink = upiReady
    ? buildUpiPaymentLink({
        upiId,
        payeeName,
        amountInr: Number.isFinite(numericAmount) && numericAmount > 0 ? numericAmount : undefined,
        note,
      })
    : '';

  const handleCopyUpi = async () => {
    if (!upiId.trim()) return;
    try {
      await navigator.clipboard.writeText(upiId.trim());
    } catch {
      // Clipboard may be restricted in sandboxed frames
    }
    setCopiedUpi(true);
    window.setTimeout(() => setCopiedUpi(false), 1800);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const validation = validateScanPayForm({
      upiId,
      payeeName,
      amountInr: numericAmount,
      paymentSource,
      availableBalance,
    });
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    setErrors({});

    if (paymentSource === 'upi_app') {
      // Deep link button handles direct app launch; keep form ready
      return;
    }

    if (!user) {
      onClose();
      onOpenAuth();
      return;
    }

    const cleanAmount = Math.round(numericAmount * 100) / 100;
    const txId = generateScanPayId(Date.now(), Math.round(cleanAmount + txCount * 29 + 11));
    const descriptionBase = payeeName.trim()
      ? `Scan & Pay to ${payeeName.trim()}`
      : `Scan & Pay to ${upiId.trim()}`;
    const fullDescription = note.trim()
      ? `${descriptionBase} (${note.trim()})`
      : descriptionBase;

    const tx: WalletTransaction = {
      id: txId,
      type: 'withdrawal',
      amountInr: cleanAmount,
      description: fullDescription.slice(0, 200),
      payoutMethod: 'upi',
      paymentOptionLabel: 'Scan & Pay (UPI)',
      beneficiaryName: payeeName.trim().slice(0, 100),
      accountIdentifier: upiId.trim().slice(0, 100),
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };

    setSubmitting(true);
    try {
      await onSubmitWalletPayment(tx);
      setSubmittedTx({
        id: txId,
        upiId: upiId.trim(),
        payeeName: payeeName.trim(),
        amountInr: cleanAmount,
      });
      setAmountInput('');
      setNote('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#081024]/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scan-pay-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF4FF] text-[#0B52F5]">
              <ScanLine className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="scan-pay-modal-title"
                className="font-display text-base font-extrabold text-[#0B1220] sm:text-lg"
              >
                Scan &amp; Pay (UPI)
              </h2>
              <p className="text-xs text-[#526075]">
                Scan any UPI QR code, upload a screenshot, or enter a UPI ID
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Scan and Pay"
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#0B1220]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-3.5 sm:px-6 sm:py-4">
          {submittedTx ? (
            <div className="py-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-[#059669]">
                <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-lg font-extrabold text-[#0B1220]">
                Payment Request Submitted
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#526075]">
                Your wallet UPI payment request is queued for processing. Track its live status in
                your homepage wallet or Wallet Drawer.
              </p>
              <div className="mt-5 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/70 text-left text-xs">
                <div className="flex items-center justify-between px-4 py-2.5">
                  <span className="text-[#526075]">Reference ID</span>
                  <span className="font-mono font-semibold text-[#0B1220]">{submittedTx.id}</span>
                </div>
                <div className="flex items-center justify-between px-4 py-2.5">
                  <span className="text-[#526075]">Recipient</span>
                  <span className="font-semibold text-[#0B1220]">{submittedTx.payeeName}</span>
                </div>
                <div className="flex items-center justify-between px-4 py-2.5">
                  <span className="text-[#526075]">UPI ID</span>
                  <span className="font-mono text-[#0B1220]">{submittedTx.upiId}</span>
                </div>
                <div className="flex items-center justify-between px-4 py-2.5">
                  <span className="text-[#526075]">Amount</span>
                  <span className="font-mono font-bold text-[#059669] tabular-nums">
                    {formatInr(submittedTx.amountInr)}
                  </span>
                </div>
              </div>
              <div className="mt-5 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedTx(null);
                    setUpiId('');
                    setPayeeName('');
                    setScanMessage(null);
                    setInputMode('camera');
                  }}
                  className="inline-flex h-10 flex-1 items-center justify-center rounded-xl border border-slate-200 text-xs font-semibold text-[#0B1220] hover:bg-slate-50"
                >
                  Pay Another
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex h-10 flex-1 items-center justify-center rounded-xl bg-[#0B52F5] text-xs font-semibold text-white hover:bg-[#0842CC]"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              {/* Scan Method Tabs */}
              <div
                role="tablist"
                aria-label="QR input method"
                className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={inputMode === 'camera'}
                  onClick={() => setInputMode('camera')}
                  className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    inputMode === 'camera'
                      ? 'bg-white text-[#0B1220] shadow-xs'
                      : 'text-[#526075] hover:text-[#0B1220]'
                  }`}
                >
                  <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Camera</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={inputMode === 'upload'}
                  onClick={() => setInputMode('upload')}
                  className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    inputMode === 'upload'
                      ? 'bg-white text-[#0B1220] shadow-xs'
                      : 'text-[#526075] hover:text-[#0B1220]'
                  }`}
                >
                  <ImageUp className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Upload QR</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={inputMode === 'manual'}
                  onClick={() => setInputMode('manual')}
                  className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    inputMode === 'manual'
                      ? 'bg-white text-[#0B1220] shadow-xs'
                      : 'text-[#526075] hover:text-[#0B1220]'
                  }`}
                >
                  <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Enter UPI</span>
                </button>
              </div>

              {/* Camera Scanner Panel */}
              {inputMode === 'camera' && (
                <div className="space-y-1.5">
                  <div className="relative h-44 overflow-hidden rounded-2xl bg-[#081024] sm:h-48">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className={`h-full w-full object-cover ${
                        facingMode === 'user' ? '-scale-x-100' : ''
                      }`}
                    />
                    <canvas ref={canvasRef} className="hidden" />

                    {cameraStatus === 'active' && (
                      <>
                        {/* Viewfinder corner brackets */}
                        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                          <div className="relative h-32 w-32 rounded-2xl border-2 border-emerald-400/90 shadow-[0_0_0_9999px_rgba(8,16,36,0.45)] sm:h-36 sm:w-36">
                            <span className="absolute inset-x-2 top-1/2 h-0.5 -translate-y-1/2 animate-pulse rounded-full bg-emerald-400/90" />
                          </div>
                        </div>

                        {/* Top live indicator + camera controls */}
                        <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#081024]/75 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-xs">
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                            Live QR Scan
                          </span>
                          <div className="flex items-center gap-1.5">
                            {torchSupported && (
                              <button
                                type="button"
                                onClick={() => void handleToggleTorch()}
                                aria-label={torchOn ? 'Turn off flashlight' : 'Turn on flashlight'}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#081024]/75 text-white backdrop-blur-xs transition-colors hover:bg-[#081024]"
                              >
                                {torchOn ? (
                                  <FlashlightOff className="h-3.5 w-3.5 text-amber-300" />
                                ) : (
                                  <Flashlight className="h-3.5 w-3.5" />
                                )}
                              </button>
                            )}
                            {hasMultipleCameras && (
                              <button
                                type="button"
                                onClick={handleSwitchCamera}
                                aria-label="Switch camera"
                                className="inline-flex h-7 items-center gap-1 rounded-full bg-[#081024]/75 px-2 text-[10px] font-semibold text-white backdrop-blur-xs transition-colors hover:bg-[#081024]"
                              >
                                <SwitchCamera className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Flip</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {nonUpiNotice && (
                          <div
                            role="status"
                            className="absolute inset-x-3 bottom-2.5 rounded-lg bg-amber-500/95 px-2.5 py-1.5 text-center text-[11px] font-semibold text-[#0B1220] shadow-xs"
                          >
                            {nonUpiNotice}
                          </div>
                        )}
                      </>
                    )}

                    {(cameraStatus === 'idle' || cameraStatus === 'starting') && !cameraError && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-5 text-center text-slate-200">
                        <QrCode className="h-8 w-8 animate-pulse text-blue-300" aria-hidden="true" />
                        <p className="text-xs font-medium">Starting live camera scanner...</p>
                      </div>
                    )}

                    {cameraStatus === 'error' && cameraError && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 p-4 text-center text-white">
                        <QrCode className="h-7 w-7 text-amber-300" aria-hidden="true" />
                        <p className="max-w-xs text-[11px] leading-relaxed text-slate-200">
                          {cameraError}
                        </p>
                        <div className="flex flex-wrap justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => void startLiveCamera(facingMode)}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#059669] px-3 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            <RefreshCw className="h-3 w-3" aria-hidden="true" />
                            <span>Retry Camera</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setInputMode('upload')}
                            className="inline-flex h-8 items-center rounded-lg bg-[#0B52F5] px-3 text-xs font-semibold text-white hover:bg-[#0842CC]"
                          >
                            Upload QR
                          </button>
                          <button
                            type="button"
                            onClick={() => setInputMode('manual')}
                            className="inline-flex h-8 items-center rounded-lg border border-white/25 px-3 text-xs font-semibold text-white hover:bg-white/10"
                          >
                            Enter UPI
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                  <p className="text-center text-[11px] text-[#526075]">
                    Point your camera at any PhonePe, Google Pay, Paytm, or BHIM QR code.
                  </p>
                </div>
              )}

              {/* Upload QR Image Panel */}
              {inputMode === 'upload' && (
                <div className="space-y-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-9 text-center transition-colors hover:border-[#0B52F5] hover:bg-[#EEF4FF]/40"
                  >
                    <ImageUp className="h-7 w-7 text-[#0B52F5]" aria-hidden="true" />
                    <span className="text-sm font-semibold text-[#0B1220]">
                      Choose UPI QR Screenshot
                    </span>
                    <span className="text-xs text-[#526075]">PNG, JPG, or WebP image</span>
                  </button>
                  {uploadError && (
                    <p className="text-xs font-medium text-rose-600" role="alert">
                      {uploadError}
                    </p>
                  )}
                </div>
              )}

              {/* Success notice when QR was parsed */}
              {scanMessage && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" aria-hidden="true" />
                  <span className="truncate">{scanMessage}</span>
                </div>
              )}

              {/* Payment Form + Payment Option Selector */}
              <form onSubmit={handleSubmit} noValidate className="space-y-3">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <div className="flex items-center justify-between">
                      <label htmlFor="sp-upi" className="block text-xs font-semibold text-[#0B1220]">
                        Recipient UPI ID
                      </label>
                      {upiId.trim() && (
                        <button
                          type="button"
                          onClick={handleCopyUpi}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B52F5] hover:underline"
                        >
                          {copiedUpi ? (
                            <>
                              <Check className="h-3 w-3" aria-hidden="true" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" aria-hidden="true" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                    <input
                      id="sp-upi"
                      type="text"
                      value={upiId}
                      onChange={(e) => {
                        setUpiId(e.target.value);
                        if (errors.upiId) setErrors((prev) => ({ ...prev, upiId: undefined }));
                      }}
                      placeholder="merchant@okhdfcbank"
                      className="mt-1 h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
                    />
                    {errors.upiId && (
                      <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
                        {errors.upiId}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="sp-name" className="block text-xs font-semibold text-[#0B1220]">
                      Recipient Name
                    </label>
                    <input
                      id="sp-name"
                      type="text"
                      maxLength={100}
                      value={payeeName}
                      onChange={(e) => {
                        setPayeeName(e.target.value);
                        if (errors.payeeName) {
                          setErrors((prev) => ({ ...prev, payeeName: undefined }));
                        }
                      }}
                      placeholder="Store or person name"
                      className="mt-1 h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
                    />
                    {errors.payeeName && (
                      <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
                        {errors.payeeName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="sp-amount" className="block text-xs font-semibold text-[#0B1220]">
                      Amount (INR)
                    </label>
                    <input
                      id="sp-amount"
                      type="number"
                      min={1}
                      step="any"
                      value={amountInput}
                      onChange={(e) => {
                        setAmountInput(e.target.value);
                        if (errors.amountInr) {
                          setErrors((prev) => ({ ...prev, amountInr: undefined }));
                        }
                      }}
                      placeholder="₹ Amount"
                      className="mt-1 h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-sm font-semibold text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white tabular-nums"
                    />
                    {errors.amountInr && (
                      <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
                        {errors.amountInr}
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="sp-note" className="block text-xs font-semibold text-[#0B1220]">
                      Note (Optional)
                    </label>
                    <input
                      id="sp-note"
                      type="text"
                      maxLength={100}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Bill number or payment reference"
                      className="mt-1 h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-[#0B1220] outline-none focus:border-[#0B52F5] focus:bg-white"
                    />
                  </div>
                </div>

                {/* Payment Option Selector */}
                <div className="space-y-2 border-t border-slate-100 pt-3">
                  <p className="text-xs font-semibold text-[#0B1220]">Payment Option</p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentSource('wallet');
                        setErrors({});
                      }}
                      className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition-colors ${
                        paymentSource === 'wallet'
                          ? 'border-[#0B52F5] bg-[#EEF4FF]/70'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <Wallet
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          paymentSource === 'wallet' ? 'text-[#0B52F5]' : 'text-slate-500'
                        }`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0B1220]">INR Wallet</p>
                        <p className="mt-0.5 font-mono text-[11px] text-[#526075] tabular-nums">
                          {user ? formatInr(availableBalance) : 'Sign in required'}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setPaymentSource('upi_app');
                        setErrors({});
                      }}
                      className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition-colors ${
                        paymentSource === 'upi_app'
                          ? 'border-[#059669] bg-emerald-50/70'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <Smartphone
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          paymentSource === 'upi_app' ? 'text-[#059669]' : 'text-slate-500'
                        }`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0B1220]">UPI App</p>
                        <p className="mt-0.5 text-[11px] text-[#526075]">
                          GPay, PhonePe, Paytm
                        </p>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Action Footer based on selected Payment Option */}
                {paymentSource === 'wallet' ? (
                  user ? (
                    <div className="space-y-2">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0B52F5] text-xs font-semibold text-white transition-colors hover:bg-[#0842CC] disabled:opacity-60"
                      >
                        <Wallet className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {submitting
                            ? 'Submitting Payment...'
                            : Number.isFinite(numericAmount) && numericAmount > 0
                              ? `Pay ${formatInr(numericAmount)} from Wallet`
                              : 'Pay from INR Wallet'}
                        </span>
                      </button>
                      <p className="text-center text-[11px] text-[#526075]">
                        Min ₹{SCAN_PAY_MIN_INR}.00 · Submitted as a UPI payout request and tracked
                        in your wallet history.
                      </p>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAuth();
                      }}
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0B52F5] text-xs font-semibold text-white transition-colors hover:bg-[#0842CC]"
                    >
                      <span>Sign in with Google to Pay from Wallet</span>
                    </button>
                  )
                ) : (
                  <div className="space-y-3">
                    {upiReady && (
                      <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                        <div className="shrink-0 rounded-lg bg-white p-1.5 shadow-xs">
                          <QRCodeSVG value={upiDeepLink} size={76} level="M" />
                        </div>
                        <div className="min-w-0 text-xs">
                          <p className="font-semibold text-[#0B1220]">Ready to pay via UPI App</p>
                          <p className="mt-0.5 truncate font-mono text-[11px] text-[#526075]">
                            {upiId.trim()}
                          </p>
                          {Number.isFinite(numericAmount) && numericAmount > 0 && (
                            <p className="mt-1 font-mono font-bold text-[#059669] tabular-nums">
                              {formatInr(numericAmount)}
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                    {upiReady ? (
                      <a
                        href={upiDeepLink}
                        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#059669] text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                      >
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {Number.isFinite(numericAmount) && numericAmount > 0
                            ? `Open UPI App to Pay ${formatInr(numericAmount)}`
                            : 'Open UPI App'}
                        </span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setErrors({ upiId: 'Enter or scan a valid UPI ID first.' })
                        }
                        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#059669] text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                      >
                        <Smartphone className="h-4 w-4" aria-hidden="true" />
                        <span>Open UPI App</span>
                      </button>
                    )}
                  </div>
                )}
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
