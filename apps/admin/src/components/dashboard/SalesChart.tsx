import { chartBars } from "../../data/dashboard";
import Icon from "../common/Icon";

export default function SalesChart() {
  return (
    <article className="surface sales-card">
      <div className="surface-heading">
        <div>
          <h2>Ringkasan penjualan</h2>
          <p>Performa pendapatan selama 7 hari terakhir</p>
        </div>

        <button className="select-button" type="button">
          Minggu ini
          <Icon name="chevron" size={15} />
        </button>
      </div>

      <div className="sales-total">
        <strong>Rp 8.640.000</strong>
        <span className="trend up">
          <Icon name="arrow-up" size={13} />
          10,4%
        </span>
        <small>vs. minggu lalu</small>
      </div>

      <div className="chart">
        <div className="chart-guides">
          <span>Rp 3 jt</span>
          <span>Rp 2 jt</span>
          <span>Rp 1 jt</span>
          <span>Rp 0</span>
        </div>

        <div className="chart-area">
          <div className="chart-grid-lines">
            <i />
            <i />
            <i />
            <i />
          </div>

          <div className="bar-list">
            {chartBars.map((bar) => (
              <div className="bar-column" key={bar.day}>
                <div className="bar-track">
                  <div
                    className={`bar ${
                      bar.day === "Sab" ? "highlight" : ""
                    }`}
                    style={{ height: `${bar.height}%` }}
                  />
                </div>
                <span>{bar.day}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}