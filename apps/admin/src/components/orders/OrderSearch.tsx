import Icon from "../common/Icon";

type Props = {
  value: string;
  onChange: (value: string) => void;
};

export default function OrderSearch({
  value,
  onChange,
}: Props) {
  return (
    <label className="order-search">
      <Icon name="search" size={18} />

      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Cari ID, nama, atau nomor telepon..."
        aria-label="Cari pesanan"
      />
    </label>
  );
}