import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { Invoice, Quotation } from '../types';
import { getLandingConfig } from '../services/database';
import { MaterialIcon } from './MaterialIcon';
import logoImg from '../img/LOGO.png';

interface InvoicePDFPreviewModalProps {
  data: Quotation | Invoice | null;
  onClose: () => void;
}

const formatMoney = (amount: number) =>
  new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);

export const exportSheetElementToPDF = async (element: HTMLElement, filename: string) => {
  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    backgroundColor: '#F4F5F7',
    logging: false
  });
  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const imgHeight = (canvas.height * pageWidth) / canvas.width;

  if (imgHeight <= pageHeight) {
    pdf.addImage(imgData, 'PNG', 0, 0, pageWidth, imgHeight);
  } else {
    let heightLeft = imgHeight;
    let position = 0;
    pdf.addImage(imgData, 'PNG', 0, position, pageWidth, imgHeight);
    heightLeft -= pageHeight;
    while (heightLeft > 0) {
      position -= pageHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, pageWidth, imgHeight);
      heightLeft -= pageHeight;
    }
  }
  pdf.save(filename);
};

export const InvoicePDFPreviewModal: React.FC<InvoicePDFPreviewModalProps> = ({
  data,
  onClose
}) => {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [downloading, setDownloading] = useState(false);

  if (!data) return null;

  const isInvoice = 'invoiceNumber' in data;
  const folio = isInvoice ? (data as Invoice).invoiceNumber : data.id;
  const landingConfig = getLandingConfig();

  const handleDownloadExactPDF = async () => {
    if (!sheetRef.current) return;
    setDownloading(true);
    try {
      await exportSheetElementToPDF(
        sheetRef.current,
        `${isInvoice ? 'Factura' : 'Cotizacion'}_${folio}.pdf`
      );
    } finally {
      setDownloading(false);
    }
  };

  const handlePrintExact = async () => {
    if (!sheetRef.current) return;
    const canvas = await html2canvas(sheetRef.current, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#F4F5F7',
      logging: false
    });
    const imgData = canvas.toDataURL('image/png');
    const win = window.open('', '_blank', 'width=900,height=1100');
    if (!win) return;
    win.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${isInvoice ? 'Factura' : 'Cotización'} ${folio}</title>
          <style>
            @page { size: A4 portrait; margin: 0; }
            html, body { margin: 0; padding: 0; background: #F4F5F7; }
            img { width: 100%; height: auto; display: block; }
          </style>
        </head>
        <body>
          <img src="${imgData}" onload="window.print(); setTimeout(() => window.close(), 300);" />
        </body>
      </html>
    `);
    win.document.close();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-6 overflow-y-auto bg-black/80 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl my-auto animate-smooth-scale"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Barra superior de acciones */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3 px-1">
          <div className="flex items-center gap-2 text-white">
            <MaterialIcon name="description" size={20} className="text-gold" />
            <span className="text-xs font-bold uppercase tracking-widest text-gold">
              Vista Previa del Documento PDF
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrintExact}
              className="px-4 py-2 rounded-full border border-gold/50 bg-black/40 hover:bg-gold/15 text-gold text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all"
            >
              <MaterialIcon name="print" size={16} />
              <span>Imprimir</span>
            </button>
            <button
              type="button"
              disabled={downloading}
              onClick={handleDownloadExactPDF}
              className="px-4 py-2 rounded-full bg-gold hover:bg-[#D4AF37] disabled:opacity-60 text-black text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-lg shadow-gold/25 transition-all"
            >
              <MaterialIcon name="cloud_download" size={16} />
              <span>{downloading ? 'Generando...' : 'Descargar PDF'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar vista previa"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
            >
              <MaterialIcon name="close" size={18} />
            </button>
          </div>
        </div>

        {/* Hoja exacta (capturada tal cual al imprimir o descargar PDF) */}
        <div
          ref={sheetRef}
          className="rounded-2xl overflow-hidden shadow-2xl bg-[#F4F5F7] text-slate-800 border border-gold/30"
        >
          {/* CABECERA CON GRADIENTE 3B NAVY & DORADO */}
          <div
            className="px-7 sm:px-10 pt-8 pb-14 text-white relative overflow-hidden"
            style={{
              background: 'linear-gradient(125deg, #05080F 0%, #0E172A 58%, #1C2942 100%)'
            }}
          >
            <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-[#C5A059]/20 blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-[#C5A059] via-[#E6C987] to-[#C5A059]" />

            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-6 items-start">
              {/* Columna Izquierda: Logo + Título grande */}
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl overflow-hidden border border-[#C5A059]/60 shadow-lg shrink-0">
                    <img
                      src={logoImg}
                      alt="3B Decoraciones"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <div className="text-lg font-bold tracking-wide text-white leading-tight">
                      3B <span className="text-[#C5A059]">DECORACIONES</span>
                    </div>
                    <div className="text-[10px] uppercase tracking-[0.25em] text-slate-300">
                      Diseño de Eventos
                    </div>
                  </div>
                </div>

                <div>
                  <h2 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white uppercase">
                    {isInvoice ? 'FACTURA' : 'COTIZACIÓN'}
                  </h2>
                  <p className="text-sm font-semibold text-[#C5A059] mt-1">#{folio}</p>
                </div>

                <p className="text-xs text-slate-300 pt-1">
                  {data.clientName}, {data.createdAt}
                </p>
              </div>

              {/* Columna Derecha */}
              <div className="sm:pl-8 space-y-3 text-xs">
                <div>
                  <div className="font-bold text-[#C5A059]">Fecha de Emisión</div>
                  <div className="text-slate-200">{data.createdAt}</div>
                </div>
                <div>
                  <div className="font-bold text-[#C5A059]">
                    {isInvoice ? 'Número de Factura' : 'Número de Cotización'}
                  </div>
                  <div className="text-slate-200 font-mono">{folio}</div>
                </div>
                <div className="pt-1">
                  <div className="font-bold text-[#C5A059] uppercase tracking-wider text-[11px]">
                    {isInvoice ? 'FACTURAR A:' : 'DIRIGIDO A:'}
                  </div>
                  <div className="font-semibold text-white">{data.clientName}</div>
                  <div className="text-slate-300">{data.clientEmail}</div>
                  {data.clientPhone && <div className="text-slate-300">{data.clientPhone}</div>}
                </div>
                <div className="pt-1">
                  <span className="font-bold text-slate-200">Total a Pagar: </span>
                  <span className="font-extrabold text-[#C5A059] text-sm">
                    {formatMoney(data.total)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* HOJA BLANCA SUPERPUESTA */}
          <div className="relative -mt-7 mx-3 sm:mx-5 bg-[#F4F5F7] rounded-t-2xl px-4 sm:px-7 pt-6 pb-8">
            <div className="grid grid-cols-12 items-center bg-[#E4E6EB] text-[#0F172A] rounded-xl px-4 py-3 text-xs font-bold">
              <div className="col-span-2 sm:col-span-1">NO.</div>
              <div className="col-span-5 sm:col-span-5">Descripción del Servicio</div>
              <div className="col-span-2 text-right">Precio</div>
              <div className="col-span-1 text-center">Cant.</div>
              <div className="col-span-2 text-right">Total</div>
            </div>

            <div className="mt-2 space-y-1.5">
              {data.items.map((item, idx) => {
                const isEvenPill = idx % 2 === 1;
                const rowNum = String(idx + 1).padStart(2, '0') + '.';
                return (
                  <div
                    key={item.id || idx}
                    className={`grid grid-cols-12 items-center px-4 py-3 rounded-xl text-xs ${
                      isEvenPill ? 'bg-[#E7E9EE]' : 'bg-transparent'
                    }`}
                  >
                    <div className="col-span-2 sm:col-span-1 font-semibold text-slate-600">
                      {rowNum}
                    </div>
                    <div className="col-span-5 sm:col-span-5 pr-2">
                      <div className="font-bold text-[#0F172A]">{item.description}</div>
                      <div className="text-[11px] text-slate-500">
                        {data.eventType} {data.eventDate ? `• ${data.eventDate}` : ''}
                      </div>
                    </div>
                    <div className="col-span-2 text-right text-slate-700">
                      {formatMoney(item.unitPrice)}
                    </div>
                    <div className="col-span-1 text-center text-slate-700 font-medium">
                      {item.quantity}
                    </div>
                    <div className="col-span-2 text-right font-bold text-[#0F172A]">
                      {formatMoney(item.quantity * item.unitPrice)}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Sección inferior */}
            <div className="mt-8 pt-4 grid grid-cols-1 sm:grid-cols-12 gap-6 items-start">
              <div className="sm:col-span-7 space-y-5 text-xs text-slate-700">
                <div>
                  <h4 className="text-sm font-bold text-[#0F172A] mb-2">
                    Gracias por su preferencia
                  </h4>
                  <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <MaterialIcon name="call" size={14} className="text-[#C5A059]" />
                      {landingConfig.phoneNumber}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MaterialIcon name="mail" size={14} className="text-[#C5A059]" />
                      {landingConfig.contactEmail}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="font-extrabold text-[#0F172A] uppercase tracking-wider text-[11px] mb-1">
                    MÉTODO DE PAGO
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Transferencia Bancaria / Pago Móvil / Efectivo
                    <br />
                    3B Decoraciones C.A. • Cuenta Corriente
                  </p>
                </div>

                <div>
                  <div className="font-extrabold text-[#0F172A] uppercase tracking-wider text-[11px] mb-1">
                    TÉRMINOS Y CONDICIONES
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Reserva garantizada con 50% de anticipo. Saldo restante 72 horas antes del montaje del evento.
                  </p>
                </div>
              </div>

              <div className="sm:col-span-5 space-y-3">
                <div className="flex justify-between text-xs px-2 text-slate-700">
                  <span className="font-bold">Sub total</span>
                  <span>:</span>
                  <span className="font-semibold">{formatMoney(data.total)}</span>
                </div>
                <div className="flex justify-between text-xs px-2 text-slate-700">
                  <span className="font-bold">Impuestos</span>
                  <span>:</span>
                  <span className="font-semibold">{formatMoney(0)}</span>
                </div>

                <div
                  className="rounded-xl px-5 py-3 flex items-center justify-between text-white shadow-lg"
                  style={{
                    background: 'linear-gradient(90deg, #0A1122 0%, #9E7B34 55%, #C5A059 100%)'
                  }}
                >
                  <span className="font-bold text-sm">Total</span>
                  <span className="font-bold">:</span>
                  <span className="font-extrabold text-base">{formatMoney(data.total)}</span>
                </div>

                <div className="pt-5 text-center">
                  <div className="font-bold text-sm text-[#0F172A]">3B Decoraciones</div>
                  <div className="text-[11px] text-slate-500">Dirección General</div>
                  <svg
                    viewBox="0 0 180 48"
                    className="w-36 h-11 mx-auto mt-1 text-[#0F172A]"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  >
                    <path d="M22,32 C38,10 64,10 82,28 C98,44 128,40 144,22 C154,10 132,8 118,22 C104,36 74,44 48,34 C32,28 18,38 14,42" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default InvoicePDFPreviewModal;
