
import { useEffect, useRef, useState } from "react";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

import {
  getReceiptSettings,
  DEFAULT_RECEIPT_SETTINGS,
  type ReceiptSettings,
} from "@kampong-tenga/firebase";

import type { Order, OrderStatus } from "../../types";
import { statusOptions } from "../../data/orders";
import Icon from "../common/Icon";
import StatusPill from "../common/StatusPill";
import { formatRupiah } from "./OrderTable";
import ReceiptDocument from "./ReceiptDocument";
import { db } from "../../lib/firebase";
import "./ReceiptDocument.css";

type Props = {
  order: Order;
  onClose: () => void;
  onUpdateStatus: (orderId: string, status: OrderStatus) => Promise<void> | void;
  openReceiptOnly?: boolean;
};

type ReceiptWidth = "58mm" | "80mm";

export default function OrderDetailModal({
  order,
  onClose,
  onUpdateStatus,
  openReceiptOnly = false,
}: Props) {
  const [draftStatus, setDraftStatus] =
    useState<OrderStatus>(order.status);

  const [receiptWidth, setReceiptWidth] =
    useState<ReceiptWidth>(
      DEFAULT_RECEIPT_SETTINGS.paperWidth,
    );

  const [receiptSettings, setReceiptSettings] =
    useState<ReceiptSettings>(
      DEFAULT_RECEIPT_SETTINGS,
    );

  const [receiptSettingsLoading, setReceiptSettingsLoading] =
    useState(true);

  const [receiptSettingsError, setReceiptSettingsError] =
    useState("");

  const [showReceiptDialog, setShowReceiptDialog] =
    useState(openReceiptOnly);

  const [receiptError, setReceiptError] = useState("");
  const [receiptBusy, setReceiptBusy] = useState(false);

  const [statusSaving, setStatusSaving] = useState(false);
  const [statusSaveError, setStatusSaveError] = useState("");

  const receiptRef = useRef<HTMLDivElement>(null);

  const hasStatusChanges = draftStatus !== order.status;

  useEffect(() => {
    setDraftStatus(order.status);
    setShowReceiptDialog(openReceiptOnly);
    setReceiptError("");
  }, [order.id, order.status, openReceiptOnly]);

  useEffect(() => {
    let active = true;

    async function loadReceiptSettings() {
      setReceiptSettingsLoading(true);
      setReceiptSettingsError("");

      try {
        const settings = await getReceiptSettings(db);

        if (!active) return;

        setReceiptSettings(settings);
        setReceiptWidth(settings.paperWidth);
      } catch (error) {
        console.error(
          "Gagal memuat pengaturan struk:",
          error,
        );

        if (!active) return;

        setReceiptSettingsError(
          "Pengaturan struk gagal dimuat. Periksa koneksi dan hak akses Pesanan.",
        );
      } finally {
        if (active) {
          setReceiptSettingsLoading(false);
        }
      }
    }

    void loadReceiptSettings();

    return () => {
      active = false;
    };
  }, [order.id]);

  async function handleSaveStatus() {
    if (!hasStatusChanges || statusSaving) return;

    setStatusSaving(true);
    setStatusSaveError("");

    try {
      await onUpdateStatus(order.id, draftStatus);

      if (draftStatus === "Selesai") {
        setReceiptError("");
        setShowReceiptDialog(true);
        return;
      }

      onClose();
    } catch (error) {
      console.error("Gagal memperbarui status pesanan:", error);

      setStatusSaveError(
        "Status gagal disimpan. Periksa koneksi dan izin akses, lalu coba kembali.",
      );
    } finally {
      setStatusSaving(false);
    }
  }

  async function createReceiptPdf() {
    const element = receiptRef.current;

    if (!element) {
      throw new Error("Elemen struk belum tersedia.");
    }

    await document.fonts.ready;

    const canvas = await html2canvas(element, {
      scale: 3,
      backgroundColor: "#ffffff",
      useCORS: true,
      logging: false,
      width: element.scrollWidth,
      height: element.scrollHeight,
      windowWidth: Math.max(
        document.documentElement.clientWidth,
        element.scrollWidth,
      ),
      windowHeight: Math.max(
        document.documentElement.clientHeight,
        element.scrollHeight,
      ),
    });

    const image = canvas.toDataURL("image/png");

    const paperWidthMm =
      receiptWidth === "58mm" ? 58 : 80;

    const paperHeightMm =
      (canvas.height / canvas.width) * paperWidthMm;

    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: [paperWidthMm, paperHeightMm],
      compress: true,
    });

    pdf.addImage(
      image,
      "PNG",
      0,
      0,
      paperWidthMm,
      paperHeightMm,
      undefined,
      "FAST",
    );

    return pdf;
  }

  async function handleDownload() {
    if (
      receiptSettingsLoading ||
      receiptSettingsError ||
      receiptBusy
    ) {
      return;
    }

    setReceiptBusy(true);
    setReceiptError("");

    try {
      const pdf = await createReceiptPdf();
      pdf.save(`Struk-${order.id}.pdf`);
    } catch (error) {
      console.error("Gagal membuat PDF struk:", error);

      setReceiptError(
        "PDF gagal dibuat. Silakan coba kembali.",
      );
    } finally {
      setReceiptBusy(false);
    }
  }

  function handlePrint() {
    if (
      receiptSettingsLoading ||
      receiptSettingsError ||
      !receiptRef.current
    ) {
      return;
    }

    setReceiptError("");

    const iframe = document.createElement("iframe");
    const paperWidth = receiptWidth;
    const receiptHtml = receiptRef.current.outerHTML;

    iframe.title = `Cetak struk ${order.id}`;
    iframe.style.position = "fixed";
    iframe.style.left = "0";
    iframe.style.top = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.style.visibility = "hidden";

    const styles = Array.from(
      document.querySelectorAll(
        'link[rel="stylesheet"], style',
      ),
    )
      .map((element) => element.outerHTML)
      .join("\n");

    document.body.appendChild(iframe);

    const printDocument = iframe.contentDocument;
    const printWindow = iframe.contentWindow;

    if (!printDocument || !printWindow) {
      iframe.remove();
      setReceiptError("Dokumen struk gagal disiapkan.");
      return;
    }

    printDocument.open();

    printDocument.write(`
      <!doctype html>
      <html>
        <head>
          <meta charset="UTF-8" />
          <base href="${document.baseURI}" />
          <meta
            name="viewport"
            content="width=device-width, initial-scale=1.0"
          />
          <title>Struk ${order.id}</title>

          ${styles}

          <style>
            @page {
              size: ${paperWidth} auto;
              margin: 0;
            }

            *,
            *::before,
            *::after {
              box-sizing: border-box;
            }

            html {
              width: ${paperWidth} !important;
              min-width: ${paperWidth} !important;
              max-width: ${paperWidth} !important;
              margin: 0 !important;
              padding: 0 !important;
              background: white !important;
            }

            body {
              display: flex !important;
              justify-content: center !important;
              align-items: flex-start !important;
              width: ${paperWidth} !important;
              min-width: ${paperWidth} !important;
              max-width: ${paperWidth} !important;
              min-height: 0 !important;
              margin: 0 !important;
              padding: 0 !important;
              background: white !important;
              overflow: visible !important;
            }

            .kt-receipt-paper {
              flex: 0 0 ${paperWidth} !important;
              width: ${paperWidth} !important;
              min-width: ${paperWidth} !important;
              max-width: ${paperWidth} !important;
              margin: 0 !important;
              padding-top: 8mm !important;
              box-shadow: none !important;
              background: white !important;
              break-inside: avoid !important;
              page-break-inside: avoid !important;
            }

            @media print {
              @page {
                size: ${paperWidth} auto;
                margin: 0;
              }

              html,
              body {
                width: ${paperWidth} !important;
                min-width: ${paperWidth} !important;
                max-width: ${paperWidth} !important;
                margin: 0 !important;
                padding: 0 !important;
              }

              body {
                display: flex !important;
                justify-content: center !important;
              }
            }
          </style>
        </head>

        <body>
          ${receiptHtml}
        </body>
      </html>
    `);

    printDocument.close();

    let hasPrinted = false;

    const startPrint = async () => {
      if (hasPrinted) return;
      hasPrinted = true;

      try {
        await printDocument.fonts.ready;

        printWindow.focus();

        printWindow.addEventListener(
          "afterprint",
          () => {
            iframe.remove();
          },
          { once: true },
        );

        printWindow.print();
      } catch (error) {
        console.error("Gagal mencetak struk:", error);
        iframe.remove();

        setReceiptError(
          "Struk gagal disiapkan untuk dicetak.",
        );
      }
    };

    printWindow.addEventListener(
      "load",
      () => {
        void startPrint();
      },
      { once: true },
    );

    if (printDocument.readyState === "complete") {
      requestAnimationFrame(() => {
        void startPrint();
      });
    }
  }

  if (showReceiptDialog) {
    return (
      <>
        <div className="kt-receipt-capture-host">
          {!receiptSettingsLoading &&
            !receiptSettingsError && (
              <div ref={receiptRef}>
                <ReceiptDocument
                  order={order}
                  settings={receiptSettings}
                  width={receiptWidth}
                />
              </div>
            )}
        </div>

        <div className="modal-backdrop">
          <section
            className="receipt-result-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="receipt-result-title"
          >
            <div className="receipt-success-icon">
              <Icon name="check" size={27} />
            </div>

            <h2 id="receipt-result-title">
              {openReceiptOnly
                ? "Cetak Ulang Struk"
                : "Pesanan Selesai"}
            </h2>

            <p className="receipt-result-description">
              {openReceiptOnly
                ? `Struk transaksi ${order.id} siap dicetak atau diunduh kembali.`
                : `Status pesanan ${order.id} berhasil diperbarui. Struk transaksi siap dicetak atau diunduh.`}
            </p>

            <div className="receipt-result-order">
              <span>Nomor transaksi</span>
              <strong>{order.id}</strong>
            </div>

            <div className="receipt-result-total">
              <span>Total pembayaran</span>
              <strong>{formatRupiah(order.total)}</strong>
            </div>

            {receiptSettingsLoading ? (
              <div className="receipt-settings-loading">
                Memuat pengaturan struk...
              </div>
            ) : receiptSettingsError ? (
              <p className="receipt-result-error" role="alert">
                {receiptSettingsError}
              </p>
            ) : (
              <div className="receipt-width-picker">
                <div className="receipt-width-heading">
                  <span>Ukuran kertas</span>
                  <small>Pilih ukuran printer thermal</small>
                </div>

                <div className="receipt-width-options">
                  <button
                    type="button"
                    className={`receipt-width-option ${
                      receiptWidth === "58mm" ? "active" : ""
                    }`}
                    onClick={() => setReceiptWidth("58mm")}
                    aria-pressed={receiptWidth === "58mm"}
                  >
                    <span className="receipt-width-visual">
                      <span className="receipt-width-paper receipt-width-paper-58">
                        <span />
                        <span />
                        <span />
                      </span>
                    </span>

                    <span className="receipt-width-info">
                      <strong>58 mm</strong>
                      <small>Thermal kecil</small>
                    </span>

                    <span className="receipt-width-check">
                      <Icon name="check" size={13} />
                    </span>
                  </button>

                  <button
                    type="button"
                    className={`receipt-width-option ${
                      receiptWidth === "80mm" ? "active" : ""
                    }`}
                    onClick={() => setReceiptWidth("80mm")}
                    aria-pressed={receiptWidth === "80mm"}
                  >
                    <span className="receipt-width-visual">
                      <span className="receipt-width-paper receipt-width-paper-80">
                        <span />
                        <span />
                        <span />
                      </span>
                    </span>

                    <span className="receipt-width-info">
                      <strong>80 mm</strong>
                      <small>Thermal lebar</small>
                    </span>

                    <span className="receipt-width-check">
                      <Icon name="check" size={13} />
                    </span>
                  </button>
                </div>
              </div>
            )}

            {receiptError && (
              <p className="receipt-result-error" role="alert">
                {receiptError}
              </p>
            )}

            <button
              type="button"
              className="primary-button receipt-result-print"
              onClick={handlePrint}
              disabled={
                receiptSettingsLoading ||
                Boolean(receiptSettingsError)
              }
            >
              <Icon name="receipt" size={17} />
              Cetak Struk
            </button>

            <button
              type="button"
              className="receipt-result-download"
              onClick={() => void handleDownload()}
              disabled={
                receiptSettingsLoading ||
                Boolean(receiptSettingsError) ||
                receiptBusy
              }
            >
              <Icon name="arrow-down" size={17} />
              {receiptBusy ? "Membuat PDF..." : "Download PDF"}
            </button>

            <button
              type="button"
              className="receipt-result-close"
              onClick={onClose}
            >
              Tutup
            </button>
          </section>
        </div>
      </>
    );
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        className="order-detail-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-detail-title"
      >
        <div className="modal-header">
          <div>
            <div className="eyebrow">DETAIL TRANSAKSI</div>
            <h2 id="order-detail-title">{order.id}</h2>
            <p>{order.date} Ãƒâ€šÃ‚Â· {order.time}</p>
          </div>

          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Tutup"
          >
            
            <svg
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          
          </button>
        </div>

        <div className="modal-status-row">
          <span>Status pesanan</span>
          <StatusPill status={order.status} />
        </div>

        <div className="detail-section">
          <h3>Informasi pelanggan</h3>

          <div className="detail-customer">
            <div className={`customer-avatar ${order.color}`}>
              {order.initials}
            </div>

            <div>
              <strong>{order.customer}</strong>
              <span>{order.phone}</span>
            </div>
          </div>

          <div className="detail-info-row">
            <span>Jenis pesanan</span>
            <strong>{order.type}</strong>
          </div>

          <div className="detail-info-row">
            <span>
              {order.type === "Delivery"
                ? "Alamat pengantaran"
                : "Pengambilan"}
            </span>
            <strong>{order.address || "ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â"}</strong>
          </div>

          <div className="detail-info-row">
            <span>Pembayaran</span>
            <strong>{order.paymentStatus}</strong>
          </div>
        </div>

        <div className="detail-section">
          <h3>Rincian pesanan</h3>

          {order.items.map((item, index) => (
            <div
              className="detail-item"
              key={`${item.name}-${index}`}
            >
              <div>
                <strong>{item.name}</strong>
                <span>
                  {item.quantity} x {formatRupiah(item.price)}
                </span>
              </div>

              <strong>
                {formatRupiah(item.quantity * item.price)}
              </strong>
            </div>
          ))}

          <div className="detail-info-row">
            <span>Subtotal</span>
            <strong>{formatRupiah(order.subtotal)}</strong>
          </div>

          <div className="detail-info-row">
            <span>Biaya pengantaran</span>
            <strong>{formatRupiah(order.deliveryFee)}</strong>
          </div>

          <div className="detail-total">
            <span>Total pembayaran</span>
            <strong>{formatRupiah(order.total)}</strong>
          </div>
        </div>

        <div className="detail-section">
          <h3>Catatan pelanggan</h3>
          <p className="customer-note">
            {order.notes || "Tidak ada catatan dari pelanggan."}
          </p>
        </div>

        <div className="modal-actions">
          <label htmlFor="order-status">
            Ubah status pesanan
          </label>

          <select
            id="order-status"
            value={draftStatus}
            onChange={(event) =>
              setDraftStatus(
                event.target.value as OrderStatus,
              )
            }
          >
            {statusOptions.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>

          {statusSaveError && (
            <p className="receipt-result-error" role="alert">
              {statusSaveError}
            </p>
          )}

          {hasStatusChanges ? (
            <button
              type="button"
              className="primary-button"
              onClick={() => void handleSaveStatus()}
              disabled={statusSaving}
            >
              <Icon name="check" size={17} />
              {statusSaving ? "Menyimpan..." : "Simpan"}
            </button>
          ) : (
            <button
              type="button"
              className="modal-close-button"
              onClick={onClose}
            >
              Tutup
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

