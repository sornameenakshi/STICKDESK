import React, { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import jsQR from "jsqr";
import { Camera, Download, QrCode, Search, Upload, X } from "lucide-react";
import { Customer, Language } from "../types";
import { t } from "../i18n";

export function encodeCustomerQrPayload(customer: Customer): string {
  return `STITCHMATE:CUST:${customer.id}:${customer.qrToken}`;
}

export function decodeCustomerQrPayload(
  raw: string,
  customers: Customer[]
): Customer | undefined {
  const trimmed = raw.trim();
  if (trimmed.startsWith("STITCHMATE:CUST:")) {
    const parts = trimmed.split(":");
    const id = parts[2];
    const token = parts[3];
    return customers.find((c) => c.id === id && c.qrToken === token) || customers.find((c) => c.id === id);
  }
  const upper = trimmed.toUpperCase();
  return customers.find(
    (c) =>
      c.id.toUpperCase() === upper ||
      c.qrToken.toUpperCase() === upper ||
      c.phone.replace(/\D/g, "").endsWith(trimmed.replace(/\D/g, ""))
  );
}

interface CustomerQrDisplayProps {
  customer: Customer;
  lang: Language;
}

export const CustomerQrDisplay: React.FC<CustomerQrDisplayProps> = ({ customer, lang }) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  useEffect(() => {
    const payload = encodeCustomerQrPayload(customer);
    QRCode.toDataURL(payload, {
      width: 220,
      margin: 2,
      color: { dark: "#221836", light: "#FFFFFF" },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(""));
  }, [customer]);

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement("a");
    link.href = qrDataUrl;
    link.download = `${customer.id}_${customer.name.replace(/\s+/g, "_")}_QR.png`;
    link.click();
  };

  return (
    <div className="rounded-2xl border border-[#E8DFF3] bg-[#FCF9F5] p-5 flex flex-col sm:flex-row items-center gap-5">
      <div className="bg-white p-3 rounded-2xl border border-[#E8DFF3] shrink-0">
        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            alt={`QR code for ${customer.name}`}
            className="w-36 h-36 object-contain"
          />
        ) : (
          <div className="w-36 h-36 flex items-center justify-center text-[#584B70]">
            <QrCode className="w-12 h-12" />
          </div>
        )}
      </div>
      <div className="flex-1 text-center sm:text-left">
        <h4 className="font-display font-semibold text-base text-[#221836]">
          {t(lang, "customerQrTitle")}
        </h4>
        <p className="text-sm text-[#584B70] mt-1">{t(lang, "customerQrNote")}</p>
        <p className="font-mono-num text-xs text-[#584B70] mt-2">
          {customer.id} · {customer.qrToken}
        </p>
        <button
          type="button"
          onClick={handleDownloadQr}
          className="mt-3 inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#EAE0FF] text-[#221836] font-medium text-sm hover:bg-[#DDD0FA] transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>{lang === "ta" ? "QR பதிவிறக்கம்" : "Download QR Card"}</span>
        </button>
      </div>
    </div>
  );
};

interface QrScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  customers: Customer[];
  onCustomerFound: (customer: Customer) => void;
  lang: Language;
}

export const QrScannerModal: React.FC<QrScannerModalProps> = ({
  isOpen,
  onClose,
  customers,
  onCustomerFound,
  lang,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [manualCode, setManualCode] = useState("");

  const stopCamera = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setErrorMsg("");
      setManualCode("");
    }
    return () => stopCamera();
  }, [isOpen]);

  const startCamera = async () => {
    setErrorMsg("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);

      const scanFrame = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas || !streamRef.current) return;
        if (video.readyState === video.HAVE_ENOUGH_DATA) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imageData.data, imageData.width, imageData.height);
            if (code?.data) {
              const found = decodeCustomerQrPayload(code.data, customers);
              if (found) {
                stopCamera();
                onCustomerFound(found);
                onClose();
                return;
              } else {
                setErrorMsg(
                  lang === "ta"
                    ? "இந்த QR குறியீட்டிற்கு வாடிக்கையாளர் கிடைக்கவில்லை."
                    : "QR scanned, but no matching customer was found in this shop."
                );
              }
            }
          }
        }
        rafRef.current = requestAnimationFrame(scanFrame);
      };
      rafRef.current = requestAnimationFrame(scanFrame);
    } catch {
      setErrorMsg(
        lang === "ta"
          ? "கேமரா அனுமதி கிடைக்கவில்லை. கீழே QR படத்தை பதிவேற்றவும் அல்லது வாடிக்கையாளர் எண்ணை உள்ளிடவும்."
          : "Camera unavailable or denied. You can upload a QR image or enter the Customer ID / QR token below."
      );
      setCameraActive(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg("");
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height);
      if (code?.data) {
        const found = decodeCustomerQrPayload(code.data, customers);
        if (found) {
          onCustomerFound(found);
          onClose();
        } else {
          setErrorMsg(
            lang === "ta"
              ? "QR படிக்கப்பட்டது, ஆனால் வாடிக்கையாளர் கிடைக்கவில்லை."
              : "QR decoded, but no matching customer found."
          );
        }
      } else {
        setErrorMsg(
          lang === "ta"
            ? "இந்த படத்தில் தெளிவான QR குறியீடு இல்லை."
            : "No readable QR code detected in that image."
        );
      }
    };
    img.src = URL.createObjectURL(file);
  };

  const handleManualLookup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    const found = decodeCustomerQrPayload(manualCode, customers);
    if (found) {
      onCustomerFound(found);
      onClose();
    } else {
      setErrorMsg(
        lang === "ta"
          ? "பொருந்தும் வாடிக்கையாளர் கிடைக்கவில்லை."
          : "No customer matches that ID or QR token."
      );
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border border-[#E8DFF3] p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#F4EEFF] flex items-center justify-center text-[#6D3FD6]">
              <QrCode className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-display font-bold text-lg text-[#221836]">
                {t(lang, "scanCustomerQr")}
              </h3>
              <p className="text-xs text-[#584B70]">
                {lang === "ta"
                  ? "கேமரா அல்லது QR படம் மூலம் சுயவிவரத்தைத் திறக்கவும்"
                  : "Scan with camera, upload a QR card, or enter Customer ID"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#584B70] hover:bg-[#F4EEFF]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          {cameraActive ? (
            <div className="relative rounded-2xl overflow-hidden bg-[#221836] aspect-video">
              <video ref={videoRef} className="w-full h-full object-cover" playsInline muted />
              <canvas ref={canvasRef} className="hidden" />
              <button
                type="button"
                onClick={stopCamera}
                className="absolute bottom-3 right-3 px-4 py-2 min-h-[44px] rounded-xl bg-white text-[#221836] font-medium text-sm"
              >
                {lang === "ta" ? "கேமராவை நிறுத்து" : "Stop Camera"}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={startCamera}
                className="min-h-[52px] px-4 py-3 rounded-2xl bg-[#6D3FD6] text-white font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#5B32B8] transition-colors"
              >
                <Camera className="w-5 h-5" />
                <span>{lang === "ta" ? "கேமரா மூலம் ஸ்கேன்" : "Open Camera Scanner"}</span>
              </button>
              <label className="min-h-[52px] px-4 py-3 rounded-2xl bg-[#FCEBF1] text-[#221836] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer hover:bg-[#F9DCE7] transition-colors">
                <Upload className="w-5 h-5 text-[#9E3563]" />
                <span>{lang === "ta" ? "QR படம் பதிவேற்று" : "Upload QR Image"}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-[#FCEBF1] text-[#8E1C4A] text-sm font-medium">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleManualLookup} className="pt-2 border-t border-[#E8DFF3]">
            <label className="block text-sm font-medium text-[#221836] mb-2">
              {lang === "ta"
                ? "அல்லது வாடிக்கையாளர் எண் / QR குறியீடு உள்ளிடவும்"
                : "Or enter Customer ID / QR Token"}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="CUST-1001 or SM-QR-8841A"
                className="flex-1 min-h-[48px] px-4 rounded-xl border border-[#E8DFF3] bg-[#FCF9F5] text-[#221836] text-sm focus:outline-none focus:ring-2 focus:ring-[#6D3FD6]"
              />
              <button
                type="submit"
                className="min-h-[48px] px-5 rounded-xl bg-[#EAE0FF] text-[#221836] font-semibold text-sm flex items-center gap-2 hover:bg-[#DDD0FA] whitespace-nowrap shrink-0"
              >
                <Search className="w-4 h-4" />
                <span>{lang === "ta" ? "திற" : "Open"}</span>
              </button>
            </div>
          </form>

          {customers.length > 0 && (
            <div className="pt-2">
              <p className="text-xs font-medium text-[#584B70] mb-2">
                {lang === "ta" ? "விரைவு தேர்வு:" : "Quick open sample customer QR:"}
              </p>
              <div className="flex flex-wrap gap-2">
                {customers.slice(0, 4).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      onCustomerFound(c);
                      onClose();
                    }}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#E8DFF3] bg-[#FCF9F5] text-xs font-medium text-[#221836] hover:bg-[#F4EEFF] whitespace-nowrap shrink-0"
                  >
                    {c.name} ({c.id})
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
