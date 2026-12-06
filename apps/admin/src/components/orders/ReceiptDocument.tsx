
import type { Order } from "../../types";
import type { ReceiptSettings } from "@kampong-tenga/firebase";

type Props = {
  order: Order;
  settings: ReceiptSettings;
  width?: "58mm" | "80mm";
};

function formatMoney(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function ReceiptDocument({
  order,
  settings,
  width,
}: Props) {
  const paperWidth = width ?? settings.paperWidth;

  const showHeader =
    settings.show.storeName ||
    (Boolean(settings.receiptTitle)) ||
    (settings.show.subtitle && Boolean(settings.subtitle)) ||
    (settings.show.address && Boolean(settings.address)) ||
    (settings.show.phone && Boolean(settings.phone));

  const showCustomerInfo =
    settings.show.customer ||
    settings.show.customerPhone ||
    settings.show.orderType ||
    (settings.show.deliveryAddress && Boolean(order.address?.trim())) ||
    settings.show.paymentStatus;

  return (
    <div
      className={`kt-receipt-paper ${
        paperWidth === "80mm" ? "wide" : ""
      }`}
    >
      {settings.show.storeName && (
        <h2>{settings.storeName || "Nama Resto"}</h2>
      )}

      {settings.receiptTitle && (
        <strong className="kt-preview-receipt-title">
          {settings.receiptTitle}
        </strong>
      )}

      {settings.show.subtitle && settings.subtitle && (
        <p>{settings.subtitle}</p>
      )}

      {settings.show.address && settings.address && (
        <p>{settings.address}</p>
      )}

      {settings.show.phone && settings.phone && (
        <p>{settings.phone}</p>
      )}

      {showHeader && <div className="kt-preview-divider" />}

      {settings.show.orderNumber && (
        <div className="kt-preview-center">
          <strong>{order.id}</strong>
          <small>{settings.labels.orderNumber}</small>
        </div>
      )}

      {settings.show.dateTime && (
        <div className="kt-preview-line">
          <span>{settings.labels.dateTime}</span>
          <span>
            {order.date}, {order.time}
          </span>
        </div>
      )}

      {(settings.show.orderNumber || settings.show.dateTime) &&
        showCustomerInfo && (
          <div className="kt-preview-divider" />
        )}

      {settings.show.customer && (
        <div className="kt-preview-line">
          <span>{settings.labels.customer}</span>
          <strong>{order.customer}</strong>
        </div>
      )}

      {settings.show.customerPhone && (
        <div className="kt-preview-line">
          <span>{settings.labels.customerPhone}</span>
          <span>{order.phone}</span>
        </div>
      )}

      {settings.show.orderType && (
        <div className="kt-preview-line">
          <span>{settings.labels.orderType}</span>
          <span>{order.type}</span>
        </div>
      )}

      {settings.show.deliveryAddress &&
        order.address?.trim() && (
          <div className="kt-preview-line">
            <span>{settings.labels.address}</span>
            <span>{order.address}</span>
          </div>
        )}

      {settings.show.paymentStatus && (
        <div className="kt-preview-line">
          <span>{settings.labels.paymentStatus}</span>
          <span>{order.paymentStatus}</span>
        </div>
      )}

      {showCustomerInfo && (
        <div className="kt-preview-divider" />
      )}

      {settings.show.items && (
        <>
          <strong>{settings.labels.items}</strong>

          {order.items.map((item, index) => (
            <div
              className="kt-preview-product"
              key={`${item.name}-${index}`}
            >
              <strong>{item.name}</strong>

              <div>
                <span>
                  {item.quantity} x {formatMoney(item.price)}
                </span>
                <span>
                  {formatMoney(item.quantity * item.price)}
                </span>
              </div>
            </div>
          ))}
        </>
      )}

      {(settings.show.items ||
        settings.show.subtotal ||
        settings.show.deliveryFee ||
        settings.show.total) && (
        <div className="kt-preview-divider" />
      )}

      {settings.show.subtotal && (
        <div className="kt-preview-line">
          <span>{settings.labels.subtotal}</span>
          <span>{formatMoney(order.subtotal)}</span>
        </div>
      )}

      {settings.show.deliveryFee && (
        <div className="kt-preview-line">
          <span>{settings.labels.deliveryFee}</span>
          <span>{formatMoney(order.deliveryFee)}</span>
        </div>
      )}

      {settings.show.total && (
        <div className="kt-preview-total">
          <strong>{settings.labels.total}</strong>
          <strong>{formatMoney(order.total)}</strong>
        </div>
      )}

      {settings.show.notes && order.notes?.trim() && (
        <>
          <div className="kt-preview-divider" />
          <strong>{settings.labels.notes}</strong>
          <p>{order.notes}</p>
        </>
      )}

      {(settings.show.footerMessage ||
        settings.show.footerNote) && (
        <div className="kt-preview-divider" />
      )}

      {settings.show.footerMessage &&
        settings.footerMessage && (
          <strong className="kt-preview-footer-message">
            {settings.footerMessage}
          </strong>
        )}

      {settings.show.footerNote && settings.footerNote && (
        <p className="kt-preview-footer-note">
          {settings.footerNote}
        </p>
      )}
    </div>
  );
}
