import Icon from "../common/Icon";

export default function OrderDistribution() {
  return (
    <article className="surface channel-card">
      <div className="surface-heading">
        <div>
          <h2>Jenis pesanan</h2>
          <p>Distribusi pesanan hari ini</p>
        </div>

        <button className="icon-button" aria-label="Opsi" type="button">
          <Icon name="more" size={20} />
        </button>
      </div>

      <div className="donut-wrap">
        <div className="donut">
          <div className="donut-center">
            <strong>128</strong>
            <span>Total pesanan</span>
          </div>
        </div>
      </div>

      <div className="channel-legend">
        <div>
          <i className="legend-dot delivery" />
          <span>Delivery</span>
          <strong>
            72 <small>56%</small>
          </strong>
        </div>

        <div>
          <i className="legend-dot pickup" />
          <span>Pickup</span>
          <strong>
            56 <small>44%</small>
          </strong>
        </div>
      </div>
    </article>
  );
}