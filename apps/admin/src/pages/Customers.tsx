import { useEffect, useMemo, useState } from "react";

import {
  getCustomers,
  type Customer,
} from "@kampong-tenga/firebase";

import { db } from "../lib/firebase";
import "./Customers.css";

function formatDate(value?: Customer["firstOrderAt"]) {
  if (!value) return "Belum tersedia";

  return value.toDate().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function Customers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadCustomers() {
      setLoading(true);
      setError("");

      try {
        const data = await getCustomers(db);

        if (active) {
          setCustomers(data);
        }
      } catch (err) {
        console.error("Gagal mengambil data pelanggan:", err);

        if (active) {
          setError(
            "Data pelanggan gagal dimuat. Periksa koneksi dan izin akses Firestore."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadCustomers();

    return () => {
      active = false;
    };
  }, []);

  const filteredCustomers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) return customers;

    return customers.filter((customer) =>
      customer.displayName.toLowerCase().includes(query)
    );
  }, [customers, searchQuery]);

  return (
    <div className="page-content kt-customers-page">
      <section className="page-heading">
        <div>
          <div className="eyebrow">KAMPONG TENGA</div>
          <h1>Data Pelanggan</h1>
          <p>
            Daftar pelanggan yang sudah memiliki pesanan
            terkonfirmasi.
          </p>
        </div>
      </section>

      <section className="kt-customer-overview">
        <div className="kt-customer-stat">
          <span>Total Pelanggan</span>
          <strong>
            {loading ? "—" : customers.length}
          </strong>
          <small>Pelanggan terdaftar</small>
        </div>
      </section>

      <section className="surface kt-customer-surface">
        <div className="kt-customer-list-heading">
          <div>
            <h2>Daftar Pelanggan</h2>
            <p>
              Hanya pelanggan dengan pesanan yang telah
              dikonfirmasi.
            </p>
          </div>
        </div>

        <div className="kt-customer-toolbar">
          <label className="kt-customer-search">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              value={searchQuery}
              onChange={(event) =>
                setSearchQuery(event.target.value)
              }
              placeholder="Cari nama pelanggan..."
            />
          </label>
        </div>

        {loading ? (
          <div className="kt-customer-feedback">
            <div className="kt-customer-spinner" />
            <span>Memuat data pelanggan...</span>
          </div>
        ) : error ? (
          <div className="kt-customer-feedback kt-customer-error">
            <strong>Gagal memuat pelanggan</strong>
            <span>{error}</span>
          </div>
        ) : customers.length === 0 ? (
          <div className="kt-customer-empty">
            <div className="kt-customer-empty-icon">♧</div>
            <h3>Belum ada pelanggan</h3>
            <p>
              Pelanggan akan muncul di sini setelah pesanan
              mereka dikonfirmasi oleh restoran.
            </p>
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="kt-customer-empty">
            <h3>Pelanggan tidak ditemukan</h3>
            <p>
              Coba gunakan kata kunci nama yang berbeda.
            </p>
          </div>
        ) : (
          <div className="kt-customer-table-wrap">
            <table className="kt-customer-table">
              <thead>
                <tr>
                  <th>Nama Pelanggan</th>
                  <th>ID Pelanggan</th>
                  <th>Pelanggan Sejak</th>
                </tr>
              </thead>

              <tbody>
                {filteredCustomers.map((customer) => (
                  <tr key={customer.id}>
                    <td>
                      <div className="kt-customer-name">
                        <span className="kt-customer-avatar">
                          {customer.displayName
                            .charAt(0)
                            .toUpperCase()}
                        </span>
                        <strong>{customer.displayName}</strong>
                      </div>
                    </td>

                    <td>
                      <span className="kt-customer-id">
                        {customer.id}
                      </span>
                    </td>

                    <td>
                      {formatDate(
                        customer.firstOrderAt ??
                          customer.createdAt
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="kt-customer-table-footer">
              Menampilkan {filteredCustomers.length} dari{" "}
              {customers.length} pelanggan
            </div>
          </div>
        )}
      </section>
    </div>
  );
}