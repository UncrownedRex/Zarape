import { CameraSlashIcon } from '@phosphor-icons/react';
import jsQR from 'jsqr';
import { useEffect, useEffectEvent, useRef, useState } from 'react';

/** Lado máximo del cuadro que se analiza: suficiente para un QR y ligero para la tableta. */
const SCAN_SIZE = 640;
const SCAN_EVERY_MS = 150;

/**
 * Lector de QR con la cámara (RF20). Analiza un cuadro del video cada 150 ms con jsQR;
 * `paused` deja la cámara encendida pero sin leer (mientras se muestra un pedido).
 */
export function QrScanner({ onRead, paused }: { onRead: (text: string) => void; paused: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const read = useEffectEvent((text: string) => {
    if (!paused) onRead(text);
  });

  useEffect(() => {
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', { willReadFrequently: true });

    function scan() {
      const element = video.current;
      if (stopped || !element || !context) return;
      if (element.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && element.videoWidth > 0) {
        const scale = Math.min(1, SCAN_SIZE / Math.max(element.videoWidth, element.videoHeight));
        canvas.width = Math.round(element.videoWidth * scale);
        canvas.height = Math.round(element.videoHeight * scale);
        context.drawImage(element, 0, 0, canvas.width, canvas.height);
        const image = context.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(image.data, image.width, image.height, { inversionAttempts: 'attemptBoth' });
        if (code?.data) read(code.data.trim());
      }
      timer = setTimeout(scan, SCAN_EVERY_MS);
    }

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('Este navegador no deja usar la cámara.');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      } catch {
        setError('No pudimos abrir la cámara. Revisa el permiso del navegador.');
        return;
      }
      if (stopped || !video.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      video.current.srcObject = stream;
      await video.current.play().catch(() => undefined);
      scan();
    }

    void start();
    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-carta border-3 border-tinta bg-tinta shadow-carta">
      {error ? (
        <div className="flex size-full flex-col items-center justify-center gap-3 p-6 text-center text-carta" role="alert">
          <CameraSlashIcon weight="bold" className="size-12" aria-hidden />
          <p className="text-lg font-semibold">{error}</p>
        </div>
      ) : (
        <>
          <video ref={video} muted playsInline aria-label="Cámara para leer el QR" className="size-full object-cover" />
          {/* Mira: dónde poner el código */}
          <div className="pointer-events-none absolute inset-[14%] rounded-md border-4 border-maiz" aria-hidden />
        </>
      )}
    </div>
  );
}
