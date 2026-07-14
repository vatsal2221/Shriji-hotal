import React, { useEffect, useState, useRef } from 'react';
import QRCode from 'qrcode';
import { Download, RefreshCw, Printer } from 'lucide-react';

interface QrCodeCardProps {
  prefix: 'Table' | 'Room';
  number: number;
  onRegenerate?: () => void;
  key?: any;
}

export default function QrCodeCard({ prefix, number, onRegenerate }: QrCodeCardProps) {
  const [qrUrl, setQrUrl] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const identifier = `${prefix} ${number}`;
  // Build dynamic URL for scanning
  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
  const paramName = prefix.toLowerCase(); // 'table' or 'room'
  const scanUrl = `${currentOrigin}/?${paramName}=${number}`;

  const generateQR = async () => {
    setIsGenerating(true);
    try {
      // Adding a dynamic unique hash or timestamp for regeneration simulation
      const uniqueScanUrl = `${scanUrl}&t=${Date.now()}`;
      
      // Generate standard QR code URL
      const dataUrl = await QRCode.toDataURL(uniqueScanUrl, {
        width: 300,
        margin: 2,
        color: {
          dark: '#1c1917', // stone-900
          light: '#fdfbf7', // sand/cream
        }
      });
      setQrUrl(dataUrl);

      // Create rich canvas for high-quality PNG download with branding
      if (canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) {
          const img = new Image();
          img.src = dataUrl;
          img.onload = () => {
            // Draw background
            ctx.fillStyle = '#fdfbf7'; // Cream background
            ctx.fillRect(0, 0, 400, 500);

            // Draw header branding
            ctx.fillStyle = '#b45309'; // amber-700
            ctx.font = 'bold 24px "Playfair Display", Georgia, serif';
            ctx.textAlign = 'center';
            ctx.fillText('SHREEJI HOTEL', 200, 50);

            ctx.fillStyle = '#78716c'; // stone-500
            ctx.font = '14px "Inter", sans-serif';
            ctx.fillText('ROOM SERVICE & DINING', 200, 75);

            // Draw QR Code
            ctx.drawImage(img, 50, 100, 300, 300);

            // Draw identifier footer
            ctx.fillStyle = '#1c1917'; // stone-900
            ctx.font = 'bold 26px "JetBrains Mono", monospace';
            ctx.fillText(identifier.toUpperCase(), 200, 435);

            ctx.fillStyle = '#78716c'; // stone-500
            ctx.font = '12px "Inter", sans-serif';
            ctx.fillText('Scan to Order Food & Request Amenities', 200, 465);
          };
        }
      }
    } catch (err) {
      console.error('Failed to generate QR code', err);
    } finally {
      setIsGenerating(false);
    }
  };

  useEffect(() => {
    generateQR();
  }, [prefix, number]);

  const handleDownloadPNG = () => {
    if (canvasRef.current) {
      const dataUrl = canvasRef.current.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `Shreeji_Hotel_${prefix}_${number}.png`;
      link.href = dataUrl;
      link.click();
    }
  };

  const handlePrintIndividual = () => {
    // Create a temporary element and print
    const printWindow = window.open('', '_blank');
    if (printWindow && canvasRef.current) {
      const imgUrl = canvasRef.current.toDataURL('image/png');
      printWindow.document.write(`
        <html>
          <head>
            <title>Print - ${identifier}</title>
            <style>
              body {
                margin: 0;
                display: flex;
                align-items: center;
                justify-content: center;
                height: 100vh;
                font-family: sans-serif;
                background: #fff;
              }
              .card {
                border: 2px dashed #b45309;
                padding: 30px;
                text-align: center;
                width: 400px;
                border-radius: 20px;
              }
              img {
                width: 100%;
                max-width: 320px;
              }
              h1 {
                margin: 0;
                font-size: 26px;
                color: #b45309;
                font-family: Georgia, serif;
              }
              p {
                margin: 5px 0 20px 0;
                color: #555;
                font-size: 14px;
              }
              .table-num {
                font-size: 28px;
                font-weight: bold;
                color: #222;
                font-family: monospace;
                margin-top: 15px;
              }
            </style>
          </head>
          <body onload="window.print(); window.close();">
            <div class="card">
              <h1>SHREEJI HOTEL</h1>
              <p>ROOM SERVICE & DINING</p>
              <img src="${imgUrl}" />
              <div class="table-num">${identifier.toUpperCase()}</div>
              <p style="margin: 10px 0 0 0; font-size: 11px; color: #888;">Scan with smartphone camera to open order menu</p>
            </div>
          </body>
        </html>
      `);
      printWindow.document.close();
    }
  };

  const handleRegenerateClick = () => {
    generateQR();
    if (onRegenerate) onRegenerate();
  };

  return (
    <div className="relative group flex flex-col items-center p-5 bg-stone-50 border border-stone-200 rounded-2xl shadow-sm hover:shadow-md hover:border-amber-500/30 transition-all duration-300">
      {/* Hidden Canvas for High-Res Composite Generation */}
      <canvas
        ref={canvasRef}
        width={400}
        height={500}
        className="hidden"
      />

      {/* Header Branding (Micro-sized) */}
      <div className="text-center mb-1">
        <span className="text-[10px] font-bold tracking-widest text-amber-800 uppercase block">SHREEJI HOTEL</span>
      </div>

      {/* Main QR Display Window */}
      <div className="relative w-40 h-40 bg-stone-100 rounded-xl overflow-hidden flex items-center justify-center border border-stone-200/60 p-2">
        {isGenerating ? (
          <div className="absolute inset-0 bg-stone-100/90 flex items-center justify-center">
            <RefreshCw className="w-6 h-6 text-amber-600 animate-spin" />
          </div>
        ) : null}
        {qrUrl ? (
          <img
            src={qrUrl}
            alt={identifier}
            className="w-full h-full object-contain mix-blend-multiply"
          />
        ) : (
          <div className="w-full h-full bg-stone-200 animate-pulse rounded" />
        )}
      </div>

      {/* Footer Info */}
      <div className="text-center mt-3">
        <span className="text-sm font-mono font-bold text-stone-800 bg-stone-200/60 px-2.5 py-0.5 rounded-full block tracking-wide">
          {identifier.toUpperCase()}
        </span>
      </div>

      {/* Action Popover Controls on Hover/Static */}
      <div className="flex items-center gap-1.5 mt-4 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-300">
        <button
          onClick={handleDownloadPNG}
          id={`btn-dl-qr-${number}`}
          title="Download PNG Card"
          className="p-1.5 rounded-lg bg-stone-900 hover:bg-amber-600 hover:text-stone-950 text-stone-200 transition-all shadow-sm"
        >
          <Download className="w-4 h-4" />
        </button>
        <button
          onClick={handlePrintIndividual}
          id={`btn-print-qr-${number}`}
          title="Print QR Ticket"
          className="p-1.5 rounded-lg bg-stone-900 hover:bg-amber-600 hover:text-stone-950 text-stone-200 transition-all shadow-sm"
        >
          <Printer className="w-4 h-4" />
        </button>
        <button
          onClick={handleRegenerateClick}
          id={`btn-regen-qr-${number}`}
          title="Regenerate QR"
          className="p-1.5 rounded-lg bg-stone-900 hover:bg-amber-600 hover:text-stone-950 text-stone-200 transition-all shadow-sm"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
