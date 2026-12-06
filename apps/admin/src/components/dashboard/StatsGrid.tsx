import { dashboardStats } from "../../data/dashboard";
import Icon from "../common/Icon";

export default function StatsGrid() {
  return (
    <section className="stats-grid">
      {dashboardStats.map((stat) => (
        <article className="stat-card" key={stat.label}>
          <div className="stat-card-top">
            <span>{stat.label}</span>
            <div className="stat-icon">
              <Icon name={stat.icon} size={20} />
            </div>
          </div>

          <div className="stat-value">{stat.value}</div>

          <div className="stat-foot">
            <span className={`trend ${stat.trend}`}>
              <Icon
                name={stat.trend === "up" ? "arrow-up" : "arrow-down"}
                size={13}
              />
              {stat.change}
            </span>
            <span>{stat.note}</span>
          </div>
        </article>
      ))}
    </section>
  );
}